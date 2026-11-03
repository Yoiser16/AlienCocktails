import type { Metadata } from "next";
import QRCode from "qrcode";
import { adminTables } from "@/domains/admin/admin-ops.service";
import { PrintButton } from "@/features/admin/print-button";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = { title: "Imprimir QR" };

/** Hoja para imprimir: un QR por mesa, en tamaño posavaso (≈ 9 cm). */
export default async function PrintTablesPage() {
  const tables = (await adminTables()).filter((t) => t.active);
  const base = siteUrl();
  const codes = await Promise.all(
    tables.map(async (t) => ({
      ...t,
      svg: await QRCode.toString(`${base}${t.path}`, {
        type: "svg",
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#000a14", light: "#ffffff" },
      }),
    })),
  );
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-4 print:hidden">
        <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-5xl">
          QR de las mesas
        </h1>
        <PrintButton />
        <p className="w-full text-sm text-ink-muted">
          Imprime en papel adhesivo o cartulina. Cada tarjeta mide unos 9 cm. Los QR apuntan a{" "}
          {base}; si cambias de dominio, vuelve a imprimirlos.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 print:gap-2">
        {codes.map((t) => (
          <li
            key={t.id}
            className="flex break-inside-avoid flex-col items-center rounded-2xl bg-white p-4 text-center text-[#000a14] print:w-[9cm] print:rounded-none print:border print:border-black/20"
          >
            <p className="font-display text-lg font-black uppercase">Alien Ice Cocktails</p>
            <div
              className="mt-2 w-full max-w-[6cm] [&_svg]:h-auto [&_svg]:w-full"
              // SVG generado en el servidor por la librería qrcode a partir de nuestra propia URL.
              dangerouslySetInnerHTML={{ __html: t.svg }}
            />
            <p className="mt-2 font-display text-2xl font-black">{t.label}</p>
            <p className="text-sm">Escanea y pide sin esperar al mesero</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
