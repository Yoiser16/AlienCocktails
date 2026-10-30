import "server-only";
import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import { verifyTableToken } from "./table-token.logic";

const tableRowSchema = z.object({
  id: z.uuid(),
  number: z.number().int(),
  label: z.string().nullable(),
  token_version: z.number().int(),
  active: z.boolean(),
});

export interface ResolvedTable {
  id: string;
  number: number;
  label: string;
}

/** Valida el token del QR contra la mesa vigente (firma, versión y que la mesa esté activa). */
export async function resolveTableToken(token: string): Promise<ResolvedTable | null> {
  const parsed = verifyTableToken(token, serverEnv().TABLE_TOKEN_SECRET);
  if (!parsed) return null;
  if (!z.uuid().safeParse(parsed.tableId).success) return null;

  const { data, error } = await supabaseAdmin()
    .from("dining_tables")
    .select("id, number, label, token_version, active")
    .eq("id", parsed.tableId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la mesa: ${error.message}`);
  const row = tableRowSchema.nullable().parse(data);
  if (!row || !row.active || row.token_version !== parsed.version) return null;
  return { id: row.id, number: row.number, label: row.label ?? `Mesa ${row.number}` };
}
