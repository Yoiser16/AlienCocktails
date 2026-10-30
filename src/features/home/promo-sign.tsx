/** Promo como letrero de neón rosado (la del 2x1 de los miércoles). */
export function PromoSign({ name, description }: { name: string; description: string | null }) {
  // "2x1 de los miércoles" → el número va gigante en neón y el resto como texto.
  const match = /^(\d+x\d+)\s*(.*)$/i.exec(name);
  const big = match?.[1] ?? null;
  const rest = match?.[2] ?? name;
  return (
    <section aria-label="Promoción" className="mx-auto max-w-6xl px-4">
      <div
        className="flex flex-col items-center gap-2 rounded-[2rem] bg-void/60 px-6 py-8 text-center neon-tube sm:flex-row sm:gap-8 sm:text-left"
        style={{ ["--tube" as string]: "var(--color-pink)" }}
      >
        {big && (
          <p
            aria-hidden="true"
            className="neon-sign-pink font-display text-7xl leading-none font-black uppercase sm:text-8xl"
          >
            {big}
          </p>
        )}
        <div>
          <p className="font-display text-xl font-black uppercase sm:text-2xl">
            {big ? <span className="sr-only">{big} </span> : null}
            {rest}
          </p>
          {description && <p className="mt-2 text-ink-muted">{description}</p>}
        </div>
      </div>
    </section>
  );
}
