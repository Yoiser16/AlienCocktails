import { Bike, QrCode, Store } from "lucide-react";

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
      <h2
        id="modos-title"
        className="font-display text-3xl leading-none font-black tracking-tight uppercase sm:text-5xl"
      >
        ¿Cómo lo quieres?
      </h2>
      <ul className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-ink/10 sm:grid-cols-3">
        {MODES.map(({ icon: Icon, title, body }) => (
          <li key={title} className="bg-void p-6">
            <Icon className="size-7 text-alien" aria-hidden="true" />
            <h3 className="mt-4 text-xl font-extrabold">{title}</h3>
            <p className="mt-2 text-ink-muted">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
