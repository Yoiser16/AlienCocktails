import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminProduct } from "@/domains/admin/admin-menu.service";
import { ActionButton, AdminForm, Check, Field, inputClass } from "@/features/admin/admin-form";
import {
  deleteOptionAction,
  deleteOptionGroupAction,
  deleteVariantAction,
  saveOptionAction,
  saveOptionGroupAction,
  saveProductAction,
  saveVariantAction,
} from "../../actions";

export const metadata: Metadata = { title: "Editar producto" };

const card = "panel-card rounded-[1.75rem] p-6 md:p-7";

export default async function ProductAdminPage({ params }: PageProps<"/panel/menu/[id]">) {
  const { id } = await params;
  const p = await adminProduct(id);
  if (!p) notFound();

  return (
    <div className="space-y-10">
      <div>
        <Link href="/panel/menu" className="text-sm font-bold text-ink-muted hover:text-ink">
          Volver al menú
        </Link>
        <h1 className="mt-2 font-display text-3xl font-black uppercase">{p.name}</h1>
      </div>

      <section aria-labelledby="general" className={card}>
        <h2 id="general" className="font-display text-sm font-bold tracking-[0.18em] uppercase">
          General
        </h2>
        <AdminForm action={saveProductAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={p.id} />
          <Field label="Nombre">
            <input
              name="name"
              defaultValue={p.name}
              required
              maxLength={80}
              className={inputClass}
            />
          </Field>
          <Field label="Orden en la carta" hint="Menor número sale primero.">
            <input
              name="sort"
              type="number"
              defaultValue={p.sort}
              min={0}
              max={999}
              className={inputClass}
            />
          </Field>
          <Field label="Descripción">
            <textarea
              name="description"
              defaultValue={p.description ?? ""}
              maxLength={300}
              className={inputClass}
            />
          </Field>
          <Field label="Color de acento" hint="Formato #RRGGBB (vaso y brillo). Opcional.">
            <input
              name="accent_hex"
              defaultValue={p.accent_hex ?? ""}
              placeholder="#00E600"
              className={inputClass}
            />
          </Field>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            <Check name="available" label="Disponible" defaultChecked={p.available} />
            <Check name="featured" label="Destacado en el inicio" defaultChecked={p.featured} />
            <Check
              name="contains_alcohol"
              label="Contiene licor"
              defaultChecked={p.contains_alcohol}
            />
            <Check name="active" label="Visible en la carta" defaultChecked={p.active} />
          </div>
        </AdminForm>
      </section>

      <section aria-labelledby="variantes" className={card}>
        <h2 id="variantes" className="font-display text-sm font-bold tracking-[0.18em] uppercase">
          Tamaños y precios
        </h2>
        <ul className="mt-4 space-y-4">
          {p.product_variants.map((v) => (
            <li key={v.id} className="flex flex-wrap items-end gap-3 border-b border-ink/10 pb-4">
              <AdminForm action={saveVariantAction} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="id" value={v.id} />
                <input type="hidden" name="product_id" value={p.id} />
                <input type="hidden" name="sort" value={v.sort} />
                <Field label="Nombre">
                  <input name="name" defaultValue={v.name} required className={inputClass} />
                </Field>
                <Field label="Precio">
                  <input
                    name="price"
                    inputMode="numeric"
                    defaultValue={v.price}
                    required
                    className={inputClass}
                  />
                </Field>
                <Check name="available" label="Disponible" defaultChecked={v.available} />
              </AdminForm>
              <ActionButton
                run={deleteVariantAction.bind(null, v.id, p.id)}
                confirm={`¿Borrar ${v.name}?`}
                variant="ghost"
              >
                Borrar
              </ActionButton>
            </li>
          ))}
        </ul>
        <AdminForm
          action={saveVariantAction}
          submit="Agregar tamaño"
          resetOnSuccess
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="product_id" value={p.id} />
          <input type="hidden" name="available" value="true" />
          <input type="hidden" name="sort" value={p.product_variants.length + 1} />
          <Field label="Nuevo tamaño">
            <input name="name" placeholder="20 oz" required className={inputClass} />
          </Field>
          <Field label="Precio">
            <input name="price" inputMode="numeric" required className={inputClass} />
          </Field>
        </AdminForm>
      </section>

      {p.option_groups.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`} className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2
              id={`g-${g.id}`}
              className="font-display text-sm font-bold tracking-[0.18em] uppercase"
            >
              {g.name}
            </h2>
            <ActionButton
              run={deleteOptionGroupAction.bind(null, g.id)}
              confirm={`¿Borrar el grupo ${g.name} y sus opciones?`}
              variant="ghost"
            >
              Borrar grupo
            </ActionButton>
          </div>
          <AdminForm action={saveOptionGroupAction} className="mt-3 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="id" value={g.id} />
            <input type="hidden" name="product_id" value={p.id} />
            <Field label="Nombre del grupo">
              <input name="name" defaultValue={g.name} required className={inputClass} />
            </Field>
            <Field label="Mínimo a elegir">
              <input
                name="min_select"
                type="number"
                min={0}
                max={20}
                defaultValue={g.min_select}
                className={inputClass}
              />
            </Field>
            <Field label="Máximo a elegir">
              <input
                name="max_select"
                type="number"
                min={1}
                max={20}
                defaultValue={g.max_select}
                className={inputClass}
              />
            </Field>
            <Field label="Incluidos gratis">
              <input
                name="free_quantity"
                type="number"
                min={0}
                max={20}
                defaultValue={g.free_quantity}
                className={inputClass}
              />
            </Field>
            <Field label="Precio de cada extra">
              <input
                name="extra_unit_price"
                inputMode="numeric"
                defaultValue={g.extra_unit_price}
                className={inputClass}
              />
            </Field>
            <div className="flex items-end pb-2">
              <Check
                name="allow_repeat"
                label="Se puede repetir (cantidad)"
                defaultChecked={g.allow_repeat}
              />
            </div>
          </AdminForm>

          <ul className="mt-5 space-y-3">
            {g.options.map((o) => (
              <li key={o.id} className="flex flex-wrap items-end gap-3 border-t border-ink/10 pt-3">
                <AdminForm action={saveOptionAction} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="group_id" value={g.id} />
                  <Field label="Opción">
                    <input name="name" defaultValue={o.name} required className={inputClass} />
                  </Field>
                  <Field label="Nota">
                    <input
                      name="description"
                      defaultValue={o.description ?? ""}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Precio extra">
                    <input
                      name="price_delta"
                      inputMode="numeric"
                      defaultValue={o.price_delta}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Color">
                    <input
                      name="color_hex"
                      defaultValue={o.color_hex ?? ""}
                      placeholder="#RRGGBB"
                      className={inputClass}
                    />
                  </Field>
                  <Check name="available" label="Hay" defaultChecked={o.available} />
                </AdminForm>
                <ActionButton
                  run={deleteOptionAction.bind(null, o.id)}
                  confirm={`¿Borrar ${o.name}?`}
                  variant="ghost"
                >
                  Borrar
                </ActionButton>
              </li>
            ))}
          </ul>
          <AdminForm
            action={saveOptionAction}
            submit="Agregar opción"
            resetOnSuccess
            className="mt-4 flex flex-wrap items-end gap-3"
          >
            <input type="hidden" name="group_id" value={g.id} />
            <input type="hidden" name="available" value="true" />
            <input type="hidden" name="description" value="" />
            <input type="hidden" name="color_hex" value="" />
            <Field label="Nueva opción">
              <input name="name" required className={inputClass} />
            </Field>
            <Field label="Precio extra">
              <input
                name="price_delta"
                inputMode="numeric"
                defaultValue={0}
                className={inputClass}
              />
            </Field>
          </AdminForm>
        </section>
      ))}

      <section className="panel-card rounded-[1.75rem] p-6 md:p-7">
        <h2 className="font-display text-sm font-bold tracking-[0.18em] uppercase">
          Agregar grupo de opciones
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Por ejemplo: Sabor (elige 1), Toppings (3 gratis), Licor.
        </p>
        <AdminForm
          action={saveOptionGroupAction}
          submit="Agregar grupo"
          resetOnSuccess
          className="mt-3 grid gap-3 sm:grid-cols-3"
        >
          <input type="hidden" name="product_id" value={p.id} />
          <input type="hidden" name="free_quantity" value="0" />
          <input type="hidden" name="extra_unit_price" value="0" />
          <Field label="Nombre">
            <input name="name" required className={inputClass} />
          </Field>
          <Field label="Mínimo">
            <input
              name="min_select"
              type="number"
              min={0}
              defaultValue={0}
              className={inputClass}
            />
          </Field>
          <Field label="Máximo">
            <input
              name="max_select"
              type="number"
              min={1}
              defaultValue={1}
              className={inputClass}
            />
          </Field>
        </AdminForm>
      </section>
    </div>
  );
}
