import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

interface CupGlyphProps {
  /** Color del granizado. */
  color: string;
  className?: string;
  style?: CSSProperties;
  /** Muestra el pitillo. */
  straw?: boolean;
}

/**
 * Vaso de icopor de la marca en SVG: domo de granizado del color del sabor, etiqueta verde
 * y pitillo. Se usa en la carta y como versión ligera cuando no se carga el 3D.
 */
export function CupGlyph({ color, className, style, straw = true }: CupGlyphProps) {
  const id = useId();
  const foam = `${id}-foam`;
  const slush = `${id}-slush`;
  return (
    <svg
      viewBox="0 0 120 160"
      aria-hidden="true"
      className={cn("overflow-visible", className)}
      style={style}
    >
      <defs>
        <linearGradient id={foam} x1="0" x2="1">
          <stop offset="0" stopColor="#d9ded9" />
          <stop offset="0.45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9cfca" />
        </linearGradient>
        <radialGradient id={slush} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.35" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity="0.85" />
        </radialGradient>
      </defs>

      {straw && <path d="M74 6 L66 52" stroke="#ff4fa3" strokeWidth="6" strokeLinecap="round" />}
      {/* Domo de granizado */}
      <path d="M18 50 C18 22 102 22 102 50 Z" fill={`url(#${slush})`} />
      <circle cx="44" cy="40" r="4" fill="#ff2e4d" />
      <circle cx="60" cy="33" r="3.5" fill="#7cff4f" />
      <circle cx="78" cy="42" r="4" fill="#ffb627" />
      {/* Vaso */}
      <path d="M14 50 H106 L94 154 Q60 160 26 154 Z" fill={`url(#${foam})`} />
      <path d="M12 46 H108 V54 H12 Z" rx="3" fill="#eef1ee" />
      {/* Etiqueta */}
      <path d="M20 82 H100 L96 122 Q60 127 24 122 Z" fill="#00c850" />
      <path d="M20 82 H100 L99.4 88 H20.6 Z" fill="#000a14" opacity="0.25" />
      <ellipse cx="60" cy="101" rx="20" ry="7" fill="#000a14" />
      <ellipse cx="60" cy="97" rx="9" ry="6" fill="#32dc6e" />
      <circle cx="56.5" cy="96" r="2" fill="#000a14" />
      <circle cx="63.5" cy="96" r="2" fill="#000a14" />
    </svg>
  );
}
