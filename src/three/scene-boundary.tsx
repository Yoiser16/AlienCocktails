"use client";

import { Component, type ReactNode } from "react";

/**
 * Si el 3D falla (WebGL no disponible, GPU con drivers raros, contexto perdido), la página no se
 * cae: se queda la foto del vaso que ya está debajo.
 */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("3D desactivado por un error:", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
