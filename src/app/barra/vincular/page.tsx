import { Suspense } from "react";
import { requireAdmin } from "@/domains/staff/staff.service";
import { Button } from "@/ui/button";
import { linkDeviceAction } from "../actions";

export default function LinkDevicePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Suspense>
        <LinkDevice />
      </Suspense>
    </main>
  );
}

async function LinkDevice() {
  const admin = await requireAdmin();
  return (
    <form
      action={async (form) => {
        "use server";
        await linkDeviceAction(form);
      }}
      className="w-full max-w-md space-y-5 rounded-[var(--radius-card)] bg-surface/80 p-7 ring-1 ring-ink/10"
    >
      <h1 className="font-display text-2xl font-black uppercase">Vincular esta tablet</h1>
      <p className="text-ink-muted">
        {admin.name}, esta tablet quedará como pantalla de la barra. Tu sesión de administrador se
        cierra en este equipo; el personal entrará con su PIN.
      </p>
      <div>
        <label htmlFor="name" className="text-sm font-bold">
          Nombre de la tablet
        </label>
        <input
          id="name"
          name="name"
          defaultValue="Tablet de barra"
          maxLength={40}
          className="mt-1.5 w-full rounded-xl bg-void px-4 py-3 ring-1 ring-ink/15 focus:ring-2 focus:ring-neon focus:outline-none"
        />
      </div>
      <Button type="submit" size="lg" className="w-full">
        Vincular
      </Button>
    </form>
  );
}
