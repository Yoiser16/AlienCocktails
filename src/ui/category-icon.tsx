import {
  Beer,
  CupSoda,
  Fish,
  Flame,
  GlassWater,
  IceCreamCone,
  Martini,
  Popcorn,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

const ICONS: Record<string, LucideIcon> = {
  granizados: CupSoda,
  peceras: Fish,
  cremosos: IceCreamCone,
  shots: GlassWater,
  "chelas-y-sodas": Beer,
  cocteles: Martini,
  bebidas: CupSoda,
  mekato: Popcorn,
  botellas: Wine,
  narguile: Flame,
};

/** Ícono de línea con brillo de neón para productos sin foto. */
export function CategoryIcon({
  category,
  color,
  className,
}: {
  category: string;
  color: string;
  className?: string;
}) {
  const Icon = ICONS[category] ?? Martini;
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={1.6}
      className={cn("size-8", className)}
      style={{ color, filter: `drop-shadow(0 0 6px ${color}) drop-shadow(0 0 14px ${color})` }}
    />
  );
}
