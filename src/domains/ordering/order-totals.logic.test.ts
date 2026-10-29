import { describe, expect, it } from "vitest";
import type { DeliveryZone } from "@/domains/delivery/delivery.logic";
import { catalog } from "@/domains/pricing/pricing.fixtures";
import type { CartLineInput } from "@/domains/pricing/pricing.logic";
import type { Promotion } from "@/domains/promotions/promotions.logic";
import type { LocalClock } from "@/lib/time";
import { EmptyOrderError, quoteOrder, type OrderQuoteContext } from "./order-totals.logic";

const wednesday: LocalClock = { weekday: 3, minutes: 20 * 60, date: "2026-10-28" };
const thursday: LocalClock = { weekday: 4, minutes: 20 * 60, date: "2026-10-29" };

const twoForOne: Promotion = {
  id: "miercoles",
  name: "2x1 de los miércoles",
  type: "bogo",
  weekdays: [3],
  categoryIds: ["granizados"],
};

const zones: DeliveryZone[] = [
  { id: "niquia", name: "Niquía", fee: 4000, minOrder: 15000, active: true },
  { id: "copa", name: "Copacabana", fee: 8000, minOrder: 30000, active: false },
];

const ctx = (clock: LocalClock): OrderQuoteContext => ({
  catalog,
  promotions: [twoForOne],
  zones,
  clock,
});

const granizado = (variantId: string, quantity = 1, jeringas = 0): CartLineInput => ({
  productId: "granizado",
  variantId,
  quantity,
  selections: [
    { optionId: "uva", quantity: 1 },
    ...(jeringas ? [{ optionId: "jeringa", quantity: jeringas }] : []),
  ],
});

describe("quoteOrder", () => {
  it("suma líneas y envío de la zona", () => {
    const q = quoteOrder(
      { mode: "delivery", zoneId: "niquia", lines: [granizado("g12"), granizado("g16")] },
      ctx(thursday),
    );
    expect(q).toMatchObject({ subtotal: 27000, discount: 0, deliveryFee: 4000, total: 31000 });
  });

  it("2x1 los miércoles: regala el de menor precio base", () => {
    const q = quoteOrder(
      { mode: "pickup", lines: [granizado("g16"), granizado("g8")] },
      ctx(wednesday),
    );
    expect(q.discount).toBe(8000);
    expect(q.total).toBe(15000);
  });

  it("2x1 empareja por unidades, no por líneas, y cobra jeringas", () => {
    const q = quoteOrder(
      { mode: "table", lines: [granizado("g12", 3, 1), granizado("g8", 1)] },
      ctx(wednesday),
    );
    // Unidades base: 12k,12k,12k,8k → gratis la 2.ª y 4.ª = 12k + 8k
    expect(q.subtotal).toBe(3 * 14000 + 8000);
    expect(q.discount).toBe(20000);
  });

  it("no aplica 2x1 fuera del miércoles", () => {
    const q = quoteOrder({ mode: "pickup", lines: [granizado("g12", 2)] }, ctx(thursday));
    expect(q.discount).toBe(0);
  });

  it("no despacha por debajo del mínimo (se evalúa después del descuento)", () => {
    const q = quoteOrder(
      { mode: "delivery", zoneId: "niquia", lines: [granizado("g12", 2)] },
      ctx(wednesday),
    );
    expect(q.delivery).toEqual({ ok: false, reason: "BELOW_MIN_ORDER", missing: 3000 });
    expect(q.deliveryFee).toBe(0);
  });

  it("rechaza zonas inactivas o desconocidas", () => {
    const lines = [granizado("g16", 2)];
    expect(quoteOrder({ mode: "delivery", zoneId: "copa", lines }, ctx(thursday)).delivery).toEqual(
      {
        ok: false,
        reason: "ZONE_INACTIVE",
      },
    );
    expect(quoteOrder({ mode: "delivery", lines }, ctx(thursday)).delivery).toEqual({
      ok: false,
      reason: "ZONE_NOT_FOUND",
    });
  });

  it("no cobra envío fuera de domicilio", () => {
    const q = quoteOrder({ mode: "table", lines: [granizado("g8")] }, ctx(thursday));
    expect(q.delivery).toBeNull();
    expect(q.total).toBe(8000);
  });

  it("rechaza pedidos vacíos", () => {
    expect(() => quoteOrder({ mode: "table", lines: [] }, ctx(thursday))).toThrow(EmptyOrderError);
  });
});
