"use client";

import { Check } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import type { OrderStatus } from "@/domains/ordering/order-status.logic";
import { isTerminal, trackingSteps } from "@/domains/ordering/order-status.logic";
import type { ProofResult, TrackingView } from "@/domains/ordering/tracking.service";
import type { PaymentInstructions } from "@/domains/payments/payment-provider";
import { whatsappLink } from "@/domains/store/store.logic";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Button } from "@/ui/button";
import { UfoIcon, WhatsAppIcon } from "@/ui/icons";
import { compressImage } from "./compress-image";
import { SaveLinkButton } from "./save-link-button";

const STEP_LABEL: Record<OrderStatus, string> = {
  received: "Recibido",
  preparing: "Preparando",
  ready: "Listo",
  on_the_way: "En camino",
  delivered: "Entregado",
  rejected: "Rechazado",
  cancelled: "Cancelado",
};

function headline(view: TrackingView): { title: string; body: string } {
  switch (view.status) {
    case "received":
      return {
        title: "Recibimos tu pedido",
        body: "La barra lo está revisando. En un momento empieza la preparación.",
      };
    case "preparing":
      return {
        title: "Preparando tu pedido",
        body: "Le estamos echando el granizado, las perlas y el amor alienígena.",
      };
    case "ready":
      return view.mode === "pickup"
        ? { title: "¡Listo para recoger!", body: "Pasa por la barra y di tu número de pedido." }
        : view.mode === "table"
          ? { title: "¡Listo!", body: `Ya va para la mesa ${view.tableNumber ?? ""}.` }
          : { title: "¡Listo!", body: "Ya casi sale para tu casa." };
    case "on_the_way":
      return {
        title: "Va en camino",
        body: "El domiciliario va para allá. Ten la cédula a la mano.",
      };
    case "delivered":
      return {
        title: "Entregado",
        body: "Gracias por ser parte de la Comunidad Alien. ¡Disfrútalo!",
      };
    case "rejected":
      return {
        title: "No pudimos aceptar tu pedido",
        body: view.reason ?? "Escríbenos por WhatsApp y lo resolvemos.",
      };
    case "cancelled":
      return {
        title: "Pedido cancelado",
        body: view.reason ?? "Escríbenos por WhatsApp si tienes dudas.",
      };
  }
}

const POLL_MS = 20_000;

export function OrderTracker({
  token,
  initial,
  whatsapp,
  payment,
  refresh,
  uploadProof,
}: {
  token: string;
  initial: TrackingView;
  whatsapp: string;
  payment: PaymentInstructions;
  refresh: (token: string) => Promise<TrackingView | null>;
  uploadProof: (token: string, form: FormData) => Promise<ProofResult>;
}) {
  const [view, setView] = useState(initial);
  const [proofMsg, setProofMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, startUpload] = useTransition();
  const done = isTerminal(view.status);

  // En vivo por Realtime; consulta periódica de respaldo por si el canal se cae.
  useEffect(() => {
    if (done) return;
    const channel = supabaseBrowser()
      .channel(`order:${token}`)
      .on("broadcast", { event: "status" }, ({ payload }) => {
        const next = payload as { status?: OrderStatus; reason?: string | null };
        if (next.status) {
          setView((v) => ({ ...v, status: next.status!, reason: next.reason ?? v.reason }));
        }
      })
      .subscribe();
    const id = setInterval(() => {
      refresh(token).then((fresh) => fresh && setView(fresh));
    }, POLL_MS);
    return () => {
      clearInterval(id);
      void supabaseBrowser().removeChannel(channel);
    };
  }, [token, done, refresh]);

  const steps = trackingSteps(view.mode);
  const current = steps.indexOf(view.status);
  const { title, body } = headline(view);
  const failed = view.status === "rejected" || view.status === "cancelled";

  const onProof = (form: FormData) => {
    setProofMsg(null);
    startUpload(async () => {
      const original = form.get("proof");
      if (original instanceof File && original.size > 0) {
        form.set("proof", await compressImage(original));
      }
      const r = await uploadProof(token, form);
      setProofMsg(
        r.ok
          ? { ok: true, text: "¡Comprobante recibido! La barra lo revisa." }
          : { ok: false, text: r.error },
      );
      if (r.ok) setView((v) => ({ ...v, paymentStatus: "pending_verification" }));
    });
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-start">
      <section
        aria-labelledby="estado-title"
        className="rounded-[var(--radius-card)] bg-surface/80 p-6 ring-1 ring-ink/10"
      >
        <p className="text-sm font-bold text-ink-muted">
          Pedido #{view.number}
          {view.mode === "table" && view.tableNumber ? `, mesa ${view.tableNumber}` : ""}
        </p>
        <div aria-live="polite">
          <h2
            id="estado-title"
            className={cn(
              "mt-2 font-display text-3xl font-black uppercase",
              failed ? "text-danger" : "neon-sign",
            )}
          >
            {title}
          </h2>
          <p className="mt-3 text-ink-muted">{body}</p>
        </div>

        {!failed && (
          <ol className="mt-8 grid gap-3" aria-label="Avance del pedido">
            {steps.map((s, i) => {
              // El último paso alcanzado (entregado) ya no está en curso: se marca como hecho.
              const state =
                i < current || (i === current && done) ? "done" : i === current ? "now" : "next";
              return (
                <li
                  key={s}
                  className="flex items-center gap-3"
                  aria-current={state === "now" ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full ring-1",
                      state === "done" && "bg-neon text-void ring-neon",
                      state === "now" && "bg-void text-neon neon-tube",
                      state === "next" && "text-ink-muted ring-ink/20",
                    )}
                  >
                    {state === "done" ? (
                      <Check className="size-5" aria-hidden="true" />
                    ) : state === "now" ? (
                      <UfoIcon className="w-5" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className={cn("font-bold", state === "next" && "text-ink-muted")}>
                    {STEP_LABEL[s]}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <a
              href={whatsappLink(
                whatsapp,
                `Hola Alien, tengo una pregunta sobre mi pedido #${view.number}`,
              )}
              target="_blank"
              rel="noopener"
            >
              <WhatsAppIcon /> Escribir por WhatsApp
            </a>
          </Button>
          <SaveLinkButton number={view.number} />
        </div>
      </section>

      <aside className="space-y-6">
        <section
          aria-labelledby="pago-title"
          className="rounded-[var(--radius-card)] bg-surface/80 p-6 ring-1 ring-ink/10"
        >
          <h2 id="pago-title" className="text-lg font-extrabold">
            {payment.title}
          </h2>
          <p className="mt-2 text-sm text-ink-muted">{payment.detail}</p>
          {payment.accounts && (
            <ul className="mt-3 space-y-1 text-sm">
              {payment.accounts.map((a) => (
                <li key={`${a.provider}-${a.number}`}>
                  <span className="font-bold">{a.provider}:</span> {a.number}, a nombre de{" "}
                  {a.holder}
                </li>
              ))}
            </ul>
          )}
          {view.paymentMethod === "transfer" && view.paymentStatus === "pending" && !failed && (
            <form action={onProof} className="mt-4 space-y-3">
              <label className="block text-sm font-bold" htmlFor="proof">
                Comprobante de la transferencia
              </label>
              <input
                id="proof"
                name="proof"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                required
                className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-neon file:px-4 file:py-2 file:font-bold file:text-void"
              />
              <Button type="submit" size="sm" disabled={uploading}>
                {uploading ? "Subiendo…" : "Subir comprobante"}
              </Button>
            </form>
          )}
          {view.paymentStatus === "pending_verification" && !proofMsg && (
            <p className="mt-3 text-sm font-semibold text-lime">
              Comprobante recibido. La barra lo está revisando.
            </p>
          )}
          {proofMsg && (
            <p
              role="status"
              className={cn(
                "mt-3 text-sm font-semibold",
                proofMsg.ok ? "text-lime" : "text-danger",
              )}
            >
              {proofMsg.text}
            </p>
          )}
        </section>

        <section
          aria-labelledby="detalle-title"
          className="rounded-[var(--radius-card)] bg-surface/80 p-6 ring-1 ring-ink/10"
        >
          <h2 id="detalle-title" className="text-lg font-extrabold">
            Tu pedido
          </h2>
          <ul className="mt-3 space-y-3 text-sm">
            {view.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>
                  <span className="font-bold">
                    {item.quantity}× {item.name}
                  </span>
                  <span className="block text-ink-muted">{item.detail}</span>
                </span>
                <span className="tabular-nums">{formatCOP(item.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-sm">
            {view.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Promociones</dt>
                <dd className="text-pink tabular-nums">-{formatCOP(view.discount)}</dd>
              </div>
            )}
            {view.deliveryFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Domicilio</dt>
                <dd className="tabular-nums">{formatCOP(view.deliveryFee)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold">
              <dt>Total</dt>
              <dd className="text-lime tabular-nums">{formatCOP(view.total)}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  );
}
