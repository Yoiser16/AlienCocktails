"use client";

import { useEffect, useState, type RefObject } from "react";
import { qualityTier, readDeviceSignals, type QualityTier } from "./quality";

interface SceneGate {
  /** Nivel de calidad del equipo; null mientras no se ha medido. */
  tier: QualityTier | null;
  /** true cuando ya se puede cargar el 3D (equipo apto, navegador libre, en pantalla). */
  load: boolean;
  /** Si el contenedor está en pantalla ahora (para pausar el render fuera de vista). */
  visible: boolean;
  /** false si la persona prefiere menos movimiento: la escena se muestra quieta. */
  motion: boolean;
}

/**
 * Decide si y cuándo cargar una escena 3D. Nunca bloquea la primera pintura: espera a que el
 * navegador esté ocioso y a que el contenedor sea visible.
 */
export function useSceneGate(ref: RefObject<HTMLElement | null>): SceneGate {
  const [tier, setTier] = useState<QualityTier | null>(null);
  const [idle, setIdle] = useState(false);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [motion, setMotion] = useState(true);

  useEffect(() => {
    const done = () => {
      const signals = readDeviceSignals();
      setTier(qualityTier(signals));
      setMotion(!signals.reducedMotion);
      setIdle(true);
    };
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(done, { timeout: 2500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(done, 1200);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isVisible = entry?.isIntersecting ?? false;
        setVisible(isVisible);
        if (isVisible) setSeen(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  return { tier, load: idle && seen && tier !== null && tier > 0, visible, motion };
}
