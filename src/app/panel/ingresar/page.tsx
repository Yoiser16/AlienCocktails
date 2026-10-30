import { Suspense } from "react";
import { safeNext } from "@/domains/staff/staff.service";
import { AdminLoginForm } from "@/features/kds/admin-login-form";
import { signInAction } from "./actions";

export default function AdminLoginPage({ searchParams }: PageProps<"/panel/ingresar">) {
  return (
    <main className="ambient flex min-h-dvh items-center justify-center px-4">
      <Suspense>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginForm({ searchParams }: Pick<PageProps<"/panel/ingresar">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.siguiente === "string" ? params.siguiente : null);
  return <AdminLoginForm action={signInAction} next={next} />;
}
