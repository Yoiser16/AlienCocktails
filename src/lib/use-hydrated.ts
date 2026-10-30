"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};

/** true solo en el navegador ya hidratado: evita desajustes con estado persistido en el cliente. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}
