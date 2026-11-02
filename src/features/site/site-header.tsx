import Image from "next/image";
import Link from "next/link";
import { CartButton } from "@/features/cart/cart-button";
import { TableBadge } from "@/features/checkout/table-badge";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-void">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4 md:h-20">
        <Link
          href="/"
          className="group flex items-center gap-4"
          aria-label="Alien Ice Cocktails, inicio"
        >
          {/* El logo ya trae el nombre: va solo y grande, con el brillo del letrero. */}
          <Image
            src="/brand/logo-mark.png"
            alt=""
            width={320}
            height={316}
            priority
            className="h-14 w-auto drop-shadow-[0_0_14px_rgb(0_230_0/0.35)] transition-transform duration-300 group-hover:scale-105 md:h-16"
          />
          <span className="hidden border-l border-ink/15 pl-4 text-[0.65rem] leading-relaxed font-semibold tracking-[0.2em] text-ink-muted uppercase sm:block">
            Cócteles y granizados
            <span className="block text-ink">Niquía · Bello</span>
          </span>
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-2">
          <TableBadge />
          <Link
            href="/menu"
            className="rounded-full px-4 py-2 font-display text-xs font-bold tracking-[0.18em] text-ink-muted uppercase transition-colors hover:text-ink"
          >
            Carta
          </Link>
          <CartButton />
        </nav>
      </div>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgb(0_230_0/0.55)_30%,rgb(0_230_0/0.55)_70%,transparent)]"
      />
    </header>
  );
}
