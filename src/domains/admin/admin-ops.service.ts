import "server-only";
import { updateTag } from "next/cache";
import { z } from "zod";
import { STORE_TAG } from "@/domains/store/store.repo";
import { signTableToken } from "@/domains/tables/table-token.logic";
import { requireAdmin } from "@/domains/staff/staff.service";
import { serverEnv } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { FormResult } from "./admin-menu.service";

const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("false"), z.null(), z.undefined()])
  .transform((v) => v === "on" || v === "true");
const money = z.coerce.number().int().min(0).max(5_000_000);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora en formato HH:MM");

async function mutate(op: PromiseLike<{ error: { message: string } | null }>): Promise<FormResult> {
  const { error } = await op;
  if (error) return { ok: false, error: `No se pudo guardar: ${error.message}` };
  updateTag(STORE_TAG);
  return { ok: true, message: "Guardado" };
}

// ── Ajustes generales ──

const accountsSchema = z.array(
  z.object({ provider: z.string().min(2), number: z.string().min(7), holder: z.string().min(2) }),
);

export async function adminSettings() {
  await requireAdmin();
  const { data, error } = await supabaseAdmin()
    .from("settings")
    .select(
      "whatsapp, instagram, address, transfer_accounts, prep_minutes, ordering_enabled, warn_after_minutes, danger_after_minutes",
    )
    .single();
  if (error) throw new Error(error.message);
  return z
    .object({
      whatsapp: z.string(),
      instagram: z.string(),
      address: z.string(),
      transfer_accounts: accountsSchema,
      prep_minutes: z.number(),
      ordering_enabled: z.boolean(),
      warn_after_minutes: z.number(),
      danger_after_minutes: z.number(),
    })
    .parse(data);
}

const settingsForm = z.object({
  whatsapp: z.string().regex(/^57\d{10}$/, "WhatsApp con 57 adelante y 10 dígitos, sin espacios"),
  instagram: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._]{2,40}$/, "Usuario de Instagram sin @"),
  address: z.string().trim().min(5).max(160),
  prep_minutes: z.coerce.number().int().min(1).max(180),
  warn_after_minutes: z.coerce.number().int().min(1).max(120),
  danger_after_minutes: z.coerce.number().int().min(1).max(240),
  ordering_enabled: checkbox,
  nequi: z.string().trim().max(20),
  daviplata: z.string().trim().max(20),
  holder: z.string().trim().max(60),
});

export async function saveSettings(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = settingsForm.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { nequi, daviplata, holder, ...rest } = parsed.data;
  const transfer_accounts = [
    ...(nequi ? [{ provider: "Nequi", number: nequi, holder }] : []),
    ...(daviplata ? [{ provider: "Daviplata", number: daviplata, holder }] : []),
  ];
  return mutate(
    supabaseAdmin()
      .from("settings")
      .update({ ...rest, transfer_accounts })
      .eq("id", true),
  );
}

// ── Horario ──

export async function adminHours() {
  await requireAdmin();
  const db = supabaseAdmin();
  const [hours, closures] = await Promise.all([
    db.from("business_hours").select("weekday, opens, closes").order("weekday"),
    db
      .from("closures")
      .select("date, reason")
      .gte("date", new Date().toISOString().slice(0, 10))
      .order("date"),
  ]);
  return {
    hours: z
      .array(z.object({ weekday: z.number(), opens: z.string(), closes: z.string() }))
      .parse(hours.data)
      .map((h) => ({ ...h, opens: h.opens.slice(0, 5), closes: h.closes.slice(0, 5) })),
    closures: z
      .array(z.object({ date: z.string(), reason: z.string().nullable() }))
      .parse(closures.data),
  };
}

/** Un turno por día (el formulario manda `open_<día>`, `opens_<día>`, `closes_<día>`). */
export async function saveHours(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const rows: { weekday: number; opens: string; closes: string }[] = [];
  for (let d = 0; d < 7; d++) {
    if (form.get(`open_${d}`) !== "on") continue;
    const opens = hhmm.safeParse(form.get(`opens_${d}`));
    const closes = hhmm.safeParse(form.get(`closes_${d}`));
    if (!opens.success || !closes.success)
      return { ok: false, error: "Revisa las horas (formato HH:MM)." };
    rows.push({ weekday: d, opens: opens.data, closes: closes.data });
  }
  const db = supabaseAdmin();
  const del = await db.from("business_hours").delete().gte("weekday", 0);
  if (del.error) return { ok: false, error: del.error.message };
  return rows.length
    ? mutate(db.from("business_hours").insert(rows))
    : mutate(Promise.resolve({ error: null }));
}

export async function addClosure(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = z
    .object({
      date: z.iso.date("Elige una fecha"),
      reason: z
        .string()
        .trim()
        .max(80)
        .transform((v) => v || null),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "Elige una fecha." };
  return mutate(supabaseAdmin().from("closures").upsert(parsed.data));
}

export async function deleteClosure(date: string): Promise<FormResult> {
  await requireAdmin();
  if (!z.iso.date().safeParse(date).success) return { ok: false, error: "Fecha inválida" };
  return mutate(supabaseAdmin().from("closures").delete().eq("date", date));
}

// ── Zonas de domicilio ──

export async function adminZones() {
  await requireAdmin();
  const { data, error } = await supabaseAdmin()
    .from("delivery_zones")
    .select("id, name, neighborhoods, fee, min_order, eta_minutes, active, sort")
    .order("sort");
  if (error) throw new Error(error.message);
  return z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        neighborhoods: z.array(z.string()),
        fee: z.number(),
        min_order: z.number(),
        eta_minutes: z.number(),
        active: z.boolean(),
        sort: z.number(),
      }),
    )
    .parse(data);
}

const zoneForm = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2).max(60),
  neighborhoods: z
    .string()
    .max(1000)
    .transform((v) => [
      ...new Set(
        v
          .split(/[,\n]/)
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ]),
  fee: money,
  min_order: money,
  eta_minutes: z.coerce.number().int().min(5).max(240),
  active: checkbox,
});

export async function saveZone(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = zoneForm.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { id, ...data } = parsed.data;
  const db = supabaseAdmin().from("delivery_zones");
  return mutate(id ? db.update(data).eq("id", id) : db.insert({ ...data, sort: 99 }));
}

// ── Mesas y QR ──

export interface AdminTable {
  id: string;
  number: number;
  label: string;
  active: boolean;
  /** Ruta del QR vigente, p. ej. /mesa/<token>. */
  path: string;
}

export async function adminTables(): Promise<AdminTable[]> {
  await requireAdmin();
  const { data, error } = await supabaseAdmin()
    .from("dining_tables")
    .select("id, number, label, token_version, active")
    .order("number");
  if (error) throw new Error(error.message);
  const secret = serverEnv().TABLE_TOKEN_SECRET;
  return z
    .array(
      z.object({
        id: z.uuid(),
        number: z.number(),
        label: z.string().nullable(),
        token_version: z.number(),
        active: z.boolean(),
      }),
    )
    .parse(data)
    .map((t) => ({
      id: t.id,
      number: t.number,
      label: t.label ?? `Mesa ${t.number}`,
      active: t.active,
      path: `/mesa/${signTableToken(t.id, t.token_version, secret)}`,
    }));
}

export async function addTables(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const count = z.coerce.number().int().min(1).max(50).safeParse(form.get("count"));
  if (!count.success) return { ok: false, error: "Entre 1 y 50 mesas." };
  const db = supabaseAdmin();
  const { data } = await db
    .from("dining_tables")
    .select("number")
    .order("number", { ascending: false })
    .limit(1);
  const start = (data?.[0]?.number ?? 0) + 1;
  const rows = Array.from({ length: count.data }, (_, i) => ({
    number: start + i,
    label: `Mesa ${start + i}`,
  }));
  return mutate(db.from("dining_tables").insert(rows));
}

export async function setTableActive(id: string, active: boolean): Promise<FormResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Mesa inválida" };
  return mutate(supabaseAdmin().from("dining_tables").update({ active }).eq("id", id));
}

/** Invalida el QR impreso de una mesa (p. ej. si se lo llevaron) y genera uno nuevo. */
export async function rotateTableQr(id: string): Promise<FormResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Mesa inválida" };
  const db = supabaseAdmin();
  const { data } = await db
    .from("dining_tables")
    .select("token_version")
    .eq("id", id)
    .single<{ token_version: number }>();
  if (!data) return { ok: false, error: "Mesa no encontrada" };
  return mutate(
    db
      .from("dining_tables")
      .update({ token_version: data.token_version + 1 })
      .eq("id", id),
  );
}

// ── Promociones ──

export async function adminPromotions() {
  await requireAdmin();
  const { data } = await supabaseAdmin()
    .from("promotions")
    .select("id, name, description, active")
    .order("name");
  return z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        description: z.string().nullable(),
        active: z.boolean(),
      }),
    )
    .parse(data ?? []);
}

export async function setPromotionActive(id: string, active: boolean): Promise<FormResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Promoción inválida" };
  return mutate(supabaseAdmin().from("promotions").update({ active }).eq("id", id));
}
