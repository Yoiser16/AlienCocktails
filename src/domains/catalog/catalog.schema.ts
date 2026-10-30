import { z } from "zod";
import { ORDER_MODES } from "./catalog.types";

const hex = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/)
  .nullable();

/** Forma exacta de la consulta anidada de catálogo en Supabase (ver catalog.repo.ts). */
export const optionRowSchema = z.object({
  id: z.uuid(),
  group_id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  price_delta: z.number().int().nonnegative(),
  color_hex: hex,
  contains_alcohol: z.boolean(),
  available: z.boolean(),
  sort: z.number().int(),
});

export const optionGroupRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  min_select: z.number().int().nonnegative(),
  max_select: z.number().int().positive(),
  free_quantity: z.number().int().nonnegative(),
  extra_unit_price: z.number().int().nonnegative(),
  allow_repeat: z.boolean(),
  sort: z.number().int(),
  options: z.array(optionRowSchema),
});

export const variantRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  size_oz: z.coerce.number().nullable(),
  price: z.number().int().nonnegative(),
  available: z.boolean(),
  sort: z.number().int(),
});

export const productRowSchema = z.object({
  id: z.uuid(),
  category_id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  image_path: z.string().nullable(),
  contains_alcohol: z.boolean(),
  liquor_note: z.string().nullable(),
  accent_hex: hex,
  modes: z.array(z.enum(ORDER_MODES)).min(1),
  configurable: z.boolean(),
  featured: z.boolean(),
  available: z.boolean(),
  sort: z.number().int(),
  product_variants: z.array(variantRowSchema),
  option_groups: z.array(optionGroupRowSchema),
});

export const categoryRowSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  sort: z.number().int(),
  products: z.array(productRowSchema),
});

export type CategoryRow = z.infer<typeof categoryRowSchema>;
export type ProductRow = z.infer<typeof productRowSchema>;
