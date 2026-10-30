"use client";

import { Bike, QrCode, Store } from "lucide-react";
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
import { parseTableCookie, TABLE_COOKIE } from "./table-cookie";
import { Turnstile } from "./turnstile";

type Mode = "delivery" | "pickup" | "table";
type Payment = "cash" | "transfer";

interface CheckoutFormProps {
  zones: StoreZone[];
  transferAccounts: TransferAccount[];
  prepMinutes: number;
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

  const inputClass =
    "mt-1.5 w-full rounded-xl bg-surface px-4 py-3 text-ink ring-1 ring-ink/15 placeholder:text-ink-muted/60 focus:ring-2 focus:ring-neon focus:outline-none aria-invalid:ring-danger";

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-start"
    >
      <div className="space-y-8">
        <fieldset>
          <legend className="text-lg font-extrabold">¿Cómo lo quieres?</legend>
          {table && mode === "table" ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-surface/70 p-4 neon-tube">
              <span className="flex items-center gap-3">
                <QrCode className="size-6 text-neon" aria-hidden="true" />
                <span>
                  <span className="block font-extrabold">Mesa {table.number}</span>
                  <span className="text-sm text-ink-muted">Te lo llevamos a la mesa</span>
                </span>
              </span>
              <button
                type="button"
                className="text-sm font-bold text-ink-muted underline-offset-4 hover:underline"
                onClick={() => setChosenMode("delivery")}
              >
                No estoy en la mesa
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(
                [
                  ["delivery", "A domicilio", Bike],
                  ["pickup", "Para recoger", Store],
                ] as const
              ).map(([value, label, Icon]) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-3 rounded-2xl bg-surface/70 px-4 py-3 ring-1 ring-ink/15 has-[:checked]:neon-tube has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-neon"
                >
                  <input
                    type="radio"
                    name="mode"
                    className="sr-only"
                    checked={mode === value}
                    onChange={() => setChosenMode(value)}
                  />
                  <Icon className="size-5 text-neon" aria-hidden="true" />
                  <span className="font-bold">{label}</span>
                </label>
              ))}
            </div>
          )}
          {mode === "pickup" && (
            <p className="mt-3 text-sm text-ink-muted">
              Estará listo en unos {prepMinutes} minutos después de que la barra lo acepte.
            </p>
          )}
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-lg font-extrabold">Tus datos</legend>
          <div>
            <label htmlFor={`${ids}-name`} className="text-sm font-bold">
              Nombre
              {mode === "table" && <span className="font-normal text-ink-muted"> (opcional)</span>}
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
              <label htmlFor={`${ids}-phone`} className="text-sm font-bold">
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
        </fieldset>

        {mode === "delivery" && (
          <fieldset className="space-y-4">
            <legend className="text-lg font-extrabold">¿A dónde lo llevamos?</legend>
            <div>
              <label htmlFor={`${ids}-hood`} className="text-sm font-bold">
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
              <p className="mt-1 text-sm text-ink-muted">
                ¿No está tu barrio? Escríbenos por WhatsApp y miramos si llegamos.
              </p>
            </div>
            <div>
              <label htmlFor={`${ids}-address`} className="text-sm font-bold">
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
              <label htmlFor={`${ids}-ref`} className="text-sm font-bold">
                Referencia <span className="font-normal text-ink-muted">(opcional)</span>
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
          </fieldset>
        )}

        <fieldset className="space-y-3">
          <legend className="text-lg font-extrabold">¿Cómo pagas?</legend>
          {(
            [
              [
                "cash",
                mode === "delivery" ? "Efectivo al recibir" : "En la barra",
                mode === "delivery"
                  ? "El domiciliario lleva cambio."
                  : "Efectivo, tarjeta o como prefieras en el local.",
              ],
              [
                "transfer",
                "Nequi o Daviplata",
                "Transfieres y subes el comprobante después de pedir.",
              ],
            ] as const
          ).map(([value, label, hint]) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-2xl bg-surface/70 px-4 py-3 ring-1 ring-ink/15 has-[:checked]:neon-tube has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-neon"
            >
              <input
                type="radio"
                name="payment"
                className="mt-1 accent-[var(--color-neon)]"
                checked={payment === value}
                onChange={() => setPayment(value)}
              />
              <span>
                <span className="block font-bold">{label}</span>
                <span className="text-sm text-ink-muted">{hint}</span>
              </span>
            </label>
          ))}
          {payment === "transfer" && transferAccounts.length > 0 && (
            <ul className="space-y-1 rounded-2xl bg-void/60 p-4 text-sm">
              {transferAccounts.map((a) => (
                <li key={`${a.provider}-${a.number}`}>
                  <span className="font-bold">{a.provider}:</span> {a.number}, a nombre de{" "}
                  {a.holder}
                </li>
              ))}
            </ul>
          )}
          {mode === "delivery" && payment === "cash" && (
            <div>
              <label htmlFor={`${ids}-cash`} className="text-sm font-bold">
                ¿Con cuánto pagas? <span className="font-normal text-ink-muted">(opcional)</span>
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
        </fieldset>

        <div>
          <label htmlFor={`${ids}-notes`} className="text-lg font-extrabold">
            Notas para la barra{" "}
            <span className="text-sm font-normal text-ink-muted">(opcional)</span>
          </label>
          <textarea
            id={`${ids}-notes`}
            className={cn(inputClass, "min-h-24")}
            placeholder="Sin pitillo, poquito hielo, es para un cumpleaños…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={280}
          />
        </div>
      </div>

      <aside className="space-y-4 rounded-[var(--radius-card)] bg-surface/80 p-6 ring-1 ring-ink/10 md:sticky md:top-24">
        <h2 className="text-lg font-extrabold">Resumen</h2>
        <ul className="space-y-2 text-sm">
          {lines.map((l) => (
            <li key={l.key} className="flex justify-between gap-3">
              <span>
                {l.quantity}× {l.display.productName}{" "}
                <span className="text-ink-muted">({l.display.variantName})</span>
              </span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t border-ink/10 pt-4 text-sm" aria-live="polite">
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
                  value={delivery?.ok ? formatCOP(delivery.fee) : zoneId ? "—" : "Elige tu barrio"}
                />
              )}
              <div className="flex items-baseline justify-between pt-2 text-lg">
                <dt className="font-extrabold">Total</dt>
                <dd className="font-extrabold text-lime tabular-nums">
                  {formatCOP(quote.quote.total)}
                </dd>
              </div>
            </>
          ) : (
            <p className="text-ink-muted">{quoteError ?? "Calculando…"}</p>
          )}
        </dl>
        {delivery && !delivery.ok && delivery.reason === "BELOW_MIN_ORDER" && (
          <p className="text-sm font-semibold text-warn">
            Para tu zona te faltan {formatCOP(delivery.missing)} para el pedido mínimo.
          </p>
        )}
        {quote && !quote.open && (
          <p className="rounded-xl bg-danger/15 p-3 text-sm font-semibold text-danger">
            Ahora estamos cerrados. Puedes dejar el pedido armado y confirmarlo cuando abramos.
          </p>
        )}

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 accent-[var(--color-neon)]"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span className="text-ink-muted">
            Soy mayor de edad y acepto el{" "}
            <Link href="/legal/privacidad" className="text-ink underline">
              tratamiento de mis datos
            </Link>
            . {mode === "delivery" && "Quien reciba debe mostrar su cédula."}
          </span>
        </label>

        {mode !== "table" && (
          <Turnstile siteKey={turnstileSiteKey} onToken={setCaptcha} resetKey={captchaReset} />
        )}

        {submitError && (
          <p role="alert" className="rounded-xl bg-danger/15 p-3 text-sm font-semibold text-danger">
            {submitError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={!canSubmit}>
          {pending
            ? "Enviando a la nave…"
            : `Confirmar pedido${quote ? ` por ${formatCOP(total)}` : ""}`}
        </Button>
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
