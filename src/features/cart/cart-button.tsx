"use client";

import { ArrowUpRight, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { useHydrated } from "@/lib/use-hydrated";
import { CartLineItem, ClearCartButton } from "./cart-lines";
import { selectItemCount, useCart } from "./cart.store";

const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";
const EYEBROW = "text-[0.65rem] font-semibold tracking-[0.2em] text-ink-muted uppercase";

/** Botón del carrito en el header: abre el pedido en un panel lateral sin salir de la página. */
export function CartButton() {
  const hydrated = useHydrated();
  const count = useCart(selectItemCount);
  const lines = useCart((s) => s.lines);
  const [open, setOpen] = useState(false);
  const visible = hydrated ? count : 0;
  const close = () => setOpen(false);
  const estimate = lines.reduce((sum, l) => sum + l.display.unitPrice * l.quantity, 0);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="relative flex size-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-neon/60 hover:bg-neon/5"
        aria-label={visible > 0 ? `Tu pedido, ${visible} productos` : "Tu pedido, vacío"}
      >
        <ShoppingBag className="size-5" aria-hidden="true" />
        {visible > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-neon px-1 text-xs font-extrabold text-void tabular-nums">
            {visible}
          </span>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-overlay fixed inset-0 z-50 bg-void/70" />
        <Dialog.Content
          className="drawer-panel fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-ink/10 bg-[#030b0e] shadow-[-24px_0_60px_-20px_rgb(0_230_0/0.18)] focus:outline-none"
          aria-describedby={undefined}
        >
          <header className="flex items-center justify-between gap-4 border-b border-ink/10 px-6 py-5">
            <div>
              <p className={EYEBROW}>
                {visible === 0
                  ? "Nada a bordo"
                  : `${visible} producto${visible > 1 ? "s" : ""} a bordo`}
              </p>
              <Dialog.Title className="mt-1 font-display text-xl font-black tracking-tight uppercase">
                Tu pedido
              </Dialog.Title>
            </div>
            <Dialog.Close
              className="flex size-10 items-center justify-center rounded-full border border-ink/15 text-ink-muted transition-colors hover:border-ink/35 hover:text-ink"
              aria-label="Cerrar"
            >
              <X className="size-5" aria-hidden="true" />
            </Dialog.Close>
          </header>

          {lines.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <span
                aria-hidden="true"
                className="flex size-16 items-center justify-center rounded-full bg-neon/[0.06] ring-1 ring-neon/25"
              >
                <ShoppingBag className="size-6 text-neon" strokeWidth={1.5} />
              </span>
              <p className="mt-6 font-display text-2xl leading-tight font-black uppercase">
                Tu nave está
                <span className="neon-sign-pink block font-script text-4xl tracking-normal normal-case">
                  vacía
                </span>
              </p>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-muted">
                Cócteles, granizados, shots, chelas, botellas y algo pa’ picar.
              </p>
              <DrawerCta href="/menu" onClick={close} className="mt-8">
                Ver la carta
              </DrawerCta>
            </div>
          ) : (
            <>
              <ul className="flex-1 overflow-y-auto overscroll-contain px-6">
                {lines.map((l) => (
                  <CartLineItem key={l.key} line={l} compact onNavigate={close} />
                ))}
              </ul>
              <footer className="border-t border-ink/10 px-6 pt-5 pb-6">
                <div className="flex items-end justify-between gap-4">
                  <span className={EYEBROW}>Total estimado</span>
                  <span className="font-display text-2xl leading-none font-black tabular-nums">
                    {formatCOP(estimate)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-ink-muted">
                  Envío y promociones se calculan al pagar.
                </p>
                <DrawerCta href="/checkout" onClick={close} className="mt-5 w-full justify-between">
                  Continuar al pago
                </DrawerCta>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href="/carrito"
                    onClick={close}
                    className="text-sm font-bold text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
                  >
                    Ver pedido completo
                  </Link>
                  <ClearCartButton />
                </div>
              </footer>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Botón principal del panel con la flecha en su propio círculo. */
function DrawerCta({
  href,
  onClick,
  className,
  children,
}: {
  href: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "group inline-flex items-center gap-4 rounded-full bg-neon py-2 pr-2 pl-6 font-extrabold text-void shadow-neon transition-[transform,background-color] duration-500 hover:bg-alien focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-neon active:scale-[0.98]",
        EASE,
        className,
      )}
    >
      {children}
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-full bg-void/15 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-px group-hover:scale-105",
          EASE,
        )}
      >
        <ArrowUpRight className="size-5" aria-hidden="true" />
      </span>
    </Link>
  );
}
