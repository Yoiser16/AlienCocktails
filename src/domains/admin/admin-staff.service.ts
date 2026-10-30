import "server-only";
import { z } from "zod";
import { hashPin, requireAdmin } from "@/domains/staff/staff.service";
import { isValidPin } from "@/domains/staff/staff-session.logic";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { FormResult } from "./admin-menu.service";

export async function adminStaff() {
  await requireAdmin();
  const db = supabaseAdmin();
  const [staff, devices] = await Promise.all([
    db.from("staff_members").select("id, name, role, active, pin_hash, auth_user_id").order("name"),
    db
      .from("devices")
      .select("id, name, created_at, revoked_at")
      .order("created_at", { ascending: false }),
  ]);
  return {
    staff: z
      .array(
        z.object({
          id: z.uuid(),
          name: z.string(),
          role: z.enum(["admin", "bar"]),
          active: z.boolean(),
          pin_hash: z.string().nullable(),
          auth_user_id: z.string().nullable(),
        }),
      )
      .parse(staff.data ?? [])
      .map(({ pin_hash, auth_user_id, ...s }) => ({
        ...s,
        hasPin: !!pin_hash,
        hasLogin: !!auth_user_id,
      })),
    devices: z
      .array(
        z.object({
          id: z.uuid(),
          name: z.string(),
          created_at: z.string(),
          revoked_at: z.string().nullable(),
        }),
      )
      .parse(devices.data ?? []),
  };
}

/** Crea personal de barra (solo nombre + PIN de 4 dígitos). */
export async function createBarStaff(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(40),
      pin: z.string().refine(isValidPin, "El PIN son 4 números"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { error } = await supabaseAdmin()
    .from("staff_members")
    .insert({ name: parsed.data.name, role: "bar", pin_hash: await hashPin(parsed.data.pin) });
  return error ? { ok: false, error: error.message } : { ok: true, message: "Persona creada" };
}

export async function resetPin(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = z
    .object({ id: z.uuid(), pin: z.string().refine(isValidPin, "El PIN son 4 números") })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { error } = await supabaseAdmin()
    .from("staff_members")
    .update({
      pin_hash: await hashPin(parsed.data.pin),
      failed_pin_attempts: 0,
      locked_until: null,
    })
    .eq("id", parsed.data.id);
  return error ? { ok: false, error: error.message } : { ok: true, message: "PIN actualizado" };
}

export async function setStaffActive(id: string, active: boolean): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Persona inválida" };
  if (id === admin.id && !active)
    return { ok: false, error: "No te puedes desactivar a ti mismo." };
  const { error } = await supabaseAdmin().from("staff_members").update({ active }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Desvincula una tablet (perdida, robada, cambiada): pierde el acceso de inmediato. */
export async function revokeDevice(id: string): Promise<FormResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Dispositivo inválido" };
  const { error } = await supabaseAdmin()
    .from("devices")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
