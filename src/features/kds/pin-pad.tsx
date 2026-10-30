"use client";

import { Delete } from "lucide-react";
import { useState, useTransition } from "react";
import type { PinResult, StaffMember } from "@/domains/staff/staff.service";
import { cn } from "@/lib/cn";

/** Selección de persona + teclado de PIN, pensado para tocar rápido en una tablet. */
export function PinPad({
  staff,
  onLogin,
}: {
  staff: StaffMember[];
  onLogin: (staffId: string, pin: string) => Promise<PinResult>;
}) {
  const [who, setWho] = useState<StaffMember | null>(
    staff.length === 1 ? (staff[0] ?? null) : null,
  );
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const press = (digit: string) => {
    if (!who || pending || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(null);
    if (next.length === 4) {
      start(async () => {
        const r = await onLogin(who.id, next);
        // Si entra, la acción redirige; aquí solo llega el error.
        if (!r.ok) {
          setError(r.error);
          setPin("");
        }
      });
    }
  };

  if (staff.length === 0) {
    return (
      <p className="max-w-sm text-center text-ink-muted">
        Todavía no hay personal con PIN. Un administrador lo crea en el panel, en Personal.
      </p>
    );
  }

  if (!who) {
    return (
      <div className="w-full max-w-xl">
        <h1 className="text-center font-display text-3xl font-black uppercase">
          ¿Quién está en la barra?
        </h1>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {staff.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setWho(s)}
                className="h-24 w-full rounded-2xl bg-surface text-lg font-extrabold ring-1 ring-ink/15 hover:neon-tube"
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xs text-center">
      <p className="text-ink-muted">Hola,</p>
      <h1 className="font-display text-3xl font-black uppercase">{who.name}</h1>
      <div
        className="mt-6 flex justify-center gap-3"
        aria-label={`PIN, ${pin.length} de 4 números`}
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("size-4 rounded-full ring-2 ring-neon", i < pin.length && "bg-neon")}
          />
        ))}
      </div>
      <p role="alert" className="mt-4 min-h-6 text-sm font-semibold text-danger">
        {error}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <PadKey key={d} onClick={() => press(d)} disabled={pending}>
            {d}
          </PadKey>
        ))}
        <PadKey
          onClick={() => staff.length > 1 && setWho(null)}
          disabled={pending || staff.length === 1}
        >
          <span className="text-sm">Cambiar</span>
        </PadKey>
        <PadKey onClick={() => press("0")} disabled={pending}>
          0
        </PadKey>
        <PadKey onClick={() => setPin((p) => p.slice(0, -1))} disabled={pending} label="Borrar">
          <Delete className="mx-auto size-6" aria-hidden="true" />
        </PadKey>
      </div>
    </div>
  );
}

function PadKey({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="h-18 rounded-2xl bg-surface text-2xl font-extrabold ring-1 ring-ink/15 active:bg-neon active:text-void disabled:opacity-40"
    >
      {children}
    </button>
  );
}
