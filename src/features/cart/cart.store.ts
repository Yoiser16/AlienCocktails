"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { CartLineInput, CartSelection } from "@/domains/pricing/pricing.logic";

export interface CartLine extends CartLineInput {
  /** Identificador local de la línea (no es del servidor). */
  key: string;
  /** Datos de presentación; el precio real lo calcula el servidor al cotizar. */
  display: {
    /** Precio unitario estimado al agregar (sin promos ni envío). */
    unitPrice: number;
    productName: string;
    variantName: string;
    optionNames: string[];
    accentHex: string | null;
    slug: string;
    /** Categoría del producto (decide si se muestra el vaso o el ícono). Falta en carritos viejos. */
    categorySlug?: string;
  };
}

interface CartState {
  lines: CartLine[];
  add: (line: Omit<CartLine, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

/** localStorage puede no existir o lanzar (modo privado, sitio bloqueado): el carrito sigue en memoria. */
const safeStorage: StateStorage = {
  getItem: (name) => {
    // En el servidor no hay carrito (Node 26 expone un localStorage experimental que avisa al tocarlo).
    if (typeof window === "undefined") return null;
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      // sin persistencia
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      // sin persistencia
    }
  },
};

const sameSelections = (a: readonly CartSelection[], b: readonly CartSelection[]) => {
  const key = (s: readonly CartSelection[]) =>
    s
      .map((x) => `${x.optionId}:${x.quantity}`)
      .sort()
      .join("|");
  return key(a) === key(b);
};

export const MAX_QUANTITY = 20;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line) =>
        set((state) => {
          // La misma configuración suma cantidad en lugar de duplicar la línea.
          const existing = state.lines.find(
            (l) =>
              l.productId === line.productId &&
              l.variantId === line.variantId &&
              sameSelections(l.selections, line.selections),
          );
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l === existing
                  ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) }
                  : l,
              ),
            };
          }
          return { lines: [...state.lines, { ...line, key: crypto.randomUUID() }] };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          lines: state.lines.map((l) =>
            l.key === key ? { ...l, quantity: Math.max(1, Math.min(MAX_QUANTITY, quantity)) } : l,
          ),
        })),
      remove: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "alien-cart-v1",
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ lines: state.lines }),
    },
  ),
);

export const selectItemCount = (state: CartState) =>
  state.lines.reduce((sum, l) => sum + l.quantity, 0);
