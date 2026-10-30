import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace } from "three";

const W = 1024;
const H = 320;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawUfo(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = "rgba(0,10,20,0.55)";
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 8 * s, 14 * s, 10 * s, 0, Math.PI, 0);
  ctx.fill();
}

/**
 * Etiqueta verde del vaso (la de la foto del producto): logo de la marca dos veces alrededor
 * del vaso, ovnis y planetas. Se dibuja en canvas para no depender de un pipeline de texturas.
 */
export async function createLabelTexture(): Promise<CanvasTexture> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#00d65a");
  bg.addColorStop(1, "#00b548");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Franjas oscuras arriba y abajo, como el borde impreso de la etiqueta.
  ctx.fillStyle = "#000a14";
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);

  // Planetas y ovnis de fondo.
  ctx.fillStyle = "rgba(0,10,20,0.35)";
  for (const [x, y, r] of [
    [120, 90, 26],
    [380, 240, 18],
    [640, 80, 22],
    [900, 230, 16],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  drawUfo(ctx, 300, 70, 1);
  drawUfo(ctx, 820, 260, 0.8);

  const logo = await loadImage("/brand/logo.png");
  const size = H - 60;
  for (const cx of [W * 0.25, W * 0.75]) {
    ctx.drawImage(logo, cx - size / 2, 30, size, size);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}
