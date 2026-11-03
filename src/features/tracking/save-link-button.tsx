"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/ui/button";

/**
 * Guarda el enlace del seguimiento: en celulares abre "Compartir" (WhatsApp, notas, a uno mismo);
 * donde no hay, lo copia al portapapeles. Sin cuenta, este enlace es la única forma de volver.
 */
export function SaveLinkButton({ number }: { number: number }) {
  const [copied, setCopied] = useState(false);

  const save = async () => {
    const url = window.location.href;
    const title = `Mi pedido #${number} en Alien Ice Cocktails`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: `${title}: `, url });
        return;
      } catch (e) {
        // Cerrar la hoja de compartir no es un error; cualquier otro fallo cae a copiar.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copia el enlace de tu pedido:", url);
    }
  };

  return (
    <Button type="button" variant="secondary" onClick={save}>
      {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
      <span aria-live="polite">{copied ? "¡Enlace copiado!" : "Guardar mi enlace"}</span>
    </Button>
  );
}
