import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Título de sección: letras de letrero con un tubo de neón debajo. */
export function SectionTitle({
  id,
  children,
  note,
  className,
}: {
  id: string;
  children: ReactNode;
  note?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <h2
        id={id}
        className="font-display text-3xl leading-none font-black tracking-tight uppercase sm:text-5xl"
      >
        {children}
      </h2>
      <span
        aria-hidden="true"
        className={cn("mt-4 block h-1 w-16 rounded-full bg-neon neon-tube")}
      />
      {note && <p className="mt-4 max-w-lg text-ink-muted">{note}</p>}
    </div>
  );
}
