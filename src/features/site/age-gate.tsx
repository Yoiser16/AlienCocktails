"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "@/ui/button";
import { UfoIcon } from "@/ui/icons";

const STORAGE_KEY = "alien-age-ok-v1";

function readConfirmed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Verificación de mayoría de edad. Se recuerda en el navegador; si no hay almacenamiento, se pregunta cada visita. */
export function AgeGate() {
  const hydrated = useHydrated();
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);

  if (!hydrated || answer === "yes" || (answer === null && readConfirmed())) return null;

  const confirm = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // se volverá a preguntar en la próxima visita
    }
    setAnswer("yes");
  };

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-void/90 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-[var(--radius-card)] border border-neon/30 bg-surface p-7 shadow-neon"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          aria-describedby="age-gate-desc"
        >
          <UfoIcon className="h-10 w-16 text-neon" />
          {answer === "no" ? (
            <>
              <Dialog.Title className="mt-5 font-display text-2xl leading-tight font-black uppercase">
                Todavía no puedes abordar
              </Dialog.Title>
              <p id="age-gate-desc" className="mt-3 text-ink-muted">
                Casi todo en nuestra carta lleva licor y solo lo vendemos a mayores de 18 años. Te
                esperamos cuando cumplas la edad.
              </p>
            </>
          ) : (
            <>
              <Dialog.Title className="mt-5 font-display text-2xl leading-tight font-black uppercase">
                ¿Eres mayor de 18 años?
              </Dialog.Title>
              <p id="age-gate-desc" className="mt-3 text-ink-muted">
                Nuestros granizados llevan licor. Para entrar a la nave confirma que eres mayor de
                edad.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button className="flex-1" onClick={confirm} autoFocus>
                  Sí, soy mayor de edad
                </Button>
                <Button variant="secondary" className="flex-1" onClick={() => setAnswer("no")}>
                  No
                </Button>
              </div>
            </>
          )}
          <p className="mt-6 text-xs text-ink-muted">
            Prohíbase el expendio de bebidas embriagantes a menores de edad. El exceso de alcohol es
            perjudicial para la salud.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
