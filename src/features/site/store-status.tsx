"use client";

import { useEffect, useState } from "react";
import type { BusinessHours, Closure } from "@/domains/schedule/schedule.logic";
import { isOpen, nextOpening } from "@/domains/schedule/schedule.logic";
import { cn } from "@/lib/cn";
import { formatMinutes, parseHHMM, toLocalClock } from "@/lib/time";

const DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

interface Status {
  open: boolean;
  label: string;
}

function computeStatus(hours: readonly BusinessHours[], closures: readonly Closure[]): Status {
  const clock = toLocalClock(new Date());
  if (isOpen(hours, closures, clock)) return { open: true, label: "Abierto ahora" };
  const next = nextOpening(hours, closures, clock);
  if (!next) return { open: false, label: "Cerrado por ahora" };
  const at = formatMinutes(parseHHMM(next.opens));
  const when =
    next.inDays === 0 ? "hoy" : next.inDays === 1 ? "mañana" : `el ${DAY_NAMES[next.weekday]}`;
  return { open: false, label: `Cerrado. Abrimos ${when} a las ${at}` };
}

/** Estado de apertura en vivo (hora de Bogotá). Se recalcula cada minuto. */
export function useStoreStatus(hours: readonly BusinessHours[], closures: readonly Closure[]) {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    const update = () => setStatus(computeStatus(hours, closures));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [hours, closures]);
  return status;
}

export function StoreStatusBadge({
  hours,
  closures,
  className,
}: {
  hours: readonly BusinessHours[];
  closures: readonly Closure[];
  className?: string;
}) {
  const status = useStoreStatus(hours, closures);
  return (
    <p
      className={cn("inline-flex items-center gap-2 text-sm font-bold", className)}
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2.5 rounded-full",
          status === null ? "bg-ink/30" : status.open ? "bg-neon shadow-neon" : "bg-danger",
        )}
      />
      {status?.label ?? "Revisando el horario…"}
    </p>
  );
}
