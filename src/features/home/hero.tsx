import Link from "next/link";
import { Button } from "@/ui/button";
import { HeroVisual } from "./hero-visual";

/**
 * Hero: el letrero de neón de la marca se enciende y el ovni abduce el vaso real.
 * En móvil el vaso va grande debajo del letrero; en escritorio, a la derecha.
 */
export function Hero({ flavorColor }: { flavorColor: string }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-2 px-4 pt-8 pb-12 md:grid-cols-[1.1fr_1fr] md:gap-8 md:pt-14 md:pb-20">
        <div className="relative z-10 text-center md:text-left">
          <h1 id="hero-title" className="leading-none">
            <span className="neon-sign block font-display text-[clamp(4.2rem,22vw,9.5rem)] font-black tracking-[-0.02em] uppercase">
              Alien
            </span>
            <span className="neon-sign-pink -mt-[0.18em] block font-script text-[clamp(2.4rem,12vw,5rem)] md:pl-[0.4em]">
              Ice Cocktails
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-lg text-ink-muted md:mx-0">
            Abduce tu granizado con licor en Niquía. Pídelo a domicilio, para recoger o desde tu
            mesa.
          </p>
          <div className="mt-7 hidden flex-wrap gap-3 md:flex">
            <HeroActions />
          </div>
        </div>

        <HeroVisual flavorColor={flavorColor} />

        <div className="flex flex-col gap-3 md:hidden">
          <HeroActions />
        </div>
      </div>
    </section>
  );
}

function HeroActions() {
  return (
    <>
      <Button asChild size="lg">
        <Link href="/menu/granizado-galactico">Arma tu granizado</Link>
      </Button>
      <Button asChild size="lg" variant="secondary">
        <Link href="/menu">Ver la carta</Link>
      </Button>
    </>
  );
}
