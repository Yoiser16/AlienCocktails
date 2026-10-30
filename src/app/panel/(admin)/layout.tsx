import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/domains/staff/staff.service";
import { Button } from "@/ui/button";
import { signOutAction } from "./actions";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s | Panel Alien" },
  robots: { index: false, follow: false },
};

const NAV = [
  ["/panel", "Resumen"],
  ["/barra/pedidos", "Barra"],
  ["/panel/menu", "Menú"],
  ["/panel/horario", "Horario"],
  ["/panel/zonas", "Domicilios"],
  ["/panel/mesas", "Mesas y QR"],
  ["/panel/personal", "Personal"],
  ["/panel/ajustes", "Ajustes"],
] as const;

export default function AdminLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="ambient min-h-dvh">
      <header className="sticky top-0 z-20 bg-void/95 shadow-[0_1px_0_rgb(0_230_0/0.35)] print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/panel" className="font-display text-lg font-black uppercase">
            Alien <span className="font-script text-neon normal-case">Panel</span>
          </Link>
          <Suspense>
            <AdminName />
          </Suspense>
          <form action={signOutAction} className="ml-auto">
            <Button type="submit" size="sm" variant="ghost">
              Salir
            </Button>
          </form>
        </div>
        <nav
          aria-label="Panel"
          className="mx-auto max-w-6xl [scrollbar-width:none] overflow-x-auto px-4 pb-2"
        >
          <ul className="flex gap-1">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="block rounded-full px-3 py-1.5 text-sm font-bold whitespace-nowrap text-ink-muted hover:bg-ink/8 hover:text-ink"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Suspense
          fallback={<div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-surface" />}
        >
          <Guard>{children}</Guard>
        </Suspense>
      </main>
    </div>
  );
}

/** Todo el panel exige un administrador con sesión (además de la verificación de cada acción). */
async function Guard({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

async function AdminName() {
  const admin = await requireAdmin();
  return <span className="text-sm text-ink-muted">{admin.name}</span>;
}
