import { ExternalLink, LogOut } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/domains/staff/staff.service";
import { NavList, PanelNav } from "@/features/admin/panel-nav";
import { signOutAction } from "./actions";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s | Panel Alien" },
  robots: { index: false, follow: false },
};

function Brand() {
  return (
    <Link href="/panel" className="flex items-center gap-3" aria-label="Panel Alien, resumen">
      <Image
        src="/brand/logo-mark.png"
        alt=""
        width={320}
        height={316}
        className="h-11 w-auto drop-shadow-[0_0_12px_rgb(0_230_0/0.35)]"
      />
      <span className="font-display text-sm leading-none font-black tracking-tight uppercase">
        Centro de
        <span className="block font-script text-lg tracking-normal text-neon normal-case">
          mando
        </span>
      </span>
    </Link>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="ambient min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Barra lateral (escritorio). */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-ink/[0.07] bg-[#030a0c]/80 p-5 lg:flex print:hidden">
        <Brand />
        <nav aria-label="Panel" className="mt-10 flex-1 overflow-y-auto">
          <Suspense fallback={<NavList layout="sidebar" pathname="" />}>
            <PanelNav layout="sidebar" />
          </Suspense>
        </nav>
        <div className="space-y-3 border-t border-ink/[0.07] pt-5">
          <Suspense>
            <AdminName />
          </Suspense>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-ink-muted ring-1 ring-ink/10 transition-colors hover:text-ink hover:ring-ink/25"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Ver la tienda
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-ink-muted ring-1 ring-ink/10 transition-colors hover:text-danger hover:ring-danger/40"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                Salir
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Barra superior (celular y tablet). */}
        <header className="sticky top-0 z-20 border-b border-ink/[0.07] bg-void lg:hidden print:hidden">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <Brand />
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-ink-muted ring-1 ring-ink/10 hover:text-ink"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                Salir
              </button>
            </form>
          </div>
          <nav aria-label="Panel">
            <Suspense fallback={<NavList layout="bar" pathname="" />}>
              <PanelNav layout="bar" />
            </Suspense>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12">
          <Suspense fallback={<div className="panel-card h-64 animate-pulse rounded-[1.75rem]" />}>
            <Guard>{children}</Guard>
          </Suspense>
        </main>
      </div>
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
  return (
    <p className="flex items-center gap-3 px-1">
      <span className="flex size-9 items-center justify-center rounded-full bg-neon/10 font-display text-sm font-black text-neon ring-1 ring-neon/30">
        {admin.name.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{admin.name}</span>
        <span className="block text-[0.65rem] font-semibold tracking-[0.18em] text-ink-muted uppercase">
          Administrador
        </span>
      </span>
    </p>
  );
}
