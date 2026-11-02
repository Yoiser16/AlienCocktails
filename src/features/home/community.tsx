import Image from "next/image";
import { Button } from "@/ui/button";

/** "Somos Comunidad Alien": la foto real del local con su letrero de neón. */
export function Community({ instagram }: { instagram: string }) {
  return (
    <section aria-labelledby="comunidad-title" className="mx-auto max-w-6xl px-4 py-14">
      <div className="relative isolate overflow-hidden rounded-[2rem] ring-1 ring-neon/25">
        <Image
          src="/brand/local.webp"
          alt="Dos granizados Alien con perlas explosivas y jeringa sobre una mesa con luz verde del local"
          width={960}
          height={1280}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="absolute inset-0 -z-10 h-full w-full object-cover md:left-auto md:w-1/2"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-void via-void/70 to-void/10 md:bg-gradient-to-r md:from-void md:via-void/90 md:to-transparent"
        />
        <div className="flex min-h-[32rem] flex-col justify-end p-6 sm:p-10 md:min-h-[28rem] md:max-w-[55%] md:justify-center">
          <h2 id="comunidad-title" className="leading-none">
            <span className="neon-sign-pink block font-script text-5xl sm:text-6xl">Somos</span>
            <span className="neon-sign mt-1 block font-display text-4xl font-black uppercase sm:text-6xl">
              Comunidad Alien
            </span>
          </h2>
          <p className="mt-5 max-w-md text-ink-muted">
            Luces verdes, música, perlas que explotan y jeringas de shot. Aterriza en Niquía o
            pídelo a tu mesa y únete a la comunidad.
          </p>
          <div className="mt-6">
            <Button asChild variant="secondary">
              <a href={`https://www.instagram.com/${instagram}/`} rel="noopener" target="_blank">
                Síguenos en Instagram
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
