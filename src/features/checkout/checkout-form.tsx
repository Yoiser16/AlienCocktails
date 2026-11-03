"use client";

import {
  ArrowUpRight,
  Banknote,
  Bike,
  QrCode,
  Radar,
  ShieldCheck,
  Smartphone,
  Store,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import type { PlaceOrderResult, QuoteResult } from "@/domains/ordering/order.service";
import type { OrderQuote } from "@/domains/ordering/order-totals.logic";
import type { StoreZone } from "@/domains/store/store.logic";
import type { TransferAccount } from "@/domains/store/store.schema";
import { useCart } from "@/features/cart/cart.store";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "@/ui/button";
import { Abduction } from "./abduction";
import { arrowBubbleClass, inputClass, labelClass, pillButtonClass } from "@/ui/form-styles";
import { ChoiceTile, StepCard } from "./checkout-ui";
import { parseTableCookie, TABLE_COOKIE } from "./table-cookie";
import { Turnstile } from "./turnstile";

type Mode = "delivery" | "pickup" | "table";
type Payment = "cash" | "transfer";

interface CheckoutFormProps {
  zones: StoreZone[];
  transferAccounts: TransferAccount[];
  prepMinutes: number;
  /** Dirección del local (para quien recoge). */
  storeAddress: string;
  turnstileSiteKey: string;
  quoteAction: (input: unknown) => Promise<QuoteResult>;
  placeOrderAction: (input: unknown) => Promise<PlaceOrderResult>;
}

const subscribeNoop = () => () => {};

function readTableSession() {
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${TABLE_COOKIE}=`))
    ?.slice(TABLE_COOKIE.length + 1);
  return raw ?? null;
}

/** Opciones del selector de barrio: cada barrio apunta a su zona de domicilio. */
function neighborhoodOptions(zones: StoreZone[]) {
  return zones.flatMap((z) =>
    (z.neighborhoods.length ? z.neighborhoods : [z.name]).map((n) => ({
      value: `${z.id}|${n}`,
      label: n,
      zone: z,
    })),
  );
}

export function CheckoutForm({
  zones,
  transferAccounts,
  prepMinutes,
  storeAddress,
  turnstileSiteKey,
  quoteAction,
  placeOrderAction,
}: CheckoutFormProps) {
  const hydrated = useHydrated();
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const clearCart = useCart((s) => s.clear);
  const rawTable = useSyncExternalStore(subscribeNoop, readTableSession, () => null);
  const table = useMemo(() => parseTableCookie(rawTable ?? undefined), [rawTable]);
  const ids = useId();

  const [chosenMode, setChosenMode] = useState<Mode | null>(null);
  const mode: Mode = chosenMode ?? (table ? "table" : "delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [hood, setHood] = useState("");
  const [address, setAddress] = useState("");
  const [reference, setReference] = useState("");
  const [payment, setPayment] = useState<Payment>("cash");
  const [cashTendered, setCashTendered] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  const [quote, setQuote] = useState<{ quote: OrderQuote; open: boolean } | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [placed, setPlaced] = useState<{ token: string; number: number } | null>(null);
  const [pending, startTransition] = useTransition();

  const hoods = useMemo(() => neighborhoodOptions(zones), [zones]);
  const zoneId = hood.split("|")[0] || undefined;
  const cartLines = useMemo(
    () =>
      lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
        selections: l.selections,
      })),
    [lines],
  );

  // Cotización del servidor cada vez que cambia lo que afecta el precio.
  useEffect(() => {
    if (!hydrated || cartLines.length === 0) return;
    let cancelled = false;
    const id = setTimeout(() => {
      quoteAction({
        mode,
        lines: cartLines,
        zoneId: mode === "delivery" ? zoneId : undefined,
      }).then((r) => {
        if (cancelled) return;
        if (r.ok) {
          setQuote({ quote: r.quote, open: r.open });
          setQuoteError(null);
        } else {
          setQuote(null);
          setQuoteError(r.error);
        }
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [hydrated, cartLines, mode, zoneId, quoteAction]);

  if (!hydrated) {
    return <div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-surface" />;
  }

  if (placed) {
    return <Abduction color={lines[0]?.display.accentHex ?? "#ff2e6e"} number={placed.number} />;
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-ink/10 p-8">
        <p className="text-xl font-extrabold">Tu pedido está vacío</p>
        <p className="mt-2 text-ink-muted">Agrega algo de la carta para poder confirmarlo.</p>
        <Button asChild className="mt-5">
          <Link href="/menu">Ver la carta</Link>
        </Button>
      </div>
    );
  }

  const delivery = quote?.quote.delivery;
  const total = quote?.quote.total ?? 0;
  const deliveryReady = mode !== "delivery" || delivery?.ok === true;
  const canSubmit =
    consent && !pending && !!quote?.open && deliveryReady && (mode === "table" || !!captcha);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});
    const [zone, neighborhood] = hood.split("|");
    const common = {
      lines: cartLines,
      notes,
      consent,
      payment,
      turnstileToken: captcha ?? undefined,
    };
    const input =
      mode === "delivery"
        ? {
            mode,
            ...common,
            name,
            phone,
            zoneId: zone ?? "",
            neighborhood: neighborhood ?? "",
            address,
            reference,
            cashTendered: cashTendered ? Number(cashTendered.replace(/\D/g, "")) : undefined,
          }
        : mode === "pickup"
          ? { mode, ...common, name, phone }
          : { mode, ...common, name, tableToken: table?.token ?? "" };

    startTransition(async () => {
      const result = await placeOrderAction(input);
      if (result.ok) {
        setPlaced(result);
        clearCart();
        setTimeout(() => router.push(`/pedido/${result.token}`), 1900);
        return;
      }
      setSubmitError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      // El token de Turnstile ya se usó: pedir otro.
      setCaptcha(null);
      setCaptchaReset((n) => n + 1);
    });
  };

  const fieldError = (key: string) =>
    fieldErrors[key] ? (
      <p id={`${ids}-${key}-err`} className="mt-1 text-sm font-semibold text-danger">
        {fieldErrors[key]}
      </p>
    ) : null;

  const minFee = zones.length > 0 ? Math.min(...zones.map((z) => z.fee)) : null;
  const minEta = zones.length > 0 ? Math.min(...zones.map((z) => z.etaMinutes)) : null;
  let step = 0;
  const nextStep = () => ++step;

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:items-start lg:gap-10"
    >
      <div className="space-y-6">
        <StepCard step={nextStep()} title="¿Cómo lo quieres?">
          {table && mode === "table" ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] bg-neon/[0.06] p-5 neon-tube">
              <span className="flex items-center gap-4">
                <span className="flex size-11 items-center justify-center rounded-full bg-neon/10 ring-1 ring-neon/40">
                  <QrCode className="size-5 text-neon" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-bold">Mesa {table.number}</span>
                  <span className="text-sm text-ink-muted">Te lo llevamos a la mesa</span>
                </span>
              </span>
              <button
                type="button"
                className="text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase underline-offset-4 hover:text-ink hover:underline"
                onClick={() => setChosenMode("delivery")}
              >
                No estoy en la mesa
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceTile
                name="mode"
                checked={mode === "delivery"}
                onChange={() => setChosenMode("delivery")}
                icon={Bike}
                title="A domicilio"
                detail="Te lo llevamos frío y bien empacado."
                meta={
                  minFee !== null
                    ? `Envío desde ${formatCOP(minFee)}${minEta ? ` · ~${minEta} min` : ""}`
                    : undefined
                }
              />
              <ChoiceTile
                name="mode"
                checked={mode === "pickup"}
                onChange={() => setChosenMode("pickup")}
                icon={Store}
                title="Para recoger"
                detail={storeAddress}
                meta={`Listo en ~${prepMinutes} min · Sin envío`}
              />
            </div>
          )}
        </StepCard>

        <StepCard step={nextStep()} title="Tus datos">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className={cn(mode === "table" && "sm:col-span-2")}>
              <label htmlFor={`${ids}-name`} className={labelClass}>
                Nombre
                {mode === "table" && (
                  <span className="tracking-normal normal-case"> (opcional)</span>
                )}
              </label>
              <input
                id={`${ids}-name`}
                className={inputClass}
                autoComplete="given-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!fieldErrors.name}
                aria-describedby={fieldErrors.name ? `${ids}-name-err` : undefined}
                required={mode !== "table"}
                maxLength={60}
              />
              {fieldError("name")}
            </div>
            {mode !== "table" && (
              <div>
                <label htmlFor={`${ids}-phone`} className={labelClass}>
                  Celular
                </label>
                <input
                  id={`${ids}-phone`}
                  className={inputClass}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="300 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={!!fieldErrors.phone}
                  aria-describedby={fieldErrors.phone ? `${ids}-phone-err` : undefined}
                  required
                />
                {fieldError("phone")}
              </div>
            )}
          </div>
        </StepCard>

        {mode === "delivery" && (
          <StepCard step={nextStep()} title="¿A dónde lo llevamos?">
            <div className="space-y-5">
              <div>
                <label htmlFor={`${ids}-hood`} className={labelClass}>
                  Barrio
                </label>
                <select
                  id={`${ids}-hood`}
                  className={inputClass}
                  value={hood}
                  onChange={(e) => setHood(e.target.value)}
                  aria-invalid={!!fieldErrors.zoneId}
                  required
                >
                  <option value="">Elige tu barrio</option>
                  {zones.map((z) => (
                    <optgroup key={z.id} label={`${z.name} (envío ${formatCOP(z.fee)})`}>
                      {hoods
                        .filter((h) => h.zone.id === z.id)
                        .map((h) => (
                          <option key={h.value} value={h.value}>
                            {h.label}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
                {fieldError("zoneId")}
                <p className="mt-2 text-xs text-ink-muted">
                  ¿No está tu barrio? Escríbenos por WhatsApp y miramos si llegamos.
                </p>
              </div>
              <div>
                <label htmlFor={`${ids}-address`} className={labelClass}>
                  Dirección
                </label>
                <input
                  id={`${ids}-address`}
                  className={inputClass}
                  autoComplete="street-address"
                  placeholder="Calle 54 # 60-12, apto 301"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  aria-invalid={!!fieldErrors.address}
                  aria-describedby={fieldErrors.address ? `${ids}-address-err` : undefined}
                  required
                  maxLength={120}
                />
                {fieldError("address")}
              </div>
              <div>
                <label htmlFor={`${ids}-ref`} className={labelClass}>
                  Referencia <span className="tracking-normal normal-case">(opcional)</span>
                </label>
                <input
                  id={`${ids}-ref`}
                  className={inputClass}
                  placeholder="Portería, casa esquinera, frente al parque…"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  maxLength={120}
                />
              </div>
            </div>
          </StepCard>
        )}

        <StepCard step={nextStep()} title="¿Cómo pagas?">
          <div className="grid gap-3 sm:grid-cols-2">
            <ChoiceTile
              name="payment"
              checked={payment === "cash"}
              onChange={() => setPayment("cash")}
              icon={Banknote}
              title={mode === "delivery" ? "Efectivo al recibir" : "En la barra"}
              detail={
                mode === "delivery"
                  ? "El domiciliario lleva cambio."
                  : "Efectivo, tarjeta o como prefieras en el local."
              }
            />
            <ChoiceTile
              name="payment"
              checked={payment === "transfer"}
              onChange={() => setPayment("transfer")}
              icon={Smartphone}
              title="Nequi o Daviplata"
              detail="Transfieres y subes el comprobante después de pedir."
            />
          </div>
          {payment === "transfer" && transferAccounts.length > 0 && (
            <ul className="mt-4 grid gap-2">
              {transferAccounts.map((a) => (
                <li
                  key={`${a.provider}-${a.number}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-2xl bg-ink/[0.03] px-5 py-4 ring-1 ring-ink/[0.07]"
                >
                  <span className={labelClass}>{a.provider}</span>
                  <span className="font-display text-lg font-bold tracking-wide tabular-nums">
                    {a.number}
                  </span>
                  <span className="w-full text-xs text-ink-muted">A nombre de {a.holder}</span>
                </li>
              ))}
            </ul>
          )}
          {mode === "delivery" && payment === "cash" && (
            <div className="mt-5">
              <label htmlFor={`${ids}-cash`} className={labelClass}>
                ¿Con cuánto pagas? <span className="tracking-normal normal-case">(opcional)</span>
              </label>
              <input
                id={`${ids}-cash`}
                className={inputClass}
                inputMode="numeric"
                placeholder={
                  total ? `Por ejemplo ${formatCOP(Math.ceil(total / 10000) * 10000)}` : ""
                }
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                aria-invalid={!!fieldErrors.cashTendered}
              />
              {fieldError("cashTendered")}
            </div>
          )}
        </StepCard>

        <StepCard step={nextStep()} title="Notas para la barra" hint="Opcional">
          <label htmlFor={`${ids}-notes`} className="sr-only">
            Notas para la barra
          </label>
          <textarea
            id={`${ids}-notes`}
            className={cn(inputClass, "mt-0 min-h-28 resize-y")}
            placeholder="Sin pitillo, poquito hielo, es para un cumpleaños…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={280}
          />
        </StepCard>
      </div>

      {/* Resumen: misma bandeja de doble bisel, fija al hacer scroll en escritorio. */}
      <aside className="rise-in rounded-[2rem] bg-ink/[0.03] p-1.5 ring-1 ring-ink/[0.07] md:sticky md:top-28">
        <div className="rounded-[calc(2rem-0.375rem)] bg-[linear-gradient(to_bottom,#071510,#040b09)] p-6 shadow-[inset_0_1px_1px_rgb(255_255_255/0.07)] md:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-sm font-bold tracking-[0.18em] uppercase">
              Tu pedido
            </h2>
            <Link
              href="/carrito"
              className="text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase underline-offset-4 hover:text-ink hover:underline"
            >
              Editar
            </Link>
          </div>
          <ul className="mt-5 space-y-3">
            {lines.map((l) => (
              <li key={l.key} className="flex items-start gap-3 text-sm">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink/[0.05] text-xs font-bold tabular-nums ring-1 ring-ink/10">
                  {l.quantity}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{l.display.productName}</span>
                  <span className="block truncate text-xs text-ink-muted">
                    {[l.display.variantName, ...l.display.optionNames].join(" · ")}
                  </span>
                </span>
                <span className="tabular-nums">{formatCOP(l.display.unitPrice * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2.5 border-t border-ink/10 pt-5 text-sm" aria-live="polite">
            {quote ? (
              <>
                <Row label="Productos" value={formatCOP(quote.quote.subtotal)} />
                {quote.quote.promotions.map((p) => (
                  <Row
                    key={p.promotionId}
                    label={p.name}
                    value={`-${formatCOP(p.discount)}`}
                    accent
                  />
                ))}
                {mode === "delivery" && (
                  <Row
                    label="Domicilio"
                    value={
                      delivery?.ok ? formatCOP(delivery.fee) : zoneId ? "—" : "Elige tu barrio"
                    }
                  />
                )}
                <div className="flex items-end justify-between gap-4 border-t border-ink/10 pt-5">
                  <dt className={labelClass}>Total</dt>
                  <dd className="font-display text-3xl leading-none font-black tabular-nums">
                    {formatCOP(quote.quote.total)}
                  </dd>
                </div>
              </>
            ) : (
              <p className="text-ink-muted">{quoteError ?? "Calculando…"}</p>
            )}
          </dl>
          {delivery && !delivery.ok && delivery.reason === "BELOW_MIN_ORDER" && (
            <p className="mt-4 text-sm font-semibold text-warn">
              Para tu zona te faltan {formatCOP(delivery.missing)} para el pedido mínimo.
            </p>
          )}
          {quote && !quote.open && (
            <p className="mt-4 rounded-2xl bg-danger/10 p-4 text-sm font-semibold text-danger ring-1 ring-danger/30">
              Ahora estamos cerrados. Puedes dejar el pedido armado y confirmarlo cuando abramos.
            </p>
          )}

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl bg-ink/[0.03] p-4 text-sm ring-1 ring-ink/[0.07] has-[:checked]:ring-neon/40">
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-[var(--color-neon)]"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span className="leading-relaxed text-ink-muted">
              Soy mayor de edad y acepto el{" "}
              <Link href="/legal/privacidad" className="text-ink underline underline-offset-2">
                tratamiento de mis datos
              </Link>
              . {mode === "delivery" && "Quien reciba debe mostrar su cédula."}
            </span>
          </label>

          {mode !== "table" && (
            <div className="mt-4">
              <Turnstile siteKey={turnstileSiteKey} onToken={setCaptcha} resetKey={captchaReset} />
            </div>
          )}

          {submitError && (
            <p
              role="alert"
              className="mt-4 rounded-2xl bg-danger/10 p-4 text-sm font-semibold text-danger ring-1 ring-danger/30"
            >
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className={cn(pillButtonClass, "mt-6 flex w-full")}
          >
            {pending
              ? "Enviando a la nave…"
              : `Confirmar pedido${quote ? ` por ${formatCOP(total)}` : ""}`}
            <span aria-hidden="true" className={arrowBubbleClass}>
              <ArrowUpRight className="size-5" />
            </span>
          </button>

          <ul className="mt-6 grid gap-2.5 text-xs text-ink-muted">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 text-neon" strokeWidth={1.5} aria-hidden="true" />
              El precio final lo calcula la tienda: lo que ves es lo que pagas.
            </li>
            <li className="flex items-center gap-2.5">
              <Radar className="size-4 text-neon" strokeWidth={1.5} aria-hidden="true" />
              Sigue tu pedido en vivo apenas lo confirmes.
            </li>
          </ul>
        </div>
      </aside>
    </form>
  );
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={cn("tabular-nums", accent && "text-pink")}>{value}</dd>
    </div>
  );
}
