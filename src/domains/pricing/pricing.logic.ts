import type { CatalogProduct, OrderMode } from "@/domains/catalog/catalog.types";
import type { COP } from "@/lib/money";

export interface CartSelection {
  optionId: string;
  quantity: number;
}

export interface CartLineInput {
  productId: string;
  variantId: string;
  quantity: number;
  selections: CartSelection[];
}

export interface PricedOption {
  optionId: string;
  groupId: string;
  name: string;
  quantity: number;
  /** Lo que suma esta opción al precio unitario (delta + extras atribuidos). */
  charge: COP;
}

export interface PricedLine {
  productId: string;
  productName: string;
  categoryId: string;
  variantId: string;
  variantName: string;
  quantity: number;
  basePrice: COP;
  unitPrice: COP;
  lineTotal: COP;
  options: PricedOption[];
}

export type PricingErrorCode =
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_UNAVAILABLE"
  | "MODE_NOT_ALLOWED"
  | "VARIANT_NOT_FOUND"
  | "VARIANT_UNAVAILABLE"
  | "OPTION_NOT_FOUND"
  | "OPTION_UNAVAILABLE"
  | "OPTION_REPEAT_NOT_ALLOWED"
  | "GROUP_BELOW_MIN"
  | "GROUP_ABOVE_MAX"
  | "INVALID_QUANTITY";

export class PricingError extends Error {
  constructor(
    readonly code: PricingErrorCode,
    readonly detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = "PricingError";
  }
}

export const MAX_LINE_QUANTITY = 20;

function assertQuantity(quantity: number, max: number, what: string): void {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > max) {
    throw new PricingError("INVALID_QUANTITY", `${what}: ${quantity}`);
  }
}

/**
 * Calcula el precio de una línea del carrito contra el catálogo vigente.
 * Es la única fuente de verdad de precios: el servidor la usa al cotizar y al crear el pedido.
 */
export function priceLine(
  line: CartLineInput,
  catalog: ReadonlyMap<string, CatalogProduct>,
  mode: OrderMode,
): PricedLine {
  const product = catalog.get(line.productId);
  if (!product) throw new PricingError("PRODUCT_NOT_FOUND", line.productId);
  if (!product.available) throw new PricingError("PRODUCT_UNAVAILABLE", product.name);
  if (!product.modes.includes(mode)) throw new PricingError("MODE_NOT_ALLOWED", product.name);

  assertQuantity(line.quantity, MAX_LINE_QUANTITY, "cantidad de la línea");

  const variant = product.variants.find((v) => v.id === line.variantId);
  if (!variant) throw new PricingError("VARIANT_NOT_FOUND", line.variantId);
  if (!variant.available) throw new PricingError("VARIANT_UNAVAILABLE", variant.name);

  const pricedOptions: PricedOption[] = [];
  const seen = new Set<string>();

  for (const group of product.optionGroups) {
    const picks = line.selections.filter((s) => group.options.some((o) => o.id === s.optionId));
    let units = 0;
    const groupPriced: PricedOption[] = [];

    for (const pick of picks) {
      const option = group.options.find((o) => o.id === pick.optionId);
      if (!option) throw new PricingError("OPTION_NOT_FOUND", pick.optionId);
      if (!option.available) throw new PricingError("OPTION_UNAVAILABLE", option.name);
      if (seen.has(option.id)) {
        throw new PricingError("OPTION_REPEAT_NOT_ALLOWED", option.name);
      }
      seen.add(option.id);
      assertQuantity(pick.quantity, group.allowRepeat ? group.maxSelect : 1, option.name);
      units += pick.quantity;
      groupPriced.push({
        optionId: option.id,
        groupId: group.id,
        name: option.name,
        quantity: pick.quantity,
        charge: option.priceDelta * pick.quantity,
      });
    }

    if (units < group.minSelect) {
      throw new PricingError("GROUP_BELOW_MIN", `${group.name}: ${units}/${group.minSelect}`);
    }
    if (units > group.maxSelect) {
      throw new PricingError("GROUP_ABOVE_MAX", `${group.name}: ${units}/${group.maxSelect}`);
    }

    // Las unidades por encima de las incluidas se cobran; se atribuyen a las últimas elegidas.
    let extraUnits = Math.max(0, units - group.freeQuantity);
    for (let i = groupPriced.length - 1; i >= 0 && extraUnits > 0; i--) {
      const priced = groupPriced[i]!;
      const charged = Math.min(priced.quantity, extraUnits);
      priced.charge += charged * group.extraUnitPrice;
      extraUnits -= charged;
    }

    pricedOptions.push(...groupPriced);
  }

  const unknown = line.selections.find((s) => !seen.has(s.optionId));
  if (unknown) throw new PricingError("OPTION_NOT_FOUND", unknown.optionId);

  const unitPrice = variant.price + pricedOptions.reduce((sum, o) => sum + o.charge, 0);

  return {
    productId: product.id,
    productName: product.name,
    categoryId: product.categoryId,
    variantId: variant.id,
    variantName: variant.name,
    quantity: line.quantity,
    basePrice: variant.price,
    unitPrice,
    lineTotal: unitPrice * line.quantity,
    options: pricedOptions,
  };
}
