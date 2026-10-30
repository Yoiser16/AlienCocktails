import { Bike, QrCode, Store } from "lucide-react";
import { SectionTitle } from "@/ui/section-title";

const MODES = [
  {
    icon: Bike,
    title: "A domicilio",
    body: "Te lo llevamos en Niquía y alrededores. El costo del envío depende de tu barrio.",
  },
  {
    icon: Store,
    title: "Para recoger",
    body: "Pídelo antes de salir y recógelo listo en la barra, sin hacer fila.",
  },
  {
    icon: QrCode,
    title: "Desde tu mesa",
    body: "Escanea el QR de tu mesa y pide de una. Te lo llevamos y pagas en la barra.",
  },
] as const;

export function OrderModes() {
  return (
    <section aria-labelledby="modos-title" className="mx-auto max-w-6xl px-4 py-16">
      <SectionTitle id="modos-title">¿Cómo lo quieres?</SectionTitle>
      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {MODES.map(({ icon: Icon, title, body }) => (
          <li
            key={title}
            className="rounded-[var(--radius-card)] bg-surface/60 p-6 ring-1 ring-ink/10"
          >
            <Icon
              className="size-9 text-neon drop-shadow-[0_0_10px_rgb(0_230_0/0.8)]"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <h3 className="mt-4 text-xl font-extrabold">{title}</h3>
            <p className="mt-2 text-ink-muted">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
