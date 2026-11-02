import { cn } from "@/lib/cn";

const STEPS = ["Tu pedido", "Datos y pago", "Seguimiento"];

/** Migas del flujo de compra: 01 Tu pedido — 02 Datos y pago — 03 Seguimiento. */
export function OrderSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-label="Pasos del pedido">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const active = n === current;
        return (
          <li
            key={label}
            className="flex items-center gap-3"
            aria-current={active ? "step" : undefined}
          >
            <span
              className={cn(
                "flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.2em] uppercase",
                active ? "text-ink" : "text-ink-muted/70",
              )}
            >
              <span className={cn("font-display tabular-nums", active && "text-neon")}>
                {String(n).padStart(2, "0")}
              </span>
              <span className={cn(!active && "sr-only sm:not-sr-only")}>{label}</span>
            </span>
            {n < STEPS.length && <span aria-hidden="true" className="h-px w-6 bg-ink/15" />}
          </li>
        );
      })}
    </ol>
  );
}
