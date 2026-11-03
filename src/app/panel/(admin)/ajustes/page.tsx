import type { Metadata } from "next";
import { adminPromotions, adminSettings } from "@/domains/admin/admin-ops.service";
import { ActionButton, AdminForm, Check, Field, inputClass } from "@/features/admin/admin-form";
import { saveSettingsAction, setPromotionActiveAction } from "../actions";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const [s, promos] = await Promise.all([adminSettings(), adminPromotions()]);
  const nequi = s.transfer_accounts.find((a) => a.provider === "Nequi");
  const daviplata = s.transfer_accounts.find((a) => a.provider === "Daviplata");
  const holder = nequi?.holder ?? daviplata?.holder ?? "";
  return (
    <div className="space-y-10">
      <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-5xl">
        Ajustes
      </h1>

      <AdminForm action={saveSettingsAction} className="space-y-6">
        <section className="panel-card rounded-[1.75rem] p-6 md:p-7">
          <h2 className="font-display text-sm font-bold tracking-[0.18em] uppercase">
            Pedidos en la web
          </h2>
          <div className="mt-3">
            <Check
              name="ordering_enabled"
              label="Recibir pedidos por la web"
              defaultChecked={s.ordering_enabled}
            />
            <p className="mt-1 text-sm text-ink-muted">
              Apágalo si la barra está desbordada o hay un problema: la carta se sigue viendo pero
              no se puede confirmar.
            </p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Field label="Tiempo de preparación (min)" hint="Para la hora estimada de recogida.">
              <input
                name="prep_minutes"
                type="number"
                min={1}
                max={180}
                defaultValue={s.prep_minutes}
                className={inputClass}
              />
            </Field>
            <Field label="Alerta amarilla en la barra (min)">
              <input
                name="warn_after_minutes"
                type="number"
                min={1}
                max={120}
                defaultValue={s.warn_after_minutes}
                className={inputClass}
              />
            </Field>
            <Field label="Alerta roja en la barra (min)">
              <input
                name="danger_after_minutes"
                type="number"
                min={1}
                max={240}
                defaultValue={s.danger_after_minutes}
                className={inputClass}
              />
            </Field>
          </div>
        </section>

        <section className="panel-card rounded-[1.75rem] p-6 md:p-7">
          <h2 className="font-display text-sm font-bold tracking-[0.18em] uppercase">Contacto</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="WhatsApp" hint="Con 57 adelante, sin espacios: 573005728022">
              <input name="whatsapp" defaultValue={s.whatsapp} required className={inputClass} />
            </Field>
            <Field label="Instagram" hint="Sin @">
              <input name="instagram" defaultValue={s.instagram} required className={inputClass} />
            </Field>
            <Field label="Dirección del local">
              <input name="address" defaultValue={s.address} required className={inputClass} />
            </Field>
          </div>
        </section>

        <section className="panel-card rounded-[1.75rem] p-6 md:p-7">
          <h2 className="font-display text-sm font-bold tracking-[0.18em] uppercase">
            Transferencias
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Número Nequi" hint="Vacío si no reciben Nequi">
              <input
                name="nequi"
                defaultValue={nequi?.number ?? ""}
                inputMode="numeric"
                className={inputClass}
              />
            </Field>
            <Field label="Número Daviplata" hint="Vacío si no reciben Daviplata">
              <input
                name="daviplata"
                defaultValue={daviplata?.number ?? ""}
                inputMode="numeric"
                className={inputClass}
              />
            </Field>
            <Field label="A nombre de">
              <input name="holder" defaultValue={holder} className={inputClass} />
            </Field>
          </div>
        </section>
      </AdminForm>

      <section aria-labelledby="promos" className="panel-card rounded-[1.75rem] p-6 md:p-7">
        <h2 id="promos" className="font-display text-sm font-bold tracking-[0.18em] uppercase">
          Promociones
        </h2>
        <ul className="mt-3 space-y-3">
          {promos.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3">
              <span>
                <span className="font-bold">{p.name}</span>{" "}
                <span className="text-sm text-ink-muted">{p.active ? "Activa" : "Apagada"}</span>
                {p.description && (
                  <span className="block text-sm text-ink-muted">{p.description}</span>
                )}
              </span>
              <ActionButton run={setPromotionActiveAction.bind(null, p.id, !p.active)}>
                {p.active ? "Apagar" : "Activar"}
              </ActionButton>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
