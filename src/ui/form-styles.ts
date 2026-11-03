import { cn } from "@/lib/cn";

/** Curva con masa para transiciones: arranca rápido y se asienta suave. */
export const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";

export const inputClass = cn(
  "mt-2 w-full rounded-2xl bg-ink/[0.03] px-4 py-3.5 text-ink ring-1 ring-ink/10 transition-[box-shadow,background-color] duration-300 placeholder:text-ink-muted/50 hover:ring-ink/20 focus:bg-neon/[0.03] focus:ring-2 focus:shadow-[0_0_0_6px_rgb(0_230_0/0.08)] focus:ring-neon/70 focus:outline-none aria-invalid:ring-danger",
  EASE,
);

export const labelClass = "text-[0.7rem] font-semibold tracking-[0.18em] text-ink-muted uppercase";

/** Botón principal en píldora con la flecha en su propio círculo (ver `ArrowBubble`). */
export const pillButtonClass = cn(
  "group inline-flex items-center justify-between gap-4 rounded-full bg-neon py-2 pr-2 pl-7 text-left font-extrabold text-void shadow-neon transition-[transform,background-color,opacity] duration-500 hover:bg-alien active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-neon",
  EASE,
);

export const arrowBubbleClass = cn(
  "flex size-11 shrink-0 items-center justify-center rounded-full bg-void/15 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-px group-hover:scale-105",
  EASE,
);
