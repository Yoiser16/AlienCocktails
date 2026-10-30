import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { supabasePublic } from "@/lib/supabase/server";
import { categoryRowSchema } from "./catalog.schema";
import { toMenu, type MenuCategory } from "./catalog.logic";

export const CATALOG_TAG = "catalog";

const MENU_SELECT = `
  id, slug, name, description, sort,
  products (
    id, category_id, slug, name, description, image_path, contains_alcohol, liquor_note,
    accent_hex, modes, configurable, featured, available, sort,
    product_variants ( id, name, size_oz, price, available, sort ),
    option_groups (
      id, name, min_select, max_select, free_quantity, extra_unit_price, allow_repeat, sort,
      options ( id, group_id, name, description, price_delta, color_hex, contains_alcohol, available, sort )
    )
  )
`;

/** Carta completa vigente. Se invalida con `updateTag(CATALOG_TAG)` al editar desde el panel. */
export async function getMenu(): Promise<MenuCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const { data, error } = await supabasePublic()
    .from("categories")
    .select(MENU_SELECT)
    .eq("active", true)
    .eq("products.active", true);
  if (error) throw new Error(`No se pudo leer la carta: ${error.message}`);

  return toMenu(z.array(categoryRowSchema).parse(data));
}
