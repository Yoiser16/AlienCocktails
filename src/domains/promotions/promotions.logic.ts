import type { PricedLine } from "@/domains/pricing/pricing.logic";
import type { COP } from "@/lib/money";
import type { LocalClock, Weekday } from "@/lib/time";

/** 2x1: por cada 2 unidades elegibles, la de menor precio base sale gratis. */
export interface BuyOneGetOnePromotion {
  id: string;
  name: string;
  type: "bogo";
  weekdays: readonly Weekday[];
  /** Categorías elegibles; si se indica `variantIds`, además se filtra por variante. */
  categoryIds: readonly string[];
  variantIds?: readonly string[];
}

export type Promotion = BuyOneGetOnePromotion;

export interface AppliedPromotion {
  promotionId: string;
  name: string;
  discount: COP;
}

function isEligible(line: PricedLine, promo: BuyOneGetOnePromotion): boolean {
  if (!promo.categoryIds.includes(line.categoryId)) return false;
  return !promo.variantIds || promo.variantIds.includes(line.variantId);
}

function applyBogo(lines: readonly PricedLine[], promo: BuyOneGetOnePromotion): COP {
  // Solo se regala el precio base; toppings extra y jeringas se cobran siempre.
  const units = lines
    .filter((l) => isEligible(l, promo))
    .flatMap((l) => Array.from({ length: l.quantity }, () => l.basePrice))
    .sort((a, b) => b - a);
  return units.reduce((sum, price, i) => (i % 2 === 1 ? sum + price : sum), 0);
}

export function applyPromotions(
  lines: readonly PricedLine[],
  promotions: readonly Promotion[],
  clock: LocalClock,
): AppliedPromotion[] {
  return promotions
    .filter((p) => p.weekdays.includes(clock.weekday))
    .map((p) => ({ promotionId: p.id, name: p.name, discount: applyBogo(lines, p) }))
    .filter((a) => a.discount > 0);
}
