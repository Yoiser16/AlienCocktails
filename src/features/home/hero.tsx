import Link from "next/link";
import { Button } from "@/ui/button";
import { CupGlyph } from "@/ui/cup-glyph";
import { UfoIcon } from "@/ui/icons";

/**
 * Hero: el ovni abduce un granizado con su rayo. Esta versión (SVG + CSS) es la que pinta
 * primero y la que ven los equipos de gama baja; el 3D la reemplaza cuando está listo.
 *
 * En móvil el rayo va entre el titular y los botones para que se vea sin hacer scroll;
 * en escritorio ocupa la columna derecha.
 */
export function Hero({ flavorColor }: { flavorColor: string }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden"
      style={{ ["--flavor" as string]: flavorColor }}
    >
      <div aria-hidden="true" className="hero-stars absolute inset-0 -z-10" />
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-2 gap-y-6 px-4 pt-8 pb-14 [grid-template-areas:'title_title'_'copy_visual'_'cta_cta'] md:grid-cols-[1.4fr_1fr] md:gap-x-10 md:pt-16 md:pb-24 md:[grid-template-areas:'title_visual'_'copy_visual'_'cta_visual']">
        <h1
          id="hero-title"
          className="font-display text-[clamp(2.6rem,10.8vw,4.6rem)] leading-[0.88] font-black tracking-[-0.03em] uppercase [grid-area:title] md:self-end"
        >
          Abduce tu <span className="whitespace-nowrap">granizado</span>
        </h1>
        <p className="max-w-md text-ink-muted [grid-area:copy] sm:text-lg md:self-start">
          Granizados con licor, armados a tu gusto en Niquía. Pídelo a domicilio, para recoger o
          desde tu mesa.
        </p>
        <div className="flex flex-wrap gap-3 [grid-area:cta] md:self-start">
          <Button asChild size="lg" className="flex-1 sm:flex-none">
            <Link href="/menu/granizado-galactico">Arma tu granizado</Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="flex-1 sm:flex-none">
            <Link href="/menu">Ver la carta</Link>
          </Button>
        </div>

        <div
          className="relative aspect-[3/4] w-[38vw] max-w-[15rem] [grid-area:visual] md:mx-auto md:w-full md:max-w-sm"
          aria-hidden="true"
        >
          <UfoIcon className="absolute top-0 left-1/2 w-[62%] -translate-x-1/2 text-alien drop-shadow-[0_0_24px_rgb(50_220_110/0.6)]" />
          <div className="hero-beam absolute top-[11%] left-1/2 h-[86%] w-[86%] -translate-x-1/2" />
          <CupGlyph
            color={flavorColor}
            className="hero-cup absolute bottom-[4%] left-1/2 w-[52%] -translate-x-1/2"
          />
        </div>
      </div>
    </section>
  );
}
