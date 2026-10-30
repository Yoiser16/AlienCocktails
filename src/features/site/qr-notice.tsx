"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};

/** Aviso cuando el QR escaneado ya no es válido (/?mesa=invalida). */
export function QrNotice() {
  const invalid = useSyncExternalStore(
    subscribeNoop,
    () => new URLSearchParams(window.location.search).get("mesa") === "invalida",
    () => false,
  );
  if (!invalid) return null;
  return (
    <p
      role="alert"
      className="bg-danger/15 px-4 py-3 text-center text-sm font-semibold text-danger"
    >
      Ese código QR ya no funciona. Pide al personal el QR de tu mesa, o pide a domicilio o para
      recoger desde aquí.
    </p>
  );
}
