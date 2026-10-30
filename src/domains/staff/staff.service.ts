import "server-only";
import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { allow } from "@/lib/rate-limit";
import { clientIp, hashIp } from "@/lib/request";
import { supabaseAdmin } from "@/lib/supabase/server";
import { supabaseSession } from "@/lib/supabase/session";
import {
  decodeStaffSession,
  encodeStaffSession,
  isValidPin,
  PIN_LOCK_MINUTES,
  PIN_MAX_ATTEMPTS,
  STAFF_SESSION_SECONDS,
  type StaffRole,
} from "./staff-session.logic";

export const STAFF_COOKIE = "alien_staff";

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
}

export interface Operator extends StaffMember {
  /** Cómo entró: admin con correo, o personal con PIN en una tablet vinculada. */
  via: "admin" | "device";
}

const staffRow = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.enum(["admin", "bar"]),
  active: z.boolean(),
  pin_hash: z.string().nullable(),
  failed_pin_attempts: z.number(),
  locked_until: z.string().nullable(),
});

async function currentUserId(): Promise<string | null> {
  // La sesión depende de cada petición (y supabase-js consulta la hora para ver si venció).
  await connection();
  const { data } = await (await supabaseSession()).auth.getUser();
  return data.user?.id ?? null;
}

/** Admin con sesión de correo, o null. */
export async function getAdmin(): Promise<StaffMember | null> {
  const uid = await currentUserId();
  if (!uid) return null;
  const { data } = await supabaseAdmin()
    .from("staff_members")
    .select("id, name, role, active, pin_hash, failed_pin_attempts, locked_until")
    .eq("auth_user_id", uid)
    .maybeSingle();
  const row = staffRow.nullable().parse(data);
  return row && row.active && row.role === "admin"
    ? { id: row.id, name: row.name, role: row.role }
    : null;
}

/** Para páginas y acciones del panel de administración. */
export async function requireAdmin(): Promise<StaffMember> {
  const admin = await getAdmin();
  if (!admin) redirect("/panel/ingresar");
  return admin;
}

/** Tablet vinculada (usuario de tipo dispositivo, no revocado), o null. */
export async function getDevice(): Promise<{ id: string; name: string } | null> {
  const uid = await currentUserId();
  if (!uid) return null;
  const { data } = await supabaseAdmin()
    .from("devices")
    .select("id, name, revoked_at")
    .eq("auth_user_id", uid)
    .maybeSingle<{ id: string; name: string; revoked_at: string | null }>();
  return data && !data.revoked_at ? { id: data.id, name: data.name } : null;
}

/**
 * Para la barra: un admin con sesión, o una tablet vinculada con un PIN de personal vigente.
 * Devuelve null si falta algo (la página decide si manda a vincular o a pedir PIN).
 */
export async function getOperator(): Promise<Operator | null> {
  const admin = await getAdmin();
  if (admin) return { ...admin, via: "admin" };
  if (!(await getDevice())) return null;
  const session = decodeStaffSession(
    (await cookies()).get(STAFF_COOKIE)?.value,
    serverEnv().STAFF_SESSION_SECRET,
    Math.floor(Date.now() / 1000),
  );
  if (!session) return null;
  const { data } = await supabaseAdmin()
    .from("staff_members")
    .select("id, name, role, active")
    .eq("id", session.staffId)
    .maybeSingle<{ id: string; name: string; role: StaffRole; active: boolean }>();
  return data?.active ? { id: data.id, name: data.name, role: data.role, via: "device" } : null;
}

export async function requireOperator(): Promise<Operator> {
  const op = await getOperator();
  if (!op) redirect("/barra");
  return op;
}

/** Personal activo con PIN, para la pantalla de selección en la tablet. */
export async function listPinStaff(): Promise<StaffMember[]> {
  const { data, error } = await supabaseAdmin()
    .from("staff_members")
    .select("id, name, role")
    .eq("active", true)
    .not("pin_hash", "is", null)
    .order("name");
  if (error) throw new Error(error.message);
  return z
    .array(z.object({ id: z.uuid(), name: z.string(), role: z.enum(["admin", "bar"]) }))
    .parse(data);
}

export type PinResult = { ok: true } | { ok: false; error: string };

/** Ingreso con PIN en una tablet vinculada. Bloquea tras varios intentos fallidos. */
export async function loginWithPin(staffId: string, pin: string): Promise<PinResult> {
  if (!(await getDevice())) return { ok: false, error: "Esta tablet no está vinculada." };
  if (!z.uuid().safeParse(staffId).success || !isValidPin(pin)) {
    return { ok: false, error: "El PIN tiene 4 números." };
  }
  if (!(await allow(`pin:${hashIp(await clientIp())}`, 20, 600))) {
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  }
  const db = supabaseAdmin();
  const { data } = await db
    .from("staff_members")
    .select("id, name, role, active, pin_hash, failed_pin_attempts, locked_until")
    .eq("id", staffId)
    .maybeSingle();
  const row = staffRow.nullable().parse(data);
  if (!row || !row.active || !row.pin_hash) return { ok: false, error: "PIN incorrecto." };
  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    return {
      ok: false,
      error: `Demasiados intentos. Espera ${PIN_LOCK_MINUTES} minutos o pide al admin que lo reinicie.`,
    };
  }

  if (!(await verify(row.pin_hash, pin))) {
    const attempts = row.failed_pin_attempts + 1;
    await db
      .from("staff_members")
      .update({
        failed_pin_attempts: attempts >= PIN_MAX_ATTEMPTS ? 0 : attempts,
        locked_until:
          attempts >= PIN_MAX_ATTEMPTS
            ? new Date(Date.now() + PIN_LOCK_MINUTES * 60_000).toISOString()
            : null,
      })
      .eq("id", row.id);
    return { ok: false, error: "PIN incorrecto." };
  }

  await db
    .from("staff_members")
    .update({ failed_pin_attempts: 0, locked_until: null })
    .eq("id", row.id);
  const token = encodeStaffSession(
    { staffId: row.id, role: row.role, exp: Math.floor(Date.now() / 1000) + STAFF_SESSION_SECONDS },
    serverEnv().STAFF_SESSION_SECRET,
  );
  (await cookies()).set(STAFF_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: STAFF_SESSION_SECONDS,
  });
  return { ok: true };
}

export async function logoutPin(): Promise<void> {
  (await cookies()).delete(STAFF_COOKIE);
}

export async function hashPin(pin: string): Promise<string> {
  if (!isValidPin(pin)) throw new Error("PIN inválido");
  return hash(pin);
}

/**
 * Vincula ESTA tablet: crea un usuario de tipo dispositivo y deja este navegador con su sesión
 * (la del admin se cierra en este equipo).
 */
export async function linkThisDevice(
  name: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const label = name.trim().slice(0, 40) || "Tablet de barra";
  const db = supabaseAdmin();
  const email = `tablet-${randomBytes(6).toString("hex")}@dispositivos.alien.local`;
  const password = randomBytes(24).toString("base64url");
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error || !created.data.user) {
    return { ok: false, error: "No se pudo crear el dispositivo." };
  }
  const { error } = await db
    .from("devices")
    .insert({ name: label, auth_user_id: created.data.user.id, linked_by: admin.id });
  if (error) return { ok: false, error: "No se pudo registrar el dispositivo." };

  const session = await supabaseSession();
  await session.auth.signOut();
  const signed = await session.auth.signInWithPassword({ email, password });
  if (signed.error) return { ok: false, error: "No se pudo iniciar la sesión de la tablet." };
  return { ok: true };
}

/** Solo rutas internas: evita usar el login para redirigir a otro sitio. */
export function safeNext(next: string | null | undefined, fallback = "/panel"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : fallback;
}

/** Ingreso de administradores con correo y contraseña de Supabase Auth. */
export async function signInAdmin(email: string, password: string): Promise<PinResult> {
  if (!(await allow(`login:${hashIp(await clientIp())}`, 10, 600))) {
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  }
  const parsed = z.object({ email: z.email(), password: z.string().min(6).max(200) }).safeParse({
    email,
    password,
  });
  if (!parsed.success) return { ok: false, error: "Correo o contraseña incorrectos." };

  const session = await supabaseSession();
  const { data, error } = await session.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, error: "Correo o contraseña incorrectos." };

  const { data: staff } = await supabaseAdmin()
    .from("staff_members")
    .select("id")
    .eq("auth_user_id", data.user.id)
    .eq("role", "admin")
    .eq("active", true)
    .maybeSingle();
  if (!staff) {
    await session.auth.signOut();
    return { ok: false, error: "Esta cuenta no tiene acceso al panel." };
  }
  return { ok: true };
}

export async function signOutAdmin(): Promise<void> {
  await (await supabaseSession()).auth.signOut();
}
