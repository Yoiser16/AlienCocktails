"use client";

import { Check, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useMemo, useState, useSyncExternalStore } from "react";
import type { MenuProduct } from "@/domains/catalog/catalog.logic";
import { flavorGroup } from "@/domains/catalog/catalog.logic";
import type { CatalogOptionGroup } from "@/domains/catalog/catalog.types";
import { MAX_LINE_QUANTITY, PricingError, priceLine } from "@/domains/pricing/pricing.logic";
import { useCart } from "@/features/cart/cart.store";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { Button } from "@/ui/button";
import { ConfiguratorVisual } from "./configurator-visual";
import {
  cupScale,
  groupKind,
  groupUnits,
  initialPicks,
  toppingVisuals,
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
  const toppings = toppingVisuals(product, picks);
  const syringes = product.optionGroups
    .filter((g) => g.allowRepeat)
    .reduce((sum, g) => sum + groupUnits(g, picks), 0);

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
        categorySlug: product.categorySlug,
      },
    });
    setAdded(true);
  };

  const change = (group: CatalogOptionGroup, optionId: string, next: number) => {
    setAdded(false);
    setTouchedPicks(updatePicks(group, picks, optionId, next));
  };

  const hasSizes = product.variants.length > 1;
  const toppingUnits = product.optionGroups
    .filter((g) => groupKind(g) === "multi")
    .reduce((sum, g) => sum + groupUnits(g, picks), 0);
  const summary = [
    hasSizes ? variant?.name : null,
    chosenFlavor?.name,
    toppingUnits > 0 ? `${toppingUnits} topping${toppingUnits > 1 ? "s" : ""}` : null,
    syringes > 0 ? `${syringes} jeringa${syringes > 1 ? "s" : ""}` : null,
  ].filter(Boolean);

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_1.05fr] md:items-start lg:gap-16">
      <ConfiguratorVisual
        color={cupColor}
        scale={cupScale(variant?.sizeOz ?? null)}
        toppings={toppings}
        syringes={syringes}
      />

      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-[0.95] font-black tracking-tight uppercase sm:text-5xl">
          {product.name}
        </h1>
        {product.description && (
          <p className="mt-4 max-w-prose leading-relaxed text-ink-muted">{product.description}</p>
        )}

        {hasSizes && (
          <fieldset className="mt-10">
            <StepLegend step={1} title="Tamaño" />
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {product.variants.map((v) => (
                <label
                  key={v.id}
                  className="group relative flex cursor-pointer flex-col items-start rounded-xl border border-ink/10 bg-ink/[0.02] px-4 pt-3 pb-3.5 transition-colors hover:border-ink/25 has-[:checked]:border-transparent has-[:checked]:bg-neon/[0.07] has-[:checked]:neon-tube has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neon"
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
                  {v.sizeOz ? (
                    <span className="font-display text-2xl leading-none font-black tabular-nums sm:text-3xl">
                      {v.sizeOz}{" "}
                      <span className="font-sans text-xs font-bold tracking-widest text-ink-muted uppercase">
                        oz
                      </span>
                    </span>
                  ) : (
                    <span className="font-extrabold">{v.name}</span>
                  )}
                  <span className="mt-2 text-sm text-ink-muted tabular-nums group-has-[:checked]:text-ink">
                    {v.available ? formatCOP(v.price) : "Agotado"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {product.optionGroups.map((group, index) => {
          const kind = groupKind(group);
          const units = groupUnits(group, picks);
          return (
            <fieldset key={group.id} className="mt-10">
              <StepLegend
                step={index + (hasSizes ? 2 : 1)}
                title={group.name}
                hint={
                  <>
                    {kind === "multi" && group.freeQuantity > 0 && (
                      <FreeMeter used={units} free={group.freeQuantity} />
                    )}
                    {groupHint(group, units)}
                  </>
                }
              />
              {kind === "counter" ? (
                <ul className="mt-4 grid gap-2.5">
                  {group.options.map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-ink/[0.02] py-2.5 pr-2.5 pl-4"
                    >
                      <span>
                        <span className="block font-bold">{o.name}</span>
                        <span className="text-sm text-ink-muted tabular-nums">
                          {o.available ? `+${formatCOP(o.priceDelta)} c/u` : "Agotado"}
                        </span>
                      </span>
                      <Stepper
                        label={o.name}
                        value={picks[o.id] ?? 0}
                        disabled={!o.available}
                        canIncrease={units < group.maxSelect}
                        onChange={(n) => change(group, o.id, n)}
                      />
                    </li>
                  ))}
                </ul>
              ) : kind === "multi" ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.options.map((o) => {
                    const count = picks[o.id] ?? 0;
                    const full = units >= group.maxSelect && count === 0;
                    return (
                      <li key={o.id}>
                        <label className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/15 px-4 py-2.5 text-sm font-semibold transition-colors hover:border-ink/35 has-[:checked]:border-neon has-[:checked]:bg-neon/10 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neon">
                          <input
                            type="checkbox"
                            name={group.id}
                            className="sr-only"
                            checked={count > 0}
                            disabled={!o.available || full}
                            onChange={(e) => change(group, o.id, e.target.checked ? 1 : 0)}
                          />
                          <Check
                            aria-hidden="true"
                            className="-ml-1 hidden size-4 text-neon group-has-[:checked]:block"
                          />
                          <span className={cn(!o.available && "line-through")}>{o.name}</span>
                          {!o.available && (
                            <span className="text-xs font-normal text-ink-muted">agotado</span>
                          )}
                          {o.available && o.description && (
                            <span className="font-normal text-ink-muted">· {o.description}</span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-6">
                  {group.options.map((o) => (
                    <li key={o.id} className="border-b border-ink/[0.07]">
                      <label
                        className="group relative -mx-2 my-1 flex cursor-pointer items-center gap-4 overflow-hidden rounded-lg px-4 py-3 transition-colors hover:bg-ink/[0.03] has-[:checked]:bg-[linear-gradient(90deg,color-mix(in_srgb,var(--flavor)_24%,transparent),transparent_80%)] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-neon"
                        style={{ ["--flavor" as string]: o.colorHex ?? "var(--color-neon)" }}
                      >
                        <input
                          type="radio"
                          name={group.id}
                          className="sr-only"
                          checked={(picks[o.id] ?? 0) > 0}
                          disabled={!o.available}
                          onChange={(e) => change(group, o.id, e.target.checked ? 1 : 0)}
                        />
                        {/* Tubo de neón del color del sabor: solo se enciende el elegido. */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-[var(--flavor)] opacity-0 shadow-[0_0_10px_var(--flavor),0_0_22px_var(--flavor)] transition-opacity duration-300 group-has-[:checked]:opacity-100"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block leading-tight font-bold">{o.name}</span>
                          {(o.available ? o.description : "Agotado hoy") && (
                            <span className="mt-1 block text-[0.7rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
                              {o.available ? o.description : "Agotado hoy"}
                            </span>
                          )}
                        </span>
                        <Check
                          aria-hidden="true"
                          className="size-4 shrink-0 text-neon opacity-0 transition-opacity group-has-[:checked]:opacity-100"
                        />
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          );
        })}

        <div
          data-sticky-bar
          className="sticky bottom-0 -mx-4 mt-12 border-t border-ink/10 bg-void/95 px-4 py-4 md:static md:mx-0 md:border-t md:bg-transparent md:px-0 md:pt-6 md:pb-0"
        >
          {summary.length > 0 && (
            <p className="mb-4 hidden text-sm text-ink-muted md:block">
              <span className="mr-2 text-[0.7rem] font-semibold tracking-[0.16em] uppercase">
                Tu pedido
              </span>
              <span className="text-ink">{summary.join(" · ")}</span>
            </p>
          )}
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
                <span className="-ml-1 hidden sm:inline">al pedido</span>
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-void/30" />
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

function StepLegend({ step, title, hint }: { step: number; title: string; hint?: ReactNode }) {
  return (
    <legend className="flex w-full items-center justify-between gap-4 border-b border-ink/10 pb-3">
      <span className="flex items-baseline gap-3">
        <span aria-hidden="true" className="font-display text-xs font-bold text-neon tabular-nums">
          {String(step).padStart(2, "0")}
        </span>
        <span className="font-display text-sm font-bold tracking-[0.18em] uppercase">{title}</span>
      </span>
      {hint && (
        <span
          className="flex items-center gap-2.5 text-xs text-ink-muted tabular-nums"
          aria-live="polite"
        >
          {hint}
        </span>
      )}
    </legend>
  );
}

/** Tres rayitas que se encienden a medida que se usan los toppings gratis. */
function FreeMeter({ used, free }: { used: number; free: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {Array.from({ length: free }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-4 rounded-full transition-colors duration-300",
            i < used ? "bg-neon shadow-[0_0_8px_var(--color-neon)]" : "bg-ink/15",
          )}
        />
      ))}
    </span>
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
      className="flex items-center rounded-full border border-ink/15 bg-ink/[0.02]"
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
