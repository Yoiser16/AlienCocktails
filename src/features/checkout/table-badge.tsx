"use client";

import { QrCode } from "lucide-react";
import { useSyncExternalStore } from "react";
import { parseTableCookie, TABLE_COOKIE } from "./table-cookie";

const subscribeNoop = () => () => {};

function readCookie() {
  return (
    document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${TABLE_COOKIE}=`))
      ?.slice(TABLE_COOKIE.length + 1) ?? null
  );
}

/** Muestra la mesa asignada por el QR (si la hay). */
export function TableBadge() {
  const raw = useSyncExternalStore(subscribeNoop, readCookie, () => null);
  const table = parseTableCookie(raw ?? undefined);
  if (!table) return null;
  return (
    <span className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold text-neon neon-tube">
      <QrCode className="size-4" aria-hidden="true" />
      Mesa {table.number}
    </span>
  );
}
