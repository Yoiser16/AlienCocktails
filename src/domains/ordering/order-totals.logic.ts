import type { CatalogProduct, OrderMode } from "@/domains/catalog/catalog.types";
import {
  quoteDelivery,
  type DeliveryQuote,
  type DeliveryZone,
} from "@/domains/delivery/delivery.logic";
import { priceLine, type CartLineInput, type PricedLine } from "@/domains/pricing/pricing.logic";
import {
  applyPromotions,
  type AppliedPromotion,
  type Promotion,
} from "@/domains/promotions/promotions.logic";
import type { COP } from "@/lib/money";
import type { LocalClock } from "@/lib/time";

export const MAX_ORDER_LINES = 30;

export interface OrderQuoteInput {
  mode: OrderMode;
  lines: readonly CartLineInput[];
  zoneId?: string;
}

export interface OrderQuoteContext {
  catalog: ReadonlyMap<string, CatalogProduct>;
  promotions: readonly Promotion[];
  zones: readonly DeliveryZone[];
  clock: LocalClock;
}

export interface OrderQuote {
  lines: PricedLine[];
  promotions: AppliedPromotion[];
  subtotal: COP;
  discount: COP;
  deliveryFee: COP;
  total: COP;
  delivery: DeliveryQuote | null;
}

export class EmptyOrderError extends Error {
  constructor() {
    super("El pedido no tiene productos");
    this.name = "EmptyOrderError";
  }
}

/** Cotización completa del pedido. Si `delivery.ok` es false, el pedido no se puede crear. */
export function quoteOrder(input: OrderQuoteInput, ctx: OrderQuoteContext): OrderQuote {
  if (input.lines.length === 0 || input.lines.length > MAX_ORDER_LINES) {
    throw new EmptyOrderError();
  }

  const lines = input.lines.map((l) => priceLine(l, ctx.catalog, input.mode));
  const promotions = applyPromotions(lines, ctx.promotions, ctx.clock);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const discount = Math.min(
    subtotal,
    promotions.reduce((sum, p) => sum + p.discount, 0),
  );

  const delivery =
    input.mode === "delivery"
      ? quoteDelivery(ctx.zones, input.zoneId ?? "", subtotal - discount)
      : null;
  const deliveryFee = delivery?.ok ? delivery.fee : 0;

  return {
    lines,
    promotions,
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + deliveryFee,
    delivery,
  };
}
