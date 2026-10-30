import type { Metadata } from "next";
import Link from "next/link";
import { adminTables } from "@/domains/admin/admin-ops.service";
import { ActionButton, AdminForm, Field, inputClass } from "@/features/admin/admin-form";
import { cn } from "@/lib/cn";
import { addTablesAction, rotateTableQrAction, setTableActiveAction } from "../actions";

export const metadata: Metadata = { title: "Mesas y QR" };

export default async function TablesPage() {
  const tables = await adminTables();
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">Mesas y QR</h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Cada mesa tiene su QR. Si un QR se pierde o alguien se lo lleva, usa “Cambiar QR”: el
            impreso deja de funcionar y hay que imprimir el nuevo.
          </p>
        </div>
        <Link
          href="/panel/mesas/imprimir"
          className="rounded-full bg-neon px-5 py-3 font-extrabold text-void"
        >
          Imprimir QR
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((t) => (
          <li
            key={t.id}
            className={cn(
              "rounded-2xl bg-surface/70 p-4 ring-1 ring-ink/10",
              !t.active && "opacity-60",
            )}
          >
            <p className="font-display text-xl font-black">{t.label}</p>
            <p className="mt-1 text-sm text-ink-muted">{t.active ? "Activa" : "Desactivada"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <ActionButton
                run={rotateTableQrAction.bind(null, t.id)}
                confirm={`El QR impreso de ${t.label} dejará de funcionar. ¿Continuar?`}
              >
                Cambiar QR
              </ActionButton>
              <ActionButton run={setTableActiveAction.bind(null, t.id, !t.active)} variant="ghost">
                {t.active ? "Desactivar" : "Activar"}
              </ActionButton>
            </div>
          </li>
        ))}
      </ul>
      <AdminForm
        action={addTablesAction}
        submit="Agregar mesas"
        className="flex flex-wrap items-end gap-3"
      >
        <Field label="¿Cuántas mesas nuevas?">
          <input
            name="count"
            type="number"
            min={1}
            max={50}
            defaultValue={1}
            className={inputClass}
          />
        </Field>
      </AdminForm>
    </div>
  );
}
