"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useHydrated } from "@/lib/use-hydrated";
import { selectItemCount, useCart } from "./cart.store";

export function CartButton() {
  const hydrated = useHydrated();
  const count = useCart(selectItemCount);
  const visible = hydrated ? count : 0;
  return (
    <Link
      href="/carrito"
      className="relative flex size-11 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-neon/60 hover:bg-neon/5"
      aria-label={visible > 0 ? `Tu pedido, ${visible} productos` : "Tu pedido, vacío"}
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      {visible > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-neon px-1 text-xs font-extrabold text-void tabular-nums">
          {visible}
        </span>
      )}
    </Link>
  );
}
