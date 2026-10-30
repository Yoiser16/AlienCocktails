import { notFound } from "next/navigation";
import { CupRenderStage } from "@/three/cup-render-stage";

// Herramienta interna para `npm run render:cups`: dibuja el vaso 3D de un color sobre fondo
// transparente para fotografiarlo. Solo existe en desarrollo.
export default function CupRenderPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <CupRenderStage />;
}
