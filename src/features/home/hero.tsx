import Link from "next/link";
import { Button } from "@/ui/button";
import { CupGlyph } from "@/ui/cup-glyph";
import { UfoIcon } from "@/ui/icons";

/**
 * Hero: el ovni abduce un granizado con su rayo. Esta versión (SVG + CSS) es la que pinta
 * primero y la que ven los equipos de gama baja; el 3D la reemplaza cuando está listo.
 */
export function Hero({ flavorColor }: { flavorColor: string }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden"
      style={{ ["--flavor" as string]: flavorColor }}
    >
      <div aria-hidden="true" className="hero-stars absolute inset-0 -z-10" />
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-10 pb-16 sm:pt-16 md:grid-cols-[1.1fr_1fr] md:pb-24">
        <div>
          <h1
            id="hero-title"
            className="font-display text-[clamp(3rem,13vw,7.5rem)] leading-[0.88] font-black tracking-[-0.03em] uppercase"
          >
            Abduce
            <br />
            tu gra&shy;nizado
          </h1>
          <p className="mt-6 max-w-md text-lg text-ink-muted">
            Granizados con licor, armados a tu gusto en Niquía. Pídelo a domicilio, pasa por él o
            pídelo desde tu mesa sin esperar al mesero.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/menu/granizado-galactico">Arma tu granizado</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/menu">Ver la carta</Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto aspect-[4/5] w-full max-w-sm" aria-hidden="true">
          <UfoIcon className="absolute top-0 left-1/2 w-44 -translate-x-1/2 text-alien drop-shadow-[0_0_24px_rgb(50_220_110/0.6)]" />
          <div className="hero-beam absolute top-[2.6rem] left-1/2 h-[82%] w-[78%] -translate-x-1/2" />
          <CupGlyph
            color={flavorColor}
            className="hero-cup absolute bottom-[6%] left-1/2 w-[46%] -translate-x-1/2"
          />
        </div>
      </div>
    </section>
  );
}
