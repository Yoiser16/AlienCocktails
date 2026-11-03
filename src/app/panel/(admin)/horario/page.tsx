import type { Metadata } from "next";
import { adminHours } from "@/domains/admin/admin-ops.service";
import { ActionButton, AdminForm, Field, inputClass } from "@/features/admin/admin-form";
import { addClosureAction, deleteClosureAction, saveHoursAction } from "../actions";

export const metadata: Metadata = { title: "Horario" };

// La semana arranca el lunes, como la lee la gente.
const DAYS: [number, string][] = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
  [0, "Domingo"],
];

export default async function HoursPage() {
  const { hours, closures } = await adminHours();
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-5xl">
          Horario
        </h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          Fuera de este horario la web deja ver la carta pero no confirmar pedidos. Si el cierre es
          antes de la apertura (por ejemplo de 4:00 p. m. a 3:00 a. m.) se entiende que termina al
          día siguiente.
        </p>
      </div>

      <AdminForm action={saveHoursAction} submit="Guardar horario" className="space-y-2">
        {DAYS.map(([d, name]) => {
          const h = hours.find((x) => x.weekday === d);
          return (
            <fieldset
              key={d}
              className="panel-row flex flex-wrap items-center gap-4 rounded-2xl px-4 py-3"
            >
              <legend className="sr-only">{name}</legend>
              <label className="flex w-36 items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  name={`open_${d}`}
                  defaultChecked={!!h}
                  className="size-5 accent-[var(--color-neon)]"
                />
                {name}
              </label>
              <label className="text-sm">
                Abre{" "}
                <input
                  type="time"
                  name={`opens_${d}`}
                  defaultValue={h?.opens ?? "16:00"}
                  className="rounded-lg bg-void px-2 py-1.5 ring-1 ring-ink/15"
                />
              </label>
              <label className="text-sm">
                Cierra{" "}
                <input
                  type="time"
                  name={`closes_${d}`}
                  defaultValue={h?.closes ?? "00:00"}
                  className="rounded-lg bg-void px-2 py-1.5 ring-1 ring-ink/15"
                />
              </label>
            </fieldset>
          );
        })}
      </AdminForm>

      <section aria-labelledby="cierres">
        <h2 id="cierres" className="font-display text-sm font-bold tracking-[0.18em] uppercase">
          Cierres especiales
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Festivos, eventos privados, mantenimiento.</p>
        <ul className="mt-3 space-y-2">
          {closures.map((c) => (
            <li
              key={c.date}
              className="panel-row flex items-center justify-between gap-3 rounded-2xl px-4 py-2"
            >
              <span>
                <span className="font-bold">{c.date}</span>
                {c.reason && <span className="text-ink-muted">: {c.reason}</span>}
              </span>
              <ActionButton run={deleteClosureAction.bind(null, c.date)} variant="ghost">
                Quitar
              </ActionButton>
            </li>
          ))}
          {closures.length === 0 && (
            <li className="text-sm text-ink-muted">No hay cierres programados.</li>
          )}
        </ul>
        <AdminForm
          action={addClosureAction}
          submit="Agregar cierre"
          resetOnSuccess
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <Field label="Fecha">
            <input type="date" name="date" required className={inputClass} />
          </Field>
          <Field label="Motivo (opcional)">
            <input name="reason" maxLength={80} className={inputClass} />
          </Field>
        </AdminForm>
      </section>
    </div>
  );
}
