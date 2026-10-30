import Link from "next/link";
import { Button } from "@/ui/button";
import { HeroVisual } from "./hero-visual";

/**
 * Hero: el ovni abduce un granizado con su rayo (ver HeroVisual para la carga del 3D).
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

        <HeroVisual flavorColor={flavorColor} />
      </div>
    </section>
  );
}
