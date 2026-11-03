"use client";

import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { cn } from "@/lib/cn";
import { arrowBubbleClass, inputClass, labelClass, pillButtonClass } from "@/ui/form-styles";

export function AdminLoginForm({
  action,
  next,
}: {
  action: (prev: { error: string } | null, form: FormData) => Promise<{ error: string } | null>;
  next: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [reveal, setReveal] = useState(false);

  return (
    // Doble bisel: bandeja exterior con filo de luz y placa interior.
    <div className="rise-in w-full max-w-md rounded-[2rem] bg-ink/[0.03] p-1.5 ring-1 ring-ink/[0.08]">
      <form
        action={formAction}
        className="rounded-[calc(2rem-0.375rem)] bg-[linear-gradient(to_bottom,#071510,#040b09)] p-7 shadow-[inset_0_1px_1px_rgb(255_255_255/0.07)] sm:p-10"
      >
        <p className="inline-flex rounded-full px-3 py-1 text-[0.65rem] font-semibold tracking-[0.2em] text-neon uppercase ring-1 ring-neon/30">
          Acceso privado
        </p>
        <h1 className="mt-5 font-display text-4xl leading-[0.9] font-black tracking-tight uppercase">
          Panel
          <span className="neon-sign-pink mt-1 block font-script text-5xl tracking-normal normal-case">
            Alien
          </span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          Entra con el correo y la contraseña de administrador.
        </p>

        <input type="hidden" name="siguiente" value={next} />
        <div className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className={labelClass}>
              Correo
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="tu@correo.com"
              required
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={reveal ? "text" : "password"}
                autoComplete="current-password"
                required
                className={cn(inputClass, "pr-14")}
              />
              <button
                type="button"
                onClick={() => setReveal((r) => !r)}
                aria-pressed={reveal}
                aria-label="Mostrar lo escrito"
                className="absolute top-1/2 right-2 mt-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
              >
                {reveal ? (
                  <EyeOff className="size-4" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Eye className="size-4" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        <p role="alert" className="mt-4 min-h-5 text-sm font-semibold text-danger">
          {state?.error}
        </p>
        <button
          type="submit"
          disabled={pending}
          className={cn(pillButtonClass, "mt-4 flex w-full")}
        >
          {pending ? "Entrando…" : "Entrar"}
          <span aria-hidden="true" className={arrowBubbleClass}>
            <ArrowUpRight className="size-5" />
          </span>
        </button>
      </form>
    </div>
  );
}
