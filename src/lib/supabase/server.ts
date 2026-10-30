import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";

const noSession = { auth: { persistSession: false, autoRefreshToken: false } } as const;

let publicClient: SupabaseClient | undefined;
let adminClient: SupabaseClient | undefined;

/** Cliente con la clave pública: solo ve lo que permite RLS (catálogo activo). */
export function supabasePublic(): SupabaseClient {
  const env = serverEnv();
  publicClient ??= createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    noSession,
  );
  return publicClient;
}

/**
 * Cliente con service role: salta RLS. Úsalo solo en servicios de servidor
 * después de verificar la autorización de quien pide la acción.
 */
export function supabaseAdmin(): SupabaseClient {
  const env = serverEnv();
  adminClient ??= createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    noSession,
  );
  return adminClient;
}
