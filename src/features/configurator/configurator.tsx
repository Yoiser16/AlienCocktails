"use client";

import { Check, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { MenuProduct } from "@/domains/catalog/catalog.logic";
import { flavorGroup } from "@/domains/catalog/catalog.logic";
import type { CatalogOptionGroup } from "@/domains/catalog/catalog.types";
import { MAX_LINE_QUANTITY, PricingError, priceLine } from "@/domains/pricing/pricing.logic";
import { useCart } from "@/features/cart/cart.store";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { Button } from "@/ui/button";
import { CupGlyph } from "@/ui/cup-glyph";
import {
  groupKind,
  groupUnits,
  initialPicks,
  toSelections,
  updatePicks,
  type Picks,
} from "./configurator.logic";

const subscribeNoop = () => () => {};

function groupHint(group: CatalogOptionGroup, units: number): string {
  if (groupKind(group) === "single") return group.minSelect > 0 ? "Elige uno" : "Opcional";
  if (group.freeQuantity > 0) {
    const free = Math.max(0, group.freeQuantity - units);
    return free > 0
      ? `${free} gratis por elegir`
      : `Extra ${formatCOP(group.extraUnitPrice)} c/u, máximo ${group.maxSelect}`;
  }
  return `Hasta ${group.maxSelect}`;
}

export function Configurator({ product }: { product: MenuProduct }) {
  const firstVariant = product.variants.find((v) => v.available) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstVariant?.id ?? "");
  // ?sabor=<id> llega desde el espectro de sabores de la home. Se lee en el navegador para que
  // la página siga siendo estática; mientras el cliente no toque nada, manda la URL.
  const preferredFlavor = useSyncExternalStore(
    subscribeNoop,
    () => new URLSearchParams(window.location.search).get("sabor"),
    () => null,
  );
  const [touchedPicks, setTouchedPicks] = useState<Picks | null>(null);
  const picks = touchedPicks ?? initialPicks(product, preferredFlavor);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);

  const catalog = useMemo(() => new Map([[product.id, product]]), [product]);
  const selections = toSelections(picks);
  const line = { productId: product.id, variantId, quantity, selections };

  let priced: ReturnType<typeof priceLine> | null = null;
  let problem: string | null = null;
  try {
    // Para mostrar el precio basta una modalidad permitida; el servidor cotiza con la real.
    priced = priceLine(line, catalog, product.modes[0] ?? "pickup");
  } catch (e) {
    if (!(e instanceof PricingError)) throw e;
    problem =
      e.code === "GROUP_BELOW_MIN" ? "Te falta elegir el sabor." : "Revisa las opciones marcadas.";
  }

  const flavor = flavorGroup(product);
  const chosenFlavor = flavor?.options.find((o) => picks[o.id]);
  const cupColor = chosenFlavor?.colorHex ?? product.accentHex ?? "#32dc6e";
  const variant = product.variants.find((v) => v.id === variantId);
  const cupScale = variant?.sizeOz ? 0.78 + (variant.sizeOz - 8) * 0.03 : 1;

  const onAdd = () => {
    if (!priced) return;
    add({
      ...line,
      display: {
        unitPrice: priced.unitPrice,
        productName: product.name,
        variantName: priced.variantName,
        optionNames: priced.options.map((o) =>
          o.quantity > 1 ? `${o.name} ×${o.quantity}` : o.name,
        ),
        accentHex: cupColor,
        slug: product.slug,
      },
    });
    setAdded(true);
  };

  const change = (group: CatalogOptionGroup, optionId: string, next: number) => {
    setAdded(false);
    setTouchedPicks(updatePicks(group, picks, optionId, next));
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-start">
      <div
        className="relative flex aspect-square items-end justify-center overflow-hidden rounded-[var(--radius-card)] bg-surface md:sticky md:top-24"
        style={{
          background: `radial-gradient(70% 60% at 50% 70%, color-mix(in srgb, ${cupColor} 30%, transparent), transparent 70%), var(--color-surface)`,
        }}
      >
        <CupGlyph
          color={cupColor}
          className="mb-[8%] w-[42%] transition-transform duration-500"
          // El tamaño del vaso sigue a la variante elegida.
          style={{ transform: `scale(${cupScale})`, transformOrigin: "bottom" }}
        />
      </div>

      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-none font-black tracking-tight uppercase sm:text-5xl">
          {product.name}
        </h1>
        {product.description && <p className="mt-3 text-ink-muted">{product.description}</p>}

        {product.variants.length > 1 && (
          <fieldset className="mt-8">
            <legend className="text-lg font-extrabold">Tamaño</legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {product.variants.map((v) => (
                <label
                  key={v.id}
                  className={cn(
                    "relative flex cursor-pointer flex-col rounded-2xl border px-3 py-3 has-[:checked]:border-neon has-[:checked]:bg-neon/10 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-45 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-neon",
                    "border-ink/15",
                  )}
                >
                  <input
                    type="radio"
                    name="variant"
                    className="sr-only"
                    checked={variantId === v.id}
                    disabled={!v.available}
                    onChange={() => {
                      setAdded(false);
                      setVariantId(v.id);
                    }}
                  />
                  <span className="font-extrabold">{v.name}</span>
                  <span className="text-sm text-ink-muted tabular-nums">
                    {v.available ? formatCOP(v.price) : "Agotado"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {product.optionGroups.map((group) => {
          const kind = groupKind(group);
          const units = groupUnits(group, picks);
          return (
            <fieldset key={group.id} className="mt-8">
              <legend className="flex w-full items-baseline justify-between gap-3">
                <span className="text-lg font-extrabold">{group.name}</span>
                <span className="text-sm text-ink-muted" aria-live="polite">
                  {groupHint(group, units)}
                </span>
              </legend>
              <ul className={cn("mt-3 grid gap-2", kind !== "counter" && "sm:grid-cols-2")}>
                {group.options.map((o) => {
                  const count = picks[o.id] ?? 0;
                  // En un grupo de elección única elegir otra opción reemplaza la actual; nunca está lleno.
                  const full = kind === "multi" && units >= group.maxSelect && count === 0;
                  if (kind === "counter") {
                    return (
                      <li
                        key={o.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-ink/15 px-4 py-3"
                      >
                        <span>
                          <span className="block font-bold">{o.name}</span>
                          <span className="text-sm text-ink-muted tabular-nums">
                            {o.available ? `+${formatCOP(o.priceDelta)} c/u` : "Agotado"}
                          </span>
                        </span>
                        <Stepper
                          label={o.name}
                          value={count}
                          disabled={!o.available}
                          canIncrease={units < group.maxSelect}
                          onChange={(n) => change(group, o.id, n)}
                        />
                      </li>
                    );
                  }
                  return (
                    <li key={o.id}>
                      <label
                        className="flex cursor-pointer items-center gap-3 rounded-2xl border border-ink/15 px-4 py-3 has-[:checked]:border-neon has-[:checked]:bg-neon/10 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-45 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-neon"
                        style={o.colorHex ? { ["--swatch" as string]: o.colorHex } : undefined}
                      >
                        <input
                          type={kind === "single" ? "radio" : "checkbox"}
                          name={group.id}
                          className="peer sr-only"
                          checked={count > 0}
                          disabled={!o.available || full}
                          onChange={(e) => change(group, o.id, e.target.checked ? 1 : 0)}
                        />
                        {o.colorHex ? (
                          <span
                            aria-hidden="true"
                            className="size-6 shrink-0 rounded-full bg-[var(--swatch)] ring-2 ring-ink/10"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="flex size-6 shrink-0 items-center justify-center rounded-md border border-ink/30 peer-checked:border-neon peer-checked:bg-neon peer-checked:text-void"
                          >
                            <Check className="size-4" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block leading-tight font-bold">{o.name}</span>
                          {(o.available ? o.description : "Agotado hoy") && (
                            <span className="text-sm text-ink-muted">
                              {o.available ? o.description : "Agotado hoy"}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}

        <div
          data-sticky-bar
          className="sticky bottom-0 -mx-4 mt-10 border-t border-ink/10 bg-void/90 px-4 py-4 backdrop-blur-md md:static md:mx-0 md:border-0 md:bg-transparent md:p-0"
        >
          {problem && (
            <p className="mb-3 text-sm font-bold text-warn" role="status">
              {problem}
            </p>
          )}
          {added ? (
            <div className="flex flex-col gap-3 sm:flex-row" role="status">
              <Button asChild size="lg" className="flex-1">
                <Link href="/carrito">Ver mi pedido</Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="flex-1">
                <Link href="/menu">Seguir pidiendo</Link>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Stepper
                label="Cantidad"
                value={quantity}
                min={1}
                canIncrease={quantity < MAX_LINE_QUANTITY}
                onChange={(n) => {
                  setAdded(false);
                  setQuantity(n);
                }}
              />
              <Button
                size="lg"
                className="flex-1"
                disabled={!priced || !product.available}
                onClick={onAdd}
              >
                Agregar
                <span className="hidden sm:inline">al pedido</span>
                <span className="tabular-nums" aria-live="polite">
                  {priced ? formatCOP(priced.lineTotal) : ""}
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({
  label,
  value,
  min = 0,
  disabled = false,
  canIncrease,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  disabled?: boolean;
  canIncrease: boolean;
  onChange: (next: number) => void;
}) {
  return (
    <div
      className="flex items-center rounded-full border border-ink/15"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className="flex size-11 items-center justify-center rounded-full disabled:opacity-35"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label={`Quitar ${label.toLowerCase()}`}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className="w-7 text-center font-extrabold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="flex size-11 items-center justify-center rounded-full disabled:opacity-35"
        onClick={() => onChange(value + 1)}
        disabled={disabled || !canIncrease}
        aria-label={`Agregar ${label.toLowerCase()}`}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
