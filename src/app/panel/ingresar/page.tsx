import { ArrowLeft, ClipboardList, Clock, QrCode, Radio } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { safeNext } from "@/domains/staff/staff.service";
import { AdminLoginForm } from "@/features/kds/admin-login-form";
import { signInAction } from "./actions";

const FEATURES = [
  [Radio, "Pedidos en vivo", "La barra recibe y mueve cada pedido al instante."],
  [ClipboardList, "Carta y agotados", "Precios, sabores y toppings en un toque."],
  [Clock, "Horario y domicilios", "Cuándo abren y hasta dónde llegan."],
  [QrCode, "Mesas y QR", "Imprime los QR de cada mesa."],
] as const;

export default function AdminLoginPage({ searchParams }: PageProps<"/panel/ingresar">) {
  return (
    <main className="ambient relative grid min-h-dvh overflow-hidden lg:grid-cols-[1.1fr_1fr]">
      {/* Mitad de marca: el alien flotando entre luces y lo que se maneja desde aquí. */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-ink/[0.07] p-12 lg:flex">
        <div
          aria-hidden="true"
          className="absolute -top-40 -left-40 size-[42rem] rounded-full bg-[radial-gradient(closest-side,rgb(0_230_0/0.14),transparent)]"
        />
        <div
          aria-hidden="true"
          className="absolute -right-40 bottom-0 size-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(255_79_216/0.08),transparent)]"
        />
        <Link
          href="/"
          className="relative inline-flex w-max items-center gap-2 text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Volver a la tienda
        </Link>

        <div className="relative">
          <Image
            src="/brand/logo-mark.png"
            alt="Alien Ice Cocktails"
            width={320}
            height={316}
            priority
            className="h-auto w-40 animate-[cup-float_6s_ease-in-out_infinite] drop-shadow-[0_0_40px_rgb(0_230_0/0.35)]"
          />
          <p className="mt-10 font-display text-5xl leading-[0.9] font-black tracking-tight uppercase xl:text-6xl">
            Centro de
            <span className="neon-sign block">mando</span>
          </p>
          <ul className="mt-12 grid max-w-xl gap-x-8 gap-y-6 sm:grid-cols-2">
            {FEATURES.map(([Icon, title, text], i) => (
              <li
                key={title}
                className="rise-in flex gap-4"
                style={{ ["--delay" as string]: `${200 + i * 80}ms` }}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neon/[0.06] ring-1 ring-neon/25">
                  <Icon className="size-4 text-neon" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-bold">{title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[0.65rem] font-semibold tracking-[0.2em] text-ink-muted/70 uppercase">
          Alien Ice Cocktails · Niquía, Bello
        </p>
      </section>

      <section className="relative flex flex-col items-center justify-center px-4 py-12">
        <div className="mb-8 flex w-full max-w-md items-center justify-between lg:hidden">
          <Image
            src="/brand/logo-mark.png"
            alt=""
            width={320}
            height={316}
            className="h-14 w-auto"
          />
          <Link
            href="/"
            className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase hover:text-ink"
          >
            Volver a la tienda
          </Link>
        </div>
        <Suspense>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

async function LoginForm({ searchParams }: Pick<PageProps<"/panel/ingresar">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.siguiente === "string" ? params.siguiente : null);
  return <AdminLoginForm action={signInAction} next={next} />;
}
