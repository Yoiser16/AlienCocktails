"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { CategoryIcon } from "@/ui/category-icon";
import { CupImage, servedInCup } from "@/ui/cup-image";
import { type CartLine, MAX_QUANTITY, useCart } from "./cart.store";

interface CartLineItemProps {
  line: CartLine;
  /** Versión del panel lateral: miniatura y textos más pequeños. */
  compact?: boolean;
  /** Se llama al seguir un enlace (el panel lateral se cierra). */
  onNavigate?: () => void;
}

/** Un producto del pedido: miniatura, opciones, cantidad, precio y quitar. */
export function CartLineItem({ line: l, compact = false, onNavigate }: CartLineItemProps) {
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const accent = l.display.accentHex ?? "#32dc6e";
  // Carritos guardados antes de existir categorySlug: se muestran con el vaso.
  const withCup = !l.display.categorySlug || servedInCup(l.display.categorySlug);

  return (
    <li className={cn("flex border-b border-ink/[0.07]", compact ? "gap-4 py-4" : "gap-5 py-6")}>
      <Link
        href={`/menu/${l.display.slug}`}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden="true"
        className={cn(
          "relative flex shrink-0 justify-center overflow-hidden rounded-2xl border border-ink/[0.06]",
          compact ? "size-16" : "size-24 sm:size-28",
          withCup ? "items-end pb-1.5" : "items-center",
        )}
        style={{
          background: `radial-gradient(60% 55% at 50% 60%, color-mix(in srgb, ${accent} 22%, transparent), transparent 100%), linear-gradient(to bottom, #050b0a, #0a1411)`,
        }}
      >
        {withCup ? (
          <CupImage color={accent} width={compact ? 48 : 80} className="h-[78%] w-auto" />
        ) : (
          <CategoryIcon
            category={l.display.categorySlug ?? ""}
            color={accent}
            className={compact ? "size-7" : "size-10"}
          />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <Link
            href={`/menu/${l.display.slug}`}
            onClick={onNavigate}
            className={cn(
              "leading-tight font-bold transition-colors hover:text-neon",
              compact ? "text-sm" : "text-lg",
            )}
          >
            {l.display.productName}
          </Link>
          <span className={cn("font-bold tabular-nums", compact ? "text-sm" : "text-lg")}>
            {formatCOP(l.display.unitPrice * l.quantity)}
          </span>
        </div>
        <p
          className={cn(
            "mt-1 leading-relaxed text-ink-muted",
            compact ? "line-clamp-2 text-xs" : "text-sm",
          )}
        >
          {[l.display.variantName, ...l.display.optionNames].join(" · ")}
        </p>
        <div
          className={cn(
            "mt-auto flex items-center justify-between gap-3",
            compact ? "pt-2.5" : "pt-4",
          )}
        >
          <div
            className="flex items-center rounded-full border border-ink/15 bg-ink/[0.02]"
            role="group"
            aria-label={`Cantidad de ${l.display.productName}`}
          >
            <button
              type="button"
              className={cn(
                "flex items-center justify-center rounded-full disabled:opacity-35",
                compact ? "size-8" : "size-9",
              )}
              onClick={() => setQuantity(l.key, l.quantity - 1)}
              disabled={l.quantity <= 1}
              aria-label="Quitar uno"
            >
              <Minus className="size-3.5" aria-hidden="true" />
            </button>
            <span
              className="w-6 text-center text-sm font-extrabold tabular-nums"
              aria-live="polite"
            >
              {l.quantity}
            </span>
            <button
              type="button"
              className={cn(
                "flex items-center justify-center rounded-full disabled:opacity-35",
                compact ? "size-8" : "size-9",
              )}
              onClick={() => setQuantity(l.key, l.quantity + 1)}
              disabled={l.quantity >= MAX_QUANTITY}
              aria-label="Agregar uno"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => remove(l.key)}
            className="rounded-full px-2 py-2 text-[0.7rem] font-semibold tracking-[0.16em] text-ink-muted uppercase underline-offset-4 transition-colors hover:text-danger hover:underline"
            aria-label={`Quitar ${l.display.productName} del pedido`}
          >
            Quitar
          </button>
        </div>
      </div>
    </li>
  );
}

/** Vaciar todo el pedido, con confirmación en el mismo lugar para no borrarlo de un toque. */
export function ClearCartButton({ className }: { className?: string }) {
  const clear = useCart((s) => s.clear);
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={cn(
          "text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase underline-offset-4 transition-colors hover:text-danger hover:underline",
          className,
        )}
      >
        Vaciar pedido
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label="Confirmar vaciar pedido"
      className={cn("flex basis-full flex-wrap items-center justify-end gap-3 text-sm", className)}
    >
      <span className="text-ink-muted">¿Sacamos todo de la nave?</span>
      <button
        type="button"
        autoFocus
        onClick={() => {
          clear();
          setConfirming(false);
        }}
        className="rounded-full bg-danger/15 px-4 py-1.5 font-bold text-danger ring-1 ring-danger/40 transition-colors hover:bg-danger/25"
      >
        Sí, vaciar
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-full px-3 py-1.5 font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        Cancelar
      </button>
    </div>
  );
}
