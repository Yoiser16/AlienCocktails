import type { COP } from "@/lib/money";

export interface CatalogOption {
  id: string;
  groupId: string;
  name: string;
  /** Nota visible, p. ej. el licor del sabor. */
  description: string | null;
  priceDelta: COP;
  available: boolean;
  colorHex: string | null;
  containsAlcohol: boolean;
}

export interface CatalogOptionGroup {
  id: string;
  name: string;
  /** Unidades mínimas a elegir en el grupo (0 = opcional). */
  minSelect: number;
  /** Unidades máximas en el grupo. */
  maxSelect: number;
  /** Cuántas unidades del grupo van incluidas sin costo extra. */
  freeQuantity: number;
  /** Costo de cada unidad por encima de `freeQuantity`. */
  extraUnitPrice: COP;
  /** Si una misma opción puede elegirse más de una vez (p. ej. 2 jeringas). */
  allowRepeat: boolean;
  options: CatalogOption[];
}

export interface CatalogVariant {
  id: string;
  name: string;
  price: COP;
  sizeOz: number | null;
  available: boolean;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  available: boolean;
  containsAlcohol: boolean;
  /** Solo se puede pedir en estas modalidades (p. ej. narguile solo en mesa). */
  modes: readonly OrderMode[];
  variants: CatalogVariant[];
  optionGroups: CatalogOptionGroup[];
}

export type OrderMode = "delivery" | "pickup" | "table";

export const ORDER_MODES: readonly OrderMode[] = ["delivery", "pickup", "table"];
