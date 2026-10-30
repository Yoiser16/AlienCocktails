import type { ReactNode } from "react";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl px-4 pt-10">
      <h1 className="font-display text-3xl leading-tight font-black tracking-tight uppercase sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">Actualizado el {updated}</p>
      <div className="mt-8 space-y-5 leading-relaxed text-ink-muted [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
        {children}
      </div>
    </article>
  );
}
