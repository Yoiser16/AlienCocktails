"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

/**
 * Cliente del navegador con la sesión de la tablet/admin (cookies). Sirve para escuchar el canal
 * privado "kitchen": la política de Realtime solo deja entrar a dispositivos vinculados y admins.
 */
export function supabaseBrowserSession(): SupabaseClient {
  client ??= createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  );
  return client;
}
