import type { createServerClient } from "@/lib/supabase/server";
import { abre, TODAS, type Acceso } from "@/lib/materias";

/**
 * QUÉ TIENE ABIERTO ESTE ALUMNO, en una sola consulta.
 *
 * Se lee `accesos` en el servidor, con la sesión del propio alumno y bajo RLS,
 * igual que hace `/api/contenido` para el muro del banco. Nunca se confía en
 * lo que diga el navegador: un plan es lo que dice la base.
 *
 * Devuelve las materias tal como están guardadas, incluido el comodín `todas`.
 * Quien pregunte por una materia concreta usa `tieneDeep`, que ya sabe que el
 * comodín también cuenta.
 *
 * **Falla cerrado**: si la consulta da error, el conjunto va vacío y no hay
 * plan. Es la misma regla que el muro del banco — un fallo de red nunca
 * regala contenido.
 */
export async function accesosDe(
  supabase: ReturnType<typeof createServerClient>,
  userId: string
): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("accesos")
    .select("materia")
    .eq("user_id", userId)
    .eq("tipo", "deep");

  if (!error && data) {
    return new Set(data.map((a: { materia: string | null }) => a.materia ?? "todas"));
  }

  /*
   * ── EL ORDEN DEL DESPLIEGUE, QUE NO SE PUEDE GARANTIZAR ──────────────────
   *
   * `accesos.materia` la crea `supabase/materias.sql`, y ese archivo lo corre
   * una persona a mano en el editor de Supabase. Si el contenedor sube antes
   * —y Coolify despliega en cuanto hay push, así que es el caso normal— esta
   * consulta falla con 42703, «column does not exist».
   *
   * Fallar cerrado ahí sería catastrófico y silencioso: todo el que pagó se
   * queda sin banco al mismo tiempo, la app se lo enseña como muro, y desde
   * fuera parece que se cayó el pago y no que falta una migración.
   *
   * Así que ESTE error concreto, y solo este, se reintenta como se preguntaba
   * antes: un renglón `deep` cualquiera vale por el semestre completo, que es
   * exactamente lo que significaba cuando la columna no existía. No regala
   * nada —quien no tiene renglón sigue sin tener nada— y se apaga solo en
   * cuanto la migración corra.
   *
   * Cualquier otro error sí falla cerrado, como siempre.
   */
  if (error?.code !== "42703") return new Set();

  const { data: viejos, error: error2 } = await supabase
    .from("accesos")
    .select("tipo")
    .eq("user_id", userId)
    .eq("tipo", "deep");
  if (error2 || !viejos?.length) return new Set();
  return new Set([TODAS]);
}

/**
 * ¿El alumno tiene plan de pago para esa materia? Es el candado de las rutas
 * de IA y del banco.
 *
 * El parámetro trae `"farmacologia"` por defecto y no es pereza: las tres
 * rutas de IA, los simulacros y el banco eran de Farmacología cuando era la
 * única materia, y siguen siéndolo. El día que una de ellas sirva a otra,
 * lo que tiene que cambiar es esa llamada —diciendo cuál—, no este archivo.
 */
export async function tieneDeep(
  supabase: ReturnType<typeof createServerClient>,
  userId: string,
  materia: Acceso = "farmacologia"
): Promise<boolean> {
  return abre(await accesosDe(supabase, userId), materia);
}
