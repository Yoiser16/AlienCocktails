"use client";

import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useHydrated } from "@/lib/use-hydrated";
import { formatCOP } from "@/lib/money";
import { Button } from "@/ui/button";
import { CartLineItem, ClearCartButton } from "./cart-lines";
import { useCart } from "./cart.store";
import { EmptyCart, type CartCategory } from "./empty-cart";

const EYEBROW = "text-[0.7rem] font-semibold tracking-[0.2em] text-ink-muted uppercase";

export function CartView({ categories }: { categories: CartCategory[] }) {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);

  if (!hydrated) {
    return <div className="mt-8 h-80 animate-pulse rounded-[var(--radius-card)] bg-surface" />;
  }

  if (lines.length === 0) return <EmptyCart categories={categories} />;

  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const estimate = lines.reduce((sum, l) => sum + l.display.unitPrice * l.quantity, 0);

  return (
    <div className="grid gap-10 pt-2 md:grid-cols-[1.5fr_1fr] md:items-start lg:gap-16">
      <div>
        <ul>
          {lines.map((l) => (
            <CartLineItem key={l.key} line={l} />
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-sm font-bold text-ink-muted transition-colors hover:text-neon"
          >
            <Plus className="size-4" aria-hidden="true" />
            Agregar algo más
          </Link>
          <ClearCartButton />
        </div>
      </div>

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
