"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { qualityTier, readDeviceSignals, type QualityTier } from "./quality";
import { SceneBoundary } from "./scene-boundary";

// three + R3F (~150 KB gzip) solo se descargan si el equipo puede con el 3D.
const Stage = dynamic(() => import("./stage"), { ssr: false });

export interface Pointer {
  /** -1 (izquierda/arriba) a 1 (derecha/abajo). */
  x: number;
  y: number;
}

interface StageState {
  /** El canvas compartido está montado: los componentes pueden dibujar con <View>. */
  enabled: boolean;
  tier: QualityTier;
  /** false si la persona prefiere menos movimiento. */
  motion: boolean;
  pointer: RefObject<Pointer>;
}

const StageContext = createContext<StageState | null>(null);

export function useStage(): StageState | null {
  return useContext(StageContext);
}

/** Puntero normalizado desde el mouse o, en celulares, desde el giroscopio. */
function useSharedPointer() {
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      pointer.current.x = Math.max(-1, Math.min(1, e.gamma / 30));
      pointer.current.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onOrientation, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, []);
  return pointer;
}

/**
 * Un solo contexto WebGL para toda la página: el hero y los vasos de las tarjetas se dibujan con
 * <View> sobre este canvas. Se carga cuando el navegador está ocioso y solo en equipos aptos.
 */
export function StageProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<QualityTier>(0);
  const [motion, setMotion] = useState(true);
  // Next oculta la página al navegar (React Activity, display: none): un centinela fijo deja de
  // intersectar el viewport y el canvas deja de dibujar.
  const [active, setActive] = useState(true);
  const sentinel = useRef<HTMLDivElement>(null);
  const pointer = useSharedPointer();

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setActive(entry?.isIntersecting ?? false),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const decide = () => {
      const signals = readDeviceSignals();
      setTier(qualityTier(signals));
      setMotion(!signals.reducedMotion);
    };
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(decide, { timeout: 2500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(decide, 1200);
    return () => clearTimeout(id);
  }, []);

  const enabled = tier > 0;
  return (
    <StageContext.Provider value={{ enabled, tier, motion, pointer }}>
      <div ref={sentinel} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-50" />
      {children}
      {enabled && (
        <SceneBoundary>
          <Stage tier={tier === 2 ? 2 : 1} active={active} />
        </SceneBoundary>
      )}
    </StageContext.Provider>
  );
}
