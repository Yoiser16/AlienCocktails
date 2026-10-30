import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAdmin, getDevice, getOperator, listPinStaff } from "@/domains/staff/staff.service";
import { PinPad } from "@/features/kds/pin-pad";
import { Button } from "@/ui/button";
import { UfoIcon } from "@/ui/icons";
import { pinLoginAction } from "./actions";

export default function BarEntryPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Suspense fallback={<UfoIcon className="h-12 w-20 animate-pulse text-neon" />}>
        <BarEntry />
      </Suspense>
    </main>
  );
}

async function BarEntry() {
  if (await getOperator()) redirect("/barra/pedidos");

  if (await getDevice()) {
    return <PinPad staff={await listPinStaff()} onLogin={pinLoginAction} />;
  }

  const admin = await getAdmin();
  return (
    <div className="max-w-md text-center">
      <UfoIcon className="mx-auto h-12 w-20 text-neon" />
      <h1 className="mt-5 font-display text-3xl font-black uppercase">Barra Alien</h1>
      <p className="mt-3 text-ink-muted">
        Esta tablet todavía no está vinculada. Un administrador entra con su correo y la vincula una
        sola vez; después el personal solo usa su PIN.
      </p>
      <Button asChild size="lg" className="mt-6">
        {admin ? (
          <Link href="/barra/vincular">Vincular esta tablet</Link>
        ) : (
          <Link href="/panel/ingresar?siguiente=/barra/vincular">Soy administrador</Link>
        )}
      </Button>
    </div>
  );
}
