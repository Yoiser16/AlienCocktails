import { Check, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { EASE } from "@/ui/form-styles";

/**
 * Paso del checkout con doble bisel: bandeja exterior con filo de luz y placa interior. Cada paso
 * lleva su número para que se sienta como un recorrido corto, no como un formulario largo.
 */
export function StepCard({
  step,
  title,
  hint,
  children,
  as: Tag = "fieldset",
}: {
  step: number;
  title: string;
  hint?: ReactNode;
  children: ReactNode;
  as?: "fieldset" | "section";
}) {
  const Heading = Tag === "fieldset" ? "legend" : "h2";
  return (
    <div className="rise-in rounded-[2rem] bg-ink/[0.03] p-1.5 ring-1 ring-ink/[0.07]">
      <Tag className="min-w-0 rounded-[calc(2rem-0.375rem)] bg-[#050d0a] p-6 shadow-[inset_0_1px_1px_rgb(255_255_255/0.06)] md:p-8">
        <Heading className="float-left flex w-full items-center justify-between gap-4">
          <span className="flex items-baseline gap-3">
            <span
              aria-hidden="true"
              className="font-display text-xs font-bold text-neon tabular-nums"
            >
              {String(step).padStart(2, "0")}
            </span>
            <span className="font-display text-sm font-bold tracking-[0.18em] uppercase">
              {title}
            </span>
          </span>
          {hint && <span className="text-xs text-ink-muted">{hint}</span>}
        </Heading>
        <div className="clear-both pt-6">{children}</div>
      </Tag>
    </div>
  );
}

/** Tarjeta de elección (entrega o pago) con ícono, detalle y marca de seleccionado. */
export function ChoiceTile({
  name,
  checked,
  onChange,
  icon: Icon,
  title,
  detail,
  meta,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon: LucideIcon;
  title: string;
  detail: string;
  meta?: string;
}) {
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer flex-col gap-4 overflow-hidden rounded-[1.5rem] bg-ink/[0.02] p-5 ring-1 ring-ink/10 transition-[box-shadow,background-color] duration-500 hover:ring-ink/25 has-[:checked]:bg-neon/[0.06] has-[:checked]:neon-tube has-[:checked]:ring-transparent has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neon",
        EASE,
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      <span className="flex items-start justify-between gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-ink/[0.04] ring-1 ring-ink/10 transition-colors group-has-[:checked]:bg-neon/10 group-has-[:checked]:ring-neon/40">
          <Icon className="size-5 text-neon" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <span
          aria-hidden="true"
          className="flex size-6 items-center justify-center rounded-full ring-1 ring-ink/20 transition-colors group-has-[:checked]:bg-neon group-has-[:checked]:ring-neon"
        >
          <Check className="size-3.5 text-void opacity-0 group-has-[:checked]:opacity-100" />
        </span>
      </span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-ink-muted">{detail}</span>
        {meta && (
          <span className="mt-3 block text-[0.7rem] font-semibold tracking-[0.16em] text-ink-muted/80 uppercase">
            {meta}
          </span>
        )}
      </span>
    </label>
  );
}
