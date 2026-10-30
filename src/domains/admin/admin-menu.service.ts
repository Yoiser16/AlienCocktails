import "server-only";
import { updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/domains/catalog/catalog.repo";
import { requireAdmin } from "@/domains/staff/staff.service";
import { supabaseAdmin } from "@/lib/supabase/server";

export type FormResult = { ok: true; message?: string } | { ok: false; error: string };

const money = z.coerce.number().int().min(0).max(5_000_000);
const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color en formato #RRGGBB")
  .or(z.literal(""))
  .transform((v) => v || null);
const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("false"), z.null(), z.undefined()])
  .transform((v) => v === "on" || v === "true");

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

async function mutate(op: PromiseLike<{ error: { message: string } | null }>): Promise<FormResult> {
  const { error } = await op;
  if (error) return { ok: false, error: `No se pudo guardar: ${error.message}` };
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Guardado" };
}

const productRow = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  available: z.boolean(),
  featured: z.boolean(),
  active: z.boolean(),
  contains_alcohol: z.boolean(),
  accent_hex: z.string().nullable(),
  sort: z.number(),
  category_id: z.uuid(),
  product_variants: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      price: z.number(),
      available: z.boolean(),
      sort: z.number(),
    }),
  ),
  option_groups: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      min_select: z.number(),
      max_select: z.number(),
      free_quantity: z.number(),
      extra_unit_price: z.number(),
      allow_repeat: z.boolean(),
      sort: z.number(),
      options: z.array(
        z.object({
          id: z.uuid(),
          name: z.string(),
          description: z.string().nullable(),
          price_delta: z.number(),
          color_hex: z.string().nullable(),
          available: z.boolean(),
          sort: z.number(),
        }),
      ),
    }),
  ),
});

export type AdminProduct = z.infer<typeof productRow>;

const SELECT = `id, name, slug, description, available, featured, active, contains_alcohol, accent_hex, sort,
  category_id, product_variants ( id, name, price, available, sort ),
  option_groups ( id, name, min_select, max_select, free_quantity, extra_unit_price, allow_repeat, sort,
    options ( id, name, description, price_delta, color_hex, available, sort ) )`;

const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;

function normalize(p: AdminProduct): AdminProduct {
  return {
    ...p,
    product_variants: [...p.product_variants].sort(bySort),
    option_groups: [...p.option_groups]
      .sort(bySort)
      .map((g) => ({ ...g, options: [...g.options].sort(bySort) })),
  };
}

export async function adminMenu() {
  await requireAdmin();
  const db = supabaseAdmin();
  const [cats, prods] = await Promise.all([
    db.from("categories").select("id, name, slug, sort, active").order("sort"),
    db.from("products").select(SELECT).order("sort"),
  ]);
  if (cats.error ?? prods.error) throw new Error("No se pudo leer el menú");
  const categories = z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        slug: z.string(),
        sort: z.number(),
        active: z.boolean(),
      }),
    )
    .parse(cats.data);
  const products = z.array(productRow).parse(prods.data).map(normalize);
  return categories.map((c) => ({
    ...c,
    products: products.filter((p) => p.category_id === c.id),
  }));
}

export async function adminProduct(id: string): Promise<AdminProduct | null> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return null;
  const { data } = await supabaseAdmin().from("products").select(SELECT).eq("id", id).maybeSingle();
  return data ? normalize(productRow.parse(data)) : null;
}

const productForm = z.object({
  id: z.uuid(),
  name: z.string().trim().min(2).max(80),
  description: z
    .string()
    .trim()
    .max(300)
    .transform((v) => v || null),
  accent_hex: hex,
  available: checkbox,
  featured: checkbox,
  active: checkbox,
  contains_alcohol: checkbox,
  sort: z.coerce.number().int().min(0).max(999),
});

export async function saveProduct(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = productForm.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { id, ...data } = parsed.data;
  return mutate(supabaseAdmin().from("products").update(data).eq("id", id));
}

const newProductForm = z.object({
  category_id: z.uuid(),
  name: z.string().trim().min(2).max(80),
  price: money,
});

/** Crea un producto simple con una variante; luego se completa en su página. */
export async function createProduct(form: FormData): Promise<FormResult & { id?: string }> {
  await requireAdmin();
  const parsed = newProductForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "Escribe el nombre y el precio." };
  const db = supabaseAdmin();
  const base = slugify(parsed.data.name) || "producto";
  const slug = `${base}-${Date.now().toString(36).slice(-4)}`;
  const { data, error } = await db
    .from("products")
    .insert({ category_id: parsed.data.category_id, name: parsed.data.name, slug, sort: 99 })
    .select("id")
    .single<{ id: string }>();
  if (error) return { ok: false, error: `No se pudo crear: ${error.message}` };
  const variant = await db
    .from("product_variants")
    .insert({ product_id: data.id, name: "Única", price: parsed.data.price });
  if (variant.error) return { ok: false, error: variant.error.message };
  updateTag(CATALOG_TAG);
  return { ok: true, id: data.id };
}

const variantForm = z.object({
  id: z.uuid().optional(),
  product_id: z.uuid(),
  name: z.string().trim().min(1).max(60),
  price: money,
  available: checkbox,
  sort: z.coerce.number().int().min(0).max(999).default(0),
});

export async function saveVariant(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = variantForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "Revisa el nombre y el precio." };
  const { id, ...data } = parsed.data;
  const db = supabaseAdmin().from("product_variants");
  return mutate(id ? db.update(data).eq("id", id) : db.insert(data));
}

export async function deleteVariant(id: string, productId: string): Promise<FormResult> {
  await requireAdmin();
  const db = supabaseAdmin();
  const { count } = await db
    .from("product_variants")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);
  if ((count ?? 0) <= 1)
    return { ok: false, error: "El producto necesita al menos un tamaño o precio." };
  return mutate(db.from("product_variants").delete().eq("id", id));
}

const groupForm = z
  .object({
    id: z.uuid().optional(),
    product_id: z.uuid(),
    name: z.string().trim().min(1).max(60),
    min_select: z.coerce.number().int().min(0).max(20),
    max_select: z.coerce.number().int().min(1).max(20),
    free_quantity: z.coerce.number().int().min(0).max(20),
    extra_unit_price: money,
    allow_repeat: checkbox,
  })
  .refine((g) => g.min_select <= g.max_select, "El mínimo no puede ser mayor que el máximo");

export async function saveOptionGroup(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = groupForm.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { id, ...data } = parsed.data;
  const db = supabaseAdmin().from("option_groups");
  return mutate(id ? db.update(data).eq("id", id) : db.insert(data));
}

export async function deleteOptionGroup(id: string): Promise<FormResult> {
  await requireAdmin();
  return mutate(supabaseAdmin().from("option_groups").delete().eq("id", id));
}

const optionForm = z.object({
  id: z.uuid().optional(),
  group_id: z.uuid(),
  name: z.string().trim().min(1).max(60),
  description: z
    .string()
    .trim()
    .max(120)
    .transform((v) => v || null),
  price_delta: money,
  color_hex: hex,
  available: checkbox,
});

export async function saveOption(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const parsed = optionForm.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const { id, ...data } = parsed.data;
  const db = supabaseAdmin().from("options");
  return mutate(id ? db.update(data).eq("id", id) : db.insert({ ...data, sort: 99 }));
}

export async function deleteOption(id: string): Promise<FormResult> {
  await requireAdmin();
  return mutate(supabaseAdmin().from("options").delete().eq("id", id));
}
