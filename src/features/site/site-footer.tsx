import Link from "next/link";
import type { StoreConfig } from "@/domains/store/store.logic";
import { whatsappLink } from "@/domains/store/store.logic";
import { formatPhone } from "@/lib/phone";

export function SiteFooter({ store }: { store: StoreConfig }) {
  return (
    <footer className="mt-24 border-t border-ink/10 bg-void-2/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-black tracking-tight uppercase">
            Alien
            <span className="ml-2 font-script text-3xl tracking-normal text-neon normal-case">
              Cocktails
            </span>
          </p>
          <p className="mt-3 max-w-xs text-ink-muted">{store.address}</p>
        </div>
        <div>
          <h2 className="font-bold">Escríbenos</h2>
          <ul className="mt-3 space-y-2 text-ink-muted">
            <li>
              <a className="hover:text-ink" href={whatsappLink(store.whatsapp)}>
                WhatsApp {formatPhone(store.whatsapp)}
              </a>
            </li>
            <li>
              <a
                className="hover:text-ink"
                href={`https://www.instagram.com/${store.instagram}/`}
                rel="noopener"
              >
                Instagram @{store.instagram}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="font-bold">Lo legal</h2>
          <ul className="mt-3 space-y-2 text-ink-muted">
            <li>
              <Link className="hover:text-ink" href="/legal/terminos">
                Términos del servicio
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" href="/legal/privacidad">
                Tratamiento de datos
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink" href="/legal/consumo-responsable">
                Consumo responsable
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-ink/10 px-4 py-6 text-center text-sm text-ink-muted">
        Prohíbase el expendio de bebidas embriagantes a menores de edad. El exceso de alcohol es
        perjudicial para la salud. Ley 124 de 1994 y Ley 30 de 1986.
      </p>
    </footer>
  );
}
