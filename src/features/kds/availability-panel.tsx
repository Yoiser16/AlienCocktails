"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionResult, AvailabilityGroup } from "@/domains/ordering/kitchen.service";
import { cn } from "@/lib/cn";

/** Marcar agotados a un toque. La carta pública cambia al instante. */
export function AvailabilityPanel({
  load,
  save,
  onClose,
}: {
  load: () => Promise<AvailabilityGroup[]>;
  save: (input: { kind: string; id: string; available: boolean }) => Promise<ActionResult>;
  onClose: () => void;
}) {
  const [groups, setGroups] = useState<AvailabilityGroup[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
    load().then(setGroups, () => setError("No se pudo cargar la lista."));
  }, [load]);

  const toggle = async (kind: string, id: string, available: boolean) => {
    // Cambio optimista: se ve de inmediato; si el servidor falla se recarga el estado real.
    const flip = (gs: AvailabilityGroup[]) =>
      gs.map((g) => ({
        ...g,
        product: g.product.id === id ? { ...g.product, available } : g.product,
        children: g.children.map((c) => (c.id === id ? { ...c, available } : c)),
      }));
    setGroups((gs) => gs && flip(gs));
    const r = await save({ kind, id, available });
    if (!r.ok) {
      setError(r.error);
      load().then(setGroups);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!groups || !q) return groups;
    return groups.filter(
      (g) =>
        g.product.name.toLowerCase().includes(q) ||
        g.children.some((c) => c.name.toLowerCase().includes(q)),
    );
  }, [groups, query]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="agotados-title"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-lg bg-void p-0 text-ink backdrop:bg-void/80"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-ink/10 p-4">
          <h2 id="agotados-title" className="font-display text-xl font-black uppercase">
            Agotados
          </h2>
          <button
            type="button"
            className="ml-auto rounded-full p-2 hover:bg-ink/10"
            onClick={() => dialog.current?.close()}
            aria-label="Cerrar"
          >
            <X className="size-6" />
          </button>
        </div>
        <div className="p-4">
          <input
            type="search"
            placeholder="Buscar producto, sabor o topping"
            aria-label="Buscar"
            className="w-full rounded-xl bg-surface px-4 py-3 ring-1 ring-ink/15"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {error && <p className="mt-2 text-sm font-semibold text-danger">{error}</p>}
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-8">
          {!filtered && <p className="text-ink-muted">Cargando…</p>}
          {filtered?.map((g) => (
            <section key={g.product.id} className="border-b border-ink/10 py-3">
              <p className="text-xs font-bold text-ink-muted">{g.category}</p>
              <Toggle item={g.product} onChange={toggle} strong />
              {g.children.length > 0 && (
                <ul className="mt-1 space-y-1 pl-3">
                  {g.children.map((c) => (
                    <li key={c.id}>
                      <Toggle item={c} onChange={toggle} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}

function Toggle({
  item,
  onChange,
  strong = false,
}: {
  item: AvailabilityGroup["product"];
  onChange: (kind: string, id: string, available: boolean) => void;
  strong?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5">
      <span
        className={cn(
          strong ? "font-extrabold" : "text-sm",
          !item.available && "text-ink-muted line-through",
        )}
      >
        {item.name}
      </span>
      <span className="flex items-center gap-2 text-xs font-bold">
        <span className={item.available ? "text-neon" : "text-danger"}>
          {item.available ? "Hay" : "Agotado"}
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={item.available}
          onChange={(e) => onChange(item.kind, item.id, e.target.checked)}
          className="size-6 accent-[var(--color-neon)]"
        />
      </span>
    </label>
  );
}
