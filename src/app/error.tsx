"use client";

import { Button } from "@/ui/button";
import { UfoIcon } from "@/ui/icons";

export default function ErrorPage({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Tras publicar una versión nueva, una pestaña abierta puede pedir archivos que ya no existen:
  // recargar la página completa trae la versión vigente (reset() no lo haría).
  const retry = () => window.location.reload();
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center gap-5 px-4 py-24">
      <UfoIcon className="h-12 w-20 text-danger" />
      <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase">
        Perdimos la señal
      </h1>
      <p className="text-ink-muted">
        No pudimos cargar esta página. Revisa tu conexión e intenta de nuevo; si sigue fallando,
        escríbenos por WhatsApp y te tomamos el pedido.
      </p>
      <Button onClick={retry}>Intentar de nuevo</Button>
      {error.digest && <p className="text-xs text-ink-muted">Código: {error.digest}</p>}
    </main>
  );
}
