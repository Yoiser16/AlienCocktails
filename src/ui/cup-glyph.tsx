import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * Dibujo del vaso de icopor de la marca, definido una sola vez por página.
 * El color del granizado entra por la variable CSS --cup, que sí atraviesa <use>.
 */
export function CupSprite() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <linearGradient id="cup-foam" x1="0" x2="1">
          <stop offset="0" stopColor="#d9ded9" />
          <stop offset="0.45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9cfca" />
        </linearGradient>
        <symbol id="cup-straw" viewBox="0 0 120 160">
          <path d="M74 6 L66 52" stroke="#ff4fa3" strokeWidth="6" strokeLinecap="round" />
        </symbol>
        <symbol id="cup-body" viewBox="0 0 120 160">
          {/* Domo de granizado */}
          <path d="M18 50 C18 22 102 22 102 50 Z" fill="var(--cup)" />
          <ellipse cx="46" cy="36" rx="16" ry="6" fill="#fff" opacity="0.35" />
          <circle cx="44" cy="40" r="4" fill="#ff2e4d" />
          <circle cx="60" cy="33" r="3.5" fill="#7cff4f" />
          <circle cx="78" cy="42" r="4" fill="#ffb627" />
          {/* Vaso */}
          <path d="M14 50 H106 L94 154 Q60 160 26 154 Z" fill="url(#cup-foam)" />
          <path d="M12 46 H108 V54 H12 Z" fill="#eef1ee" />
          {/* Etiqueta */}
          <path d="M20 82 H100 L96 122 Q60 127 24 122 Z" fill="#00c850" />
          <path d="M20 82 H100 L99.4 88 H20.6 Z" fill="#000a14" opacity="0.25" />
          <ellipse cx="60" cy="101" rx="20" ry="7" fill="#000a14" />
          <ellipse cx="60" cy="97" rx="9" ry="6" fill="#32dc6e" />
          <circle cx="56.5" cy="96" r="2" fill="#000a14" />
          <circle cx="63.5" cy="96" r="2" fill="#000a14" />
        </symbol>
      </defs>
    </svg>
  );
}

interface CupGlyphProps {
  /** Color del granizado. */
  color: string;
  className?: string;
  style?: CSSProperties;
  /** Muestra el pitillo. */
  straw?: boolean;
}

/** Vaso de la marca con el color del sabor. Requiere <CupSprite /> en la página. */
export function CupGlyph({ color, className, style, straw = true }: CupGlyphProps) {
  return (
    <svg
      viewBox="0 0 120 160"
      aria-hidden="true"
      className={cn("overflow-visible", className)}
      style={{ ...style, ["--cup" as string]: color }}
    >
      {straw && <use href="#cup-straw" />}
      <use href="#cup-body" />
    </svg>
  );
}
