"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";

export function AdminLoginForm({
  action,
  next,
}: {
  action: (prev: { error: string } | null, form: FormData) => Promise<{ error: string } | null>;
  next: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const input =
    "mt-1.5 w-full rounded-xl bg-void px-4 py-3 ring-1 ring-ink/15 focus:ring-2 focus:ring-neon focus:outline-none";
  return (
    <form
      action={formAction}
      className="w-full max-w-sm space-y-4 rounded-[var(--radius-card)] bg-surface/80 p-7 ring-1 ring-ink/10"
    >
      <h1 className="font-display text-2xl font-black uppercase">Panel Alien</h1>
      <input type="hidden" name="siguiente" value={next} />
      <div>
        <label htmlFor="email" className="text-sm font-bold">
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className={input}
        />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-bold">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={input}
        />
      </div>
      <p role="alert" className="min-h-5 text-sm font-semibold text-danger">
        {state?.error}
      </p>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
