"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useHydrated } from "@/lib/use-hydrated";
import { formatCOP } from "@/lib/money";
import { Button } from "@/ui/button";
import { CupImage } from "@/ui/cup-image";
import { UfoIcon } from "@/ui/icons";
import { MAX_QUANTITY, useCart } from "./cart.store";

export function CartView() {
  const hydrated = useHydrated();
  const { lines, setQuantity, remove } = useCart();

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-surface" />;
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 rounded-[var(--radius-card)] border border-ink/10 p-8">
        <UfoIcon className="h-10 w-16 text-alien" />
        <p className="text-xl font-extrabold">Tu pedido está vacío</p>
        <p className="text-ink-muted">
          El ovni todavía no ha abducido nada. Arma un granizado o mira la carta completa.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/menu/granizado-galactico">Arma tu granizado</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/menu">Ver la carta</Link>
          </Button>
        </div>
      </div>
    );
  }

  const estimate = lines.reduce((sum, l) => sum + l.display.unitPrice * l.quantity, 0);

  return (
    <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-start">
      <ul className="divide-y divide-ink/10">
        {lines.map((l) => (
          <li key={l.key} className="flex gap-4 py-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-surface">
              <CupImage
                color={l.display.accentHex ?? "#32dc6e"}
                width={48}
                className="h-14 w-auto"
              />
            </span>
            <div className="min-w-0 flex-1">
              <Link href={`/menu/${l.display.slug}`} className="font-extrabold hover:text-neon">
                {l.display.productName}
              </Link>
              <p className="text-sm text-ink-muted">
                {[l.display.variantName, ...l.display.optionNames].join(", ")}
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div
                  className="flex items-center rounded-full border border-ink/15"
                  role="group"
                  aria-label={`Cantidad de ${l.display.productName}`}
                >
                  <button
                    type="button"
                    className="flex size-10 items-center justify-center disabled:opacity-35"
                    onClick={() => setQuantity(l.key, l.quantity - 1)}
                    disabled={l.quantity <= 1}
                    aria-label="Quitar uno"
                  >
                    <Minus className="size-4" aria-hidden="true" />
                  </button>
                  <span className="w-6 text-center font-extrabold tabular-nums" aria-live="polite">
                    {l.quantity}
                  </span>
                  <button
                    type="button"
                    className="flex size-10 items-center justify-center disabled:opacity-35"
                    onClick={() => setQuantity(l.key, l.quantity + 1)}
                    disabled={l.quantity >= MAX_QUANTITY}
                    aria-label="Agregar uno"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <span className="font-extrabold tabular-nums">
                  {formatCOP(l.display.unitPrice * l.quantity)}
                </span>
                <button
                  type="button"
                  onClick={() => remove(l.key)}
                  className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-ink/8 hover:text-danger"
                  aria-label={`Quitar ${l.display.productName} del pedido`}
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="rounded-[var(--radius-card)] border border-ink/10 bg-surface p-6 md:sticky md:top-24">
        <dl className="flex items-baseline justify-between">
          <dt className="font-bold">Productos</dt>
          <dd className="text-2xl font-extrabold tabular-nums">{formatCOP(estimate)}</dd>
        </dl>
        <p className="mt-2 text-sm text-ink-muted">
          Las promociones y el envío se calculan en el siguiente paso, según cómo lo recibas.
        </p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/checkout">Continuar</Link>
        </Button>
        <Button asChild variant="ghost" className="mt-2 w-full">
          <Link href="/menu">Agregar algo más</Link>
        </Button>
      </aside>
    </div>
  );
}
