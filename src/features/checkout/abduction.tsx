"use client";

import { motion, useReducedMotion } from "motion/react";
import { CupImage } from "@/ui/cup-image";
import { UfoIcon } from "@/ui/icons";

/** Confirmación: el ovni baja, enciende el rayo y se lleva el pedido. Dura ~1,8 s. */
export function Abduction({ color, number }: { color: string; number: number }) {
  const reduce = useReducedMotion();
  const fast = reduce ? { duration: 0.01 } : undefined;
  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-void/95 px-6 text-center"
    >
      <div className="relative h-72 w-56">
        <motion.div
          className="absolute top-0 left-1/2 w-40 -translate-x-1/2 text-alien drop-shadow-[0_0_30px_rgb(0_230_0/0.8)]"
          initial={{ y: -160, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={fast ?? { type: "spring", stiffness: 120, damping: 14 }}
        >
          <UfoIcon className="w-full" />
        </motion.div>
        <motion.div
          className="hero-beam absolute top-14 left-1/2 h-56 w-48 -translate-x-1/2"
          initial={{ opacity: 0, scaleY: 0.1 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={fast ?? { delay: 0.45, duration: 0.4 }}
          style={{ transformOrigin: "top" }}
        />
        <motion.div
          className="absolute bottom-0 left-1/2 w-24 -translate-x-1/2"
          initial={{ y: 0, scale: 1, opacity: 1 }}
          animate={{ y: -190, scale: 0.25, opacity: 0, rotate: 25 }}
          transition={fast ?? { delay: 0.85, duration: 0.9, ease: "easeIn" }}
        >
          <CupImage color={color} width={96} className="h-auto w-full" />
        </motion.div>
      </div>
      <div>
        <p className="neon-sign font-display text-3xl font-black uppercase">¡Pedido abducido!</p>
        <p className="mt-3 text-ink-muted">Pedido #{number}. Te llevamos a seguirlo en vivo…</p>
      </div>
    </div>
  );
}
