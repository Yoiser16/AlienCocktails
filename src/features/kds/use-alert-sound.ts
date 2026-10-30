"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Tono de alerta generado con Web Audio (sin archivos): dos pitidos subiendo. */
function beep(ctx: AudioContext) {
  const now = ctx.currentTime;
  [880, 1320].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + i * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.25, now + i * 0.18 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + i * 0.18);
    osc.stop(now + i * 0.18 + 0.17);
  });
}

const REPEAT_MS = 6000;

/**
 * Suena mientras haya pedidos sin aceptar. Los navegadores exigen un toque antes de reproducir
 * audio: `enable()` se llama desde el botón "Activar sonido".
 */
export function useAlertSound(pending: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(false);

  const enable = useCallback(() => {
    ctx.current ??= new AudioContext();
    void ctx.current.resume();
    beep(ctx.current);
    setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled || !pending || !ctx.current) return;
    const audio = ctx.current;
    beep(audio);
    navigator.vibrate?.([200, 100, 200]);
    const id = setInterval(() => beep(audio), REPEAT_MS);
    return () => clearInterval(id);
  }, [enabled, pending]);

  return { enabled, enable };
}

/** Mantiene la pantalla encendida mientras el tablero está visible. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        lock = await navigator.wakeLock?.request("screen");
      } catch {
        // Sin soporte o batería baja: la tablet se apagará según su configuración.
      }
    };
    const onVisible = () => document.visibilityState === "visible" && void request();
    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, []);
}
