"use client";

import { ArrowRight, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { useHydrated } from "@/lib/use-hydrated";
import { formatCOP } from "@/lib/money";
import { Button } from "@/ui/button";
import { CategoryIcon } from "@/ui/category-icon";
import { CupImage, servedInCup } from "@/ui/cup-image";
import { MAX_QUANTITY, useCart } from "./cart.store";
import { EmptyCart, type CartCategory } from "./empty-cart";

const EYEBROW = "text-[0.7rem] font-semibold tracking-[0.2em] text-ink-muted uppercase";

export function CartView({ categories }: { categories: CartCategory[] }) {
  const hydrated = useHydrated();
  const { lines, setQuantity, remove } = useCart();

  if (!hydrated) {
    return <div className="mt-8 h-80 animate-pulse rounded-[var(--radius-card)] bg-surface" />;
  }

  if (lines.length === 0) return <EmptyCart categories={categories} />;

  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const estimate = lines.reduce((sum, l) => sum + l.display.unitPrice * l.quantity, 0);

  return (
    <div className="grid gap-10 pt-2 md:grid-cols-[1.5fr_1fr] md:items-start lg:gap-16">
      <ul>
        {lines.map((l) => {
          const accent = l.display.accentHex ?? "#32dc6e";
          // Carritos guardados antes de existir categorySlug: se muestran con el vaso.
          const withCup = !l.display.categorySlug || servedInCup(l.display.categorySlug);
          return (
            <li key={l.key} className="flex gap-5 border-b border-ink/[0.07] py-6">
              <Link
                href={`/menu/${l.display.slug}`}
                tabIndex={-1}
                aria-hidden="true"
                className={cn(
                  "relative flex size-24 shrink-0 justify-center overflow-hidden rounded-2xl border border-ink/[0.06] sm:size-28",
                  withCup ? "items-end pb-2" : "items-center",
                )}
                style={{
                  background: `radial-gradient(60% 55% at 50% 60%, color-mix(in srgb, ${accent} 22%, transparent), transparent 100%), linear-gradient(to bottom, #050b0a, #0a1411)`,
                }}
              >
                {withCup ? (
                  <CupImage color={accent} width={80} className="h-[78%] w-auto" />
                ) : (
                  <CategoryIcon
                    category={l.display.categorySlug ?? ""}
                    color={accent}
                    className="size-10"
                  />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <Link
                    href={`/menu/${l.display.slug}`}
                    className="text-lg leading-tight font-bold transition-colors hover:text-neon"
                  >
                    {l.display.productName}
                  </Link>
                  <span className="text-lg font-bold tabular-nums">
                    {formatCOP(l.display.unitPrice * l.quantity)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {[l.display.variantName, ...l.display.optionNames].join(" · ")}
                </p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <div
                    className="flex items-center rounded-full border border-ink/15 bg-ink/[0.02]"
                    role="group"
                    aria-label={`Cantidad de ${l.display.productName}`}
                  >
                    <button
                      type="button"
                      className="flex size-9 items-center justify-center rounded-full disabled:opacity-35"
                      onClick={() => setQuantity(l.key, l.quantity - 1)}
                      disabled={l.quantity <= 1}
                      aria-label="Quitar uno"
                    >
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <span
                      className="w-6 text-center text-sm font-extrabold tabular-nums"
                      aria-live="polite"
                    >
                      {l.quantity}
                    </span>
                    <button
                      type="button"
                      className="flex size-9 items-center justify-center rounded-full disabled:opacity-35"
                      onClick={() => setQuantity(l.key, l.quantity + 1)}
                      disabled={l.quantity >= MAX_QUANTITY}
                      aria-label="Agregar uno"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(l.key)}
                    className="rounded-full px-2 py-2 text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase underline-offset-4 transition-colors hover:text-danger hover:underline"
                    aria-label={`Quitar ${l.display.productName} del pedido`}
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          );
        })}
        <li className="pt-6">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-sm font-bold text-ink-muted transition-colors hover:text-neon"
          >
            <Plus className="size-4" aria-hidden="true" />
            Agregar algo más
          </Link>
        </li>
      </ul>

      <aside className="rounded-[1.75rem] border border-ink/[0.08] bg-[linear-gradient(to_bottom,rgb(255_255_255/0.03),transparent)] p-6 md:sticky md:top-28 md:p-8">
        <p className={EYEBROW}>Resumen</p>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Productos ({count})</dt>
            <dd className="font-semibold tabular-nums">{formatCOP(estimate)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">Envío y promociones</dt>
            <dd className="text-ink-muted">Siguiente paso</dd>
          </div>
        </dl>
        <div className="mt-6 flex items-end justify-between gap-4 border-t border-ink/10 pt-6">
          <span className={EYEBROW}>Total estimado</span>
          <span className="font-display text-3xl leading-none font-black tabular-nums">
            {formatCOP(estimate)}
          </span>
        </div>
        <Button asChild size="lg" className="mt-8 w-full">
          <Link href="/checkout">
            Continuar
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        </Button>
        <p className="mt-5 text-center text-xs leading-relaxed text-ink-muted">
          Pagas en efectivo, Nequi o Daviplata. El 2x1 de los miércoles se aplica solo.
        </p>
      </aside>
    </div>
  );
}
