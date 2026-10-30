import Image from "next/image";
import Link from "next/link";
import { CartButton } from "@/features/cart/cart-button";
import { TableBadge } from "@/features/checkout/table-badge";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-void/95 shadow-[0_1px_0_rgb(0_230_0/0.35),0_6px_24px_-8px_rgb(0_230_0/0.35)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Alien Ice Cocktails, inicio">
          <Image src="/brand/logo.png" alt="" width={48} height={48} priority />
          <span className="font-display text-sm leading-none font-black tracking-tight uppercase">
            Alien
            <span className="block font-script text-base tracking-normal text-neon normal-case">
              Cocktails
            </span>
          </span>
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1">
          <TableBadge />
          <Link
            href="/menu"
            className="rounded-full px-4 py-2 text-sm font-bold text-ink-muted hover:text-ink"
          >
            Carta
          </Link>
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
