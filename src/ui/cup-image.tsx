import Image from "next/image";
import renders from "@/three/cup-renders.json";
import { cn } from "@/lib/cn";
import { CupGlyph } from "./cup-glyph";

const available = new Set<string>(renders);

/** Categorías que se sirven en el vaso de icopor de la marca (llevan foto del vaso). */
const CUP_CATEGORIES = new Set(["granizados"]);

export const servedInCup = (categorySlug: string) => CUP_CATEGORIES.has(categorySlug);

/** Proporción aproximada de los renders (alto / ancho); object-contain absorbe la diferencia. */
const RATIO = 1.5;

interface CupImageProps {
  /** Color del granizado (hex). */
  color: string;
  /** Ancho de render en píxeles CSS (para elegir el tamaño de imagen). */
  width: number;
  className?: string;
  priority?: boolean;
}

/**
 * Foto del vaso real (render 3D pregenerado) en el color del sabor. Si ese color aún no tiene
 * render, cae al dibujo SVG.
 */
export function CupImage({ color, width, className, priority = false }: CupImageProps) {
  const hex = color.toLowerCase();
  if (!available.has(hex)) {
    return <CupGlyph color={color} className={className} />;
  }
  return (
    <Image
      src={`/cups/${hex.slice(1)}.webp`}
      alt=""
      width={width}
      height={Math.round(width * RATIO)}
      priority={priority}
      className={cn("object-contain", className)}
    />
  );
}
