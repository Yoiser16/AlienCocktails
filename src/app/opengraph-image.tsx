import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Alien Ice Cocktails, granizados de otro planeta en Niquía";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/brand/logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 56,
        padding: 72,
        background: "radial-gradient(circle at 75% 40%, #0a3a1c 0%, #000a14 60%)",
        color: "#fafafa",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse solo acepta <img> */}
      <img src={logoSrc} width={420} height={420} alt="" />
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 84, fontWeight: 900, lineHeight: 0.95, letterSpacing: -3 }}>
          ABDUCE TU GRANIZADO
        </div>
        <div style={{ fontSize: 34, color: "#00e600" }}>
          Pide a domicilio, para recoger o desde tu mesa
        </div>
        <div style={{ fontSize: 28, color: "#b8c7bf" }}>Niquía, Bello</div>
      </div>
    </div>,
    size,
  );
}
