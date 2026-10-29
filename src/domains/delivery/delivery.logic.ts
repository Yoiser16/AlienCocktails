import type { COP } from "@/lib/money";

export interface DeliveryZone {
  id: string;
  name: string;
  fee: COP;
  /** Valor mínimo de productos (después de descuentos) para despachar. */
  minOrder: COP;
  active: boolean;
}

export type DeliveryQuote =
  | { ok: true; zoneId: string; fee: COP }
  | { ok: false; reason: "ZONE_NOT_FOUND" | "ZONE_INACTIVE" }
  | { ok: false; reason: "BELOW_MIN_ORDER"; missing: COP };

export function quoteDelivery(
  zones: readonly DeliveryZone[],
  zoneId: string,
  itemsAfterDiscount: COP,
): DeliveryQuote {
  const zone = zones.find((z) => z.id === zoneId);
  if (!zone) return { ok: false, reason: "ZONE_NOT_FOUND" };
  if (!zone.active) return { ok: false, reason: "ZONE_INACTIVE" };
  if (itemsAfterDiscount < zone.minOrder) {
    return { ok: false, reason: "BELOW_MIN_ORDER", missing: zone.minOrder - itemsAfterDiscount };
  }
  return { ok: true, zoneId: zone.id, fee: zone.fee };
}
