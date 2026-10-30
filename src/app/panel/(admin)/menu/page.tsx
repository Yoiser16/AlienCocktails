import type { Metadata } from "next";
import Link from "next/link";
import { adminMenu } from "@/domains/admin/admin-menu.service";
import { AdminForm, Field, inputClass } from "@/features/admin/admin-form";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { createProductAction } from "../actions";

export const metadata: Metadata = { title: "Menú" };

export default async function MenuAdminPage() {
  const categories = await adminMenu();
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl font-black uppercase">Menú</h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          Toca un producto para cambiar precios, tamaños, sabores y toppings. Para marcar algo
          agotado durante el turno es más rápido el botón Agotados de la barra.
        </p>
      </div>
      {categories.map((c) => (
        <section key={c.id} aria-labelledby={`cat-${c.id}`}>
          <h2 id={`cat-${c.id}`} className="text-xl font-extrabold">
            {c.name}
          </h2>
          <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-surface/70 ring-1 ring-ink/10">
            {c.products.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/panel/menu/${p.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-ink/5"
                >
                  <span className={cn("font-bold", !p.active && "text-ink-muted line-through")}>
                    {p.name}
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    {!p.available && <span className="font-bold text-danger">Agotado</span>}
                    {!p.active && <span className="text-ink-muted">Oculto</span>}
                    <span className="text-ink-muted tabular-nums">
                      {p.product_variants.map((v) => formatCOP(v.price)).join(" / ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-bold text-neon">
              Agregar producto en {c.name}
            </summary>
            <AdminForm
              action={createProductAction}
              submit="Crear producto"
              className="mt-3 max-w-md"
            >
              <input type="hidden" name="category_id" value={c.id} />
              <Field label="Nombre">
                <input name="name" required maxLength={80} className={inputClass} />
              </Field>
              <Field label="Precio" hint="En pesos, sin puntos. Luego puedes agregar más tamaños.">
                <input name="price" inputMode="numeric" required className={inputClass} />
              </Field>
            </AdminForm>
          </details>
        </section>
      ))}
    </div>
  );
}
