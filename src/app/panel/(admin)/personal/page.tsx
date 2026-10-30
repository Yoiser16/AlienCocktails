import type { Metadata } from "next";
import { adminStaff } from "@/domains/admin/admin-staff.service";
import { ActionButton, AdminForm, Field, inputClass } from "@/features/admin/admin-form";
import { cn } from "@/lib/cn";
import {
  createBarStaffAction,
  resetPinAction,
  revokeDeviceAction,
  setStaffActiveAction,
} from "../actions";

export const metadata: Metadata = { title: "Personal" };

const pinInput = (
  <input
    name="pin"
    inputMode="numeric"
    pattern="\d{4}"
    maxLength={4}
    required
    placeholder="4 números"
    className={inputClass}
  />
);

export default async function StaffPage() {
  const { staff, devices } = await adminStaff();
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl font-black uppercase">Personal</h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          El personal de barra entra en la tablet con su nombre y un PIN de 4 números. Los
          administradores entran con correo y contraseña (se crean con el comando del manual).
        </p>
      </div>

      <ul className="space-y-3">
        {staff.map((s) => (
          <li
            key={s.id}
            className={cn(
              "rounded-2xl bg-surface/70 p-4 ring-1 ring-ink/10",
              !s.active && "opacity-60",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>
                <span className="font-extrabold">{s.name}</span>{" "}
                <span className="text-sm text-ink-muted">
                  {s.role === "admin" ? "Administrador" : "Barra"}
                  {s.hasPin ? ", con PIN" : ", sin PIN"}
                  {!s.active && ", desactivado"}
                </span>
              </p>
              <ActionButton run={setStaffActiveAction.bind(null, s.id, !s.active)} variant="ghost">
                {s.active ? "Desactivar" : "Activar"}
              </ActionButton>
            </div>
            <AdminForm
              action={resetPinAction}
              submit={s.hasPin ? "Cambiar PIN" : "Asignar PIN"}
              resetOnSuccess
              className="mt-3 flex flex-wrap items-end gap-3"
            >
              <input type="hidden" name="id" value={s.id} />
              <Field label="Nuevo PIN">{pinInput}</Field>
            </AdminForm>
          </li>
        ))}
      </ul>

      <section className="rounded-2xl bg-surface/40 p-5 ring-1 ring-ink/10">
        <h2 className="mb-3 text-lg font-extrabold">Agregar persona de barra</h2>
        <AdminForm
          action={createBarStaffAction}
          submit="Crear"
          resetOnSuccess
          className="flex flex-wrap items-end gap-3"
        >
          <Field label="Nombre">
            <input name="name" required maxLength={40} className={inputClass} />
          </Field>
          <Field label="PIN">{pinInput}</Field>
        </AdminForm>
      </section>

      <section aria-labelledby="tablets">
        <h2 id="tablets" className="text-xl font-extrabold">
          Tablets vinculadas
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Para vincular una tablet nueva, abre /barra en ella y entra como administrador.
        </p>
        <ul className="mt-3 space-y-2">
          {devices.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface/70 px-4 py-3 ring-1 ring-ink/10"
            >
              <span>
                <span className="font-bold">{d.name}</span>{" "}
                <span className="text-sm text-ink-muted">
                  {d.revoked_at ? "desvinculada" : `vinculada el ${d.created_at.slice(0, 10)}`}
                </span>
              </span>
              {!d.revoked_at && (
                <ActionButton
                  run={revokeDeviceAction.bind(null, d.id)}
                  confirm={`¿Desvincular ${d.name}? Perderá el acceso de inmediato.`}
                  variant="ghost"
                >
                  Desvincular
                </ActionButton>
              )}
            </li>
          ))}
          {devices.length === 0 && <li className="text-sm text-ink-muted">Ninguna todavía.</li>}
        </ul>
      </section>
    </div>
  );
}
