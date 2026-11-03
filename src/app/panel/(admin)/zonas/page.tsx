import type { Metadata } from "next";
import { adminZones } from "@/domains/admin/admin-ops.service";
import { AdminForm, Check, Field, inputClass } from "@/features/admin/admin-form";
import { saveZoneAction } from "../actions";

export const metadata: Metadata = { title: "Domicilios" };

type Zone = Awaited<ReturnType<typeof adminZones>>[number];

function ZoneFields({ zone }: { zone?: Zone }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {zone && <input type="hidden" name="id" value={zone.id} />}
      <Field label="Nombre de la zona">
        <input
          name="name"
          defaultValue={zone?.name}
          required
          maxLength={60}
          className={inputClass}
        />
      </Field>
      <Field label="Barrios" hint="Separados por coma. Es lo que el cliente elige en el checkout.">
        <input
          name="neighborhoods"
          defaultValue={zone?.neighborhoods.join(", ")}
          className={inputClass}
        />
      </Field>
      <Field label="Costo del envío">
        <input
          name="fee"
          inputMode="numeric"
          defaultValue={zone?.fee ?? 0}
          required
          className={inputClass}
        />
      </Field>
      <Field label="Pedido mínimo">
        <input
          name="min_order"
          inputMode="numeric"
          defaultValue={zone?.min_order ?? 0}
          className={inputClass}
        />
      </Field>
      <Field label="Tiempo estimado (minutos)">
        <input
          name="eta_minutes"
          type="number"
          min={5}
          max={240}
          defaultValue={zone?.eta_minutes ?? 40}
          className={inputClass}
        />
      </Field>
      <div className="flex items-end pb-2">
        <Check name="active" label="Activa" defaultChecked={zone?.active ?? true} />
      </div>
    </div>
  );
}

export default async function ZonesPage() {
  const zones = await adminZones();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-5xl">
          Domicilios
        </h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          Zonas a las que llegan, con su costo y pedido mínimo. Desactiva una zona para dejar de
          recibir pedidos de esos barrios sin borrarla.
        </p>
      </div>
      {zones.map((z) => (
        <section key={z.id} className="panel-card rounded-[1.75rem] p-6 md:p-7">
          <AdminForm action={saveZoneAction}>
            <ZoneFields zone={z} />
          </AdminForm>
        </section>
      ))}
      <section className="panel-card rounded-[1.75rem] p-6 md:p-7">
        <h2 className="mb-3 text-lg font-extrabold">Nueva zona</h2>
        <AdminForm action={saveZoneAction} submit="Crear zona" resetOnSuccess>
          <ZoneFields />
        </AdminForm>
      </section>
    </div>
  );
}
