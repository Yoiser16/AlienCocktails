import type { COP } from "@/lib/money";
import type { CategoryRow, ProductRow } from "./catalog.schema";
import type { CatalogProduct } from "./catalog.types";

export interface MenuProduct extends CatalogProduct {
  /** Slug de la categoría (decide la ilustración en la carta). */
  categorySlug: string;
  description: string | null;
  imagePath: string | null;
  liquorNote: string | null;
  /** Color de acento del producto (vaso, brillo). */
  accentHex: string | null;
  /** Producto armable en el configurador (sabor + toppings + extras). */
  configurable: boolean;
  featured: boolean;
  /** Precio más bajo entre las variantes disponibles; null si todo está agotado. */
  fromPrice: COP | null;
}

export interface MenuCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  products: MenuProduct[];
}

const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;

export function toMenuProduct(row: ProductRow, categorySlug: string): MenuProduct {
  const variants = [...row.product_variants].sort(bySort).map((v) => ({
    id: v.id,
    name: v.name,
    price: v.price,
    sizeOz: v.size_oz,
    available: v.available,
  }));
  const prices = variants.filter((v) => v.available).map((v) => v.price);
  const hasAvailableVariant = prices.length > 0;

  return {
    id: row.id,
    slug: row.slug,
    categoryId: row.category_id,
    categorySlug,
    name: row.name,
    description: row.description,
    imagePath: row.image_path,
    liquorNote: row.liquor_note,
    accentHex: row.accent_hex,
    configurable: row.configurable,
    featured: row.featured,
    containsAlcohol: row.contains_alcohol,
    modes: row.modes,
    // Sin variantes disponibles, el producto se muestra agotado aunque esté marcado disponible.
    available: row.available && hasAvailableVariant,
    fromPrice: hasAvailableVariant ? Math.min(...prices) : null,
    variants,
    optionGroups: [...row.option_groups].sort(bySort).map((g) => ({
      id: g.id,
      name: g.name,
      minSelect: g.min_select,
      maxSelect: g.max_select,
      freeQuantity: g.free_quantity,
      extraUnitPrice: g.extra_unit_price,
      allowRepeat: g.allow_repeat,
      options: [...g.options].sort(bySort).map((o) => ({
        id: o.id,
        groupId: o.group_id,
        name: o.name,
        description: o.description,
        priceDelta: o.price_delta,
        colorHex: o.color_hex,
        containsAlcohol: o.contains_alcohol,
        available: o.available,
      })),
    })),
  };
}

export function toMenu(rows: readonly CategoryRow[]): MenuCategory[] {
  return [...rows]
    .sort(bySort)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      products: [...c.products].sort(bySort).map((p) => toMenuProduct(p, c.slug)),
    }))
    .filter((c) => c.products.length > 0);
}

/** El grupo de elección única que define el sabor (y el color) del producto, si tiene. */
export function flavorGroup(product: CatalogProduct) {
  return product.optionGroups.find((g) => g.minSelect === 1 && g.maxSelect === 1) ?? null;
}

export function findProduct(menu: readonly MenuCategory[], slug: string): MenuProduct | null {
  for (const c of menu) {
    const found = c.products.find((p) => p.slug === slug);
    if (found) return found;
  }
  return null;
}

export function indexCatalog(menu: readonly MenuCategory[]): Map<string, MenuProduct> {
  return new Map(menu.flatMap((c) => c.products).map((p) => [p.id, p]));
}
