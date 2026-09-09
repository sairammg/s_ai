import type { createServerClient } from "@/lib/supabase/server";

/**
 * ¿El alumno tiene plan de pago? Es el candado de las tres rutas de IA.
 *
 * Se consulta `accesos` en el servidor, con la sesión del propio alumno y
 * bajo RLS, igual que hace `/api/contenido` para el muro del banco. Nunca se
 * confía en lo que diga el navegador: un plan es lo que dice la base.
 *
 * Falla cerrado: si la consulta da error, no hay plan.
 */
export async function tieneDeep(
  supabase: ReturnType<typeof createServerClient>,
  userId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from("accesos")
    .select("tipo")
    .eq("user_id", userId)
    .eq("tipo", "deep")
    .maybeSingle();
  return !error && !!data;
}
