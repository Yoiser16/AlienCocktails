import { MapPin } from "lucide-react";
import type { StoreConfig } from "@/domains/store/store.logic";
import { StoreStatusBadge } from "@/features/site/store-status";
import { formatMinutes, parseHHMM } from "@/lib/time";

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
// La semana arranca el lunes, como la lee la gente.
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function VisitUs({ store }: { store: StoreConfig }) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `Alien Ice Cocktails ${store.address}`,
  )}`;
  return (
    <section aria-labelledby="visita-title" className="mx-auto max-w-6xl px-4 py-16">
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <h2
            id="visita-title"
            className="font-display text-3xl leading-none font-black tracking-tight uppercase sm:text-5xl"
          >
            Aterriza en el local
          </h2>
          <StoreStatusBadge hours={store.hours} closures={store.closures} className="mt-5" />
          <p className="mt-4 flex items-start gap-2 text-ink-muted">
            <MapPin className="mt-0.5 size-5 shrink-0 text-alien" aria-hidden="true" />
            {store.address}
          </p>
          <a
            href={mapsUrl}
            rel="noopener"
            target="_blank"
            className="mt-4 inline-block font-bold text-neon underline-offset-4 hover:underline"
          >
            Cómo llegar en Google Maps
          </a>
        </div>
        <table className="w-full text-left">
          <caption className="mb-3 text-left font-bold">Horario</caption>
          <tbody>
            {WEEK_ORDER.map((d) => {
              const shifts = store.hours.filter((h) => h.weekday === d);
              return (
                <tr key={d} className="border-b border-ink/10">
                  <th scope="row" className="py-2.5 font-semibold">
                    {DAYS[d]}
                  </th>
                  <td className="py-2.5 text-right text-ink-muted tabular-nums">
                    {shifts.length === 0
                      ? "Cerrado"
                      : shifts
                          .map(
                            (s) =>
                              `${formatMinutes(parseHHMM(s.opens))} a ${formatMinutes(parseHHMM(s.closes))}`,
                          )
                          .join(" y ")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
