"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/ui/button";
import { UfoIcon } from "@/ui/icons";

const STORAGE_KEY = "alien-age-ok-v1";

/**
 * Se ejecuta antes de pintar: si la persona ya confirmó su edad, marca <html> y el CSS
 * (`html[data-age-ok] .age-gate`) oculta la verificación. Así el aviso viaja en el HTML
 * inicial sin esperar al JavaScript, y no parpadea para quien ya confirmó.
 */
export const AGE_GATE_BOOT_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="1")document.documentElement.dataset.ageOk="1"}catch(e){}`;

/** Verificación de mayoría de edad con <dialog> nativo. Sin almacenamiento, se pregunta cada visita. */
export function AgeGate() {
  const ref = useRef<HTMLDialogElement>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || document.documentElement.dataset.ageOk) return;
    // Llega abierto desde el servidor. En vez de reabrirlo con showModal() (que lo repinta y
    // retrasa el LCP), se vuelve inerte el resto de la página y se lleva el foco al diálogo.
    const background = [...document.body.children].filter((el) => el !== dialog);
    background.forEach((el) => el.setAttribute("inert", ""));
    dialog.querySelector<HTMLButtonElement>("button")?.focus();
    return () => background.forEach((el) => el.removeAttribute("inert"));
  }, []);

  const confirm = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // se volverá a preguntar en la próxima visita
    }
    document.documentElement.dataset.ageOk = "1";
    [...document.body.children].forEach((el) => el.removeAttribute("inert"));
    ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      open
      aria-labelledby="age-gate-title"
      aria-describedby="age-gate-desc"
      className="age-gate fixed inset-0 z-50 m-0 flex h-dvh max-h-none w-full max-w-none items-center justify-center bg-void/92 p-4 text-ink not-open:hidden"
    >
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-neon/30 bg-surface p-7 shadow-neon">
        <UfoIcon className="h-10 w-16 text-neon" />
        <h2
          id="age-gate-title"
          className="mt-5 font-display text-2xl leading-tight font-black uppercase"
        >
          {denied ? "Todavía no puedes abordar" : "¿Eres mayor de 18 años?"}
        </h2>
        <p id="age-gate-desc" className="mt-3 text-ink-muted">
          {denied
            ? "Casi todo en nuestra carta lleva licor y solo lo vendemos a mayores de 18 años. Te esperamos cuando cumplas la edad."
            : "Nuestros granizados llevan licor. Para entrar a la nave confirma que eres mayor de edad."}
        </p>
        {!denied && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button className="flex-1" onClick={confirm} autoFocus>
              Sí, soy mayor de edad
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => setDenied(true)}>
              No
            </Button>
          </div>
        )}
        <p className="mt-6 text-xs text-ink-muted">
          Prohíbase el expendio de bebidas embriagantes a menores de edad. El exceso de alcohol es
          perjudicial para la salud.
        </p>
      </div>
    </dialog>
  );
}
