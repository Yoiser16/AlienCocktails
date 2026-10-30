import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Ventana fija en Postgres (función `hit_rate_limit`): funciona entre instancias serverless.
 * Devuelve true si la acción está permitida. Si la base de datos falla, se permite (y se avisa)
 * para no tumbar los pedidos por un problema de infraestructura.
 */
export async function allow(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await supabaseAdmin().rpc("hit_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limit no disponible:", error.message);
    return true;
  }
  return data === true;
}
