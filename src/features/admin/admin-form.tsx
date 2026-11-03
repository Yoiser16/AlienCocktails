"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, type ReactNode } from "react";
import type { FormResult } from "@/domains/admin/admin-menu.service";
import { cn } from "@/lib/cn";
import { Button } from "@/ui/button";
import { EASE } from "@/ui/form-styles";

type Action = (prev: FormResult | null, form: FormData) => Promise<FormResult>;

/** Formulario del panel: envía a una acción del servidor y muestra el resultado. */
export function AdminForm({
  action,
  children,
  submit = "Guardar",
  className,
  resetOnSuccess = false,
}: {
  action: Action;
  children: ReactNode;
  submit?: string;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  return (
    <form
      action={formAction}
      className={cn("space-y-3", className)}
      key={resetOnSuccess && state?.ok ? JSON.stringify(state) : undefined}
    >
      {children}
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Guardando…" : submit}
        </Button>
        <p
          role="status"
          className={cn("text-sm font-semibold", state?.ok ? "text-neon" : "text-danger")}
        >
          {state ? (state.ok ? (state.message ?? "Listo") : state.error) : ""}
        </p>
      </div>
    </form>
  );
}

/** Botón que ejecuta una acción directa (activar, borrar…) y refresca la página. */
export function ActionButton({
  run,
  children,
  confirm,
  variant = "secondary",
}: {
  run: () => Promise<FormResult>;
  children: ReactNode;
  confirm?: string;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const router = useRouter();
  const [state, act, pending] = useActionState(async () => {
    const r = await run();
    if (r.ok) router.refresh();
    return r;
  }, null);
  return (
    <form
      action={act}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="inline-flex items-center gap-2"
    >
      <Button type="submit" size="sm" variant={variant} disabled={pending}>
        {children}
      </Button>
      {state && !state.ok && (
        <span className="text-xs font-semibold text-danger">{state.error}</span>
      )}
    </form>
  );
}

export const inputClass = cn(
  "mt-2 w-full rounded-xl bg-ink/[0.03] px-3.5 py-2.5 text-ink ring-1 ring-ink/10 transition-[box-shadow,background-color] duration-300 hover:ring-ink/20 focus:bg-neon/[0.03] focus:ring-2 focus:ring-neon/70 focus:shadow-[0_0_0_5px_rgb(0_230_0/0.08)] focus:outline-none",
  EASE,
);

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-[0.7rem] font-semibold tracking-[0.18em] text-ink-muted uppercase">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export function Check({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm font-bold">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-5 accent-[var(--color-neon)]"
      />
      {label}
    </label>
  );
}
