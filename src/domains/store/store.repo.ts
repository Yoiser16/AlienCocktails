import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import {
  businessHoursRowSchema,
  closureRowSchema,
  deliveryZoneRowSchema,
  promotionRowSchema,
  settingsRowSchema,
} from "./store.schema";
import { toStoreConfig, type StoreConfig } from "./store.logic";

export const STORE_TAG = "store";

async function read<T>(
  query: PromiseLike<{ data: unknown; error: { message: string } | null }>,
  schema: z.ZodType<T>,
  what: string,
): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(`No se pudo leer ${what}: ${error.message}`);
  return schema.parse(data);
}

/**
 * Configuración pública del negocio. Se lee con service role porque `settings` no tiene
 * política pública, pero solo se exponen campos aptos para clientes (ver StoreConfig).
 */
export async function getStoreConfig(): Promise<StoreConfig> {
  "use cache";
  cacheLife("hours");
  cacheTag(STORE_TAG);

  const db = supabaseAdmin();
  const today = new Date().toISOString().slice(0, 10);

  const [settings, hours, closures, zones, promotions] = await Promise.all([
    read(
      db
        .from("settings")
        .select(
          "business_name, whatsapp, instagram, address, transfer_accounts, prep_minutes, ordering_enabled",
        )
        .single(),
      settingsRowSchema,
      "los ajustes",
    ),
    read(
      db.from("business_hours").select("weekday, opens, closes"),
      z.array(businessHoursRowSchema),
      "el horario",
    ),
    read(
      db.from("closures").select("date").gte("date", today),
      z.array(closureRowSchema),
      "los cierres",
    ),
    read(
      db
        .from("delivery_zones")
        .select("id, name, neighborhoods, fee, min_order, eta_minutes, active, sort")
        .eq("active", true),
      z.array(deliveryZoneRowSchema),
      "las zonas",
    ),
    read(
      db
        .from("promotions")
        .select(
          "id, name, description, type, weekdays, category_ids, variant_ids, starts_on, ends_on",
        )
        .eq("active", true),
      z.array(promotionRowSchema),
      "las promociones",
    ),
  ]);

  return toStoreConfig({ settings, hours, closures, zones, promotions });
}
