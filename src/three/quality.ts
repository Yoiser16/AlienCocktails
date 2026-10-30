/**
 * Nivel de calidad del 3D:
 * 0 = sin WebGL (se queda la versión SVG + CSS),
 * 1 = 3D ligero (celulares: dpr 1, menos partículas),
 * 2 = 3D completo (escritorio con GPU decente).
 * El PerformanceMonitor de la escena puede bajar de 2 a 1 en vivo si caen los fps.
 * `prefers-reduced-motion` no apaga el 3D: lo deja quieto (ver useSceneGate().motion). Windows
 * activa esa preferencia al desactivar los "efectos de animación", algo muy común en PCs lentos.
 */
export type QualityTier = 0 | 1 | 2;

export interface DeviceSignals {
  reducedMotion: boolean;
  saveData: boolean;
  webgl: boolean;
  /** GB aproximados (navigator.deviceMemory); null si el navegador no lo expone. */
  memoryGb: number | null;
  cores: number | null;
  coarsePointer: boolean;
}

export function qualityTier(s: DeviceSignals): QualityTier {
  if (s.saveData || !s.webgl) return 0;
  if (s.memoryGb !== null && s.memoryGb <= 2) return 0;
  if (s.cores !== null && s.cores <= 2) return 0;
  if (s.coarsePointer) return 1;
  if ((s.memoryGb !== null && s.memoryGb <= 4) || (s.cores !== null && s.cores <= 4)) return 1;
  return 2;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/** Lee las señales del navegador. Solo en cliente. */
export function readDeviceSignals(): DeviceSignals {
  const nav = navigator as Navigator & NavigatorHints;
  return {
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: nav.connection?.saveData === true,
    webgl: hasWebGL(),
    memoryGb: nav.deviceMemory ?? null,
    cores: nav.hardwareConcurrency || null,
    coarsePointer: matchMedia("(pointer: coarse)").matches,
  };
}
