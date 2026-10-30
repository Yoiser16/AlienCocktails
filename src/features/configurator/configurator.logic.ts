import type { CatalogOptionGroup, CatalogProduct } from "@/domains/catalog/catalog.types";
import type { CartSelection } from "@/domains/pricing/pricing.logic";
import type { ToppingPiece } from "@/three/cup";

/** Cantidades elegidas por opción. */
export type Picks = Readonly<Record<string, number>>;

export type GroupKind = "single" | "multi" | "counter";

export function groupKind(group: CatalogOptionGroup): GroupKind {
  if (group.allowRepeat) return "counter";
  return group.maxSelect === 1 ? "single" : "multi";
}

export function groupUnits(group: CatalogOptionGroup, picks: Picks): number {
  return group.options.reduce((sum, o) => sum + (picks[o.id] ?? 0), 0);
}

/** Selección inicial: la primera opción disponible en grupos obligatorios de una sola opción. */
export function initialPicks(product: CatalogProduct, preferredOptionId?: string | null): Picks {
  const picks: Record<string, number> = {};
  for (const group of product.optionGroups) {
    if (groupKind(group) !== "single" || group.minSelect === 0) continue;
    const preferred = group.options.find((o) => o.id === preferredOptionId && o.available);
    const first = preferred ?? group.options.find((o) => o.available);
    if (first) picks[first.id] = 1;
  }
  return picks;
}

/** Aplica un cambio respetando el tipo de grupo y sus límites. */
export function updatePicks(
  group: CatalogOptionGroup,
  picks: Picks,
  optionId: string,
  next: number,
): Picks {
  const kind = groupKind(group);
  const ids = new Set(group.options.map((o) => o.id));
  if (kind === "single") {
    const cleared = Object.fromEntries(Object.entries(picks).filter(([id]) => !ids.has(id)));
    return next > 0 ? { ...cleared, [optionId]: 1 } : cleared;
  }
  const others = groupUnits(group, picks) - (picks[optionId] ?? 0);
  const allowed = Math.max(
    0,
    Math.min(next, group.maxSelect - others, kind === "multi" ? 1 : Infinity),
  );
  const updated = { ...picks, [optionId]: allowed };
  if (allowed === 0) delete updated[optionId];
  return updated;
}

export function toSelections(picks: Picks): CartSelection[] {
  return Object.entries(picks)
    .filter(([, quantity]) => quantity > 0)
    .map(([optionId, quantity]) => ({ optionId, quantity }));
}

const PIECES_PER_TOPPING = 3;

/** Piezas que caen en el vaso 3D: tres por cada topping elegido (perlas redondas, el resto gomitas). */
export function toppingVisuals(product: CatalogProduct, picks: Picks): ToppingPiece[] {
  return product.optionGroups
    .filter((g) => groupKind(g) === "multi")
    .flatMap((g) => g.options)
    .filter((o) => (picks[o.id] ?? 0) > 0)
    .flatMap((o) =>
      Array.from({ length: PIECES_PER_TOPPING }, (_, i) => ({
        key: `${o.id}-${i}`,
        color: o.colorHex ?? "#ffffff",
        shape: /perla/i.test(o.name) ? ("pearl" as const) : ("gummy" as const),
      })),
    );
}

/** Escala del vaso según las onzas (8 oz más pequeño, 16 oz más grande). */
export function cupScale(sizeOz: number | null): number {
  return sizeOz ? 0.86 + (sizeOz - 8) * 0.0325 : 1;
}
