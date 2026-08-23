import type { createServerClient } from "@/lib/supabase/server";

/**
 * La memoria de la IA: lo que sabe antes de que el alumno pregunte.
 *
 * Son dos cosas distintas y se arman aparte a propósito:
 *
 * - **Las reglas de la casa** son criterio docente de Sairam, iguales para
 *   todos, editables desde /admin/reglas sin desplegar. Nacieron de un reclamo
 *   real: la IA contestó con `C1V1 = C2V2` y el alumno quedó peor que antes.
 * - **El historial del alumno** es de una persona y cambia cada respuesta.
 *
 * Si algo falla, se devuelve lo que sí se pudo armar. Una explicación sin
 * memoria sigue sirviendo; una explicación que no llega, no.
 */

type Cliente = ReturnType<typeof createServerClient>;

/** Cuántos temas flojos se le cuentan a la IA. Más que esto es ruido. */
const TEMAS_EN_CONTEXTO = 3;

/** Las reglas activas, en orden. Vacío si no hay o si la consulta falla. */
async function reglasDeLaCasa(sb: Cliente): Promise<string[]> {
  const { data, error } = await sb
    .from("reglas_ia")
    .select("regla")
    .eq("activa", true)
    .order("orden", { ascending: true })
    .order("id", { ascending: true });
  if (error) {
    // Sin `console.error` esto se vuelve invisible: la IA seguiría contestando,
    // solo que sin obedecer nada, y desde fuera se ve igual de sana. Ese
    // silencio es exactamente lo que dejó una llave muerta nueve días.
    console.error("[memoria] reglas_ia:", error.message);
    return [];
  }
  return (data ?? []).map((r) => r.regla);
}

/**
 * Cómo va el alumno: el tema del reactivo primero, y luego lo más flojo.
 *
 * El tema actual va aparte aunque también salga en la lista: es el que la IA
 * tiene enfrente, y es la diferencia entre «esto se te ha atorado antes» y un
 * dato suelto que no usa.
 */
async function historial(sb: Cliente, temaActual?: string): Promise<string[]> {
  const { data, error } = await sb.rpc("resumen_alumno", { p_minimo: 4 });
  if (error) {
    console.error("[memoria] resumen_alumno:", error.message);
    return [];
  }
  const filas = (data ?? []) as { tema: string; intentos: number; aciertos: number }[];
  if (!filas.length) return [];

  const pct = (f: { intentos: number; aciertos: number }) =>
    Math.round((f.aciertos / f.intentos) * 100);

  const lineas: string[] = [];
  const suyo = temaActual ? filas.find((f) => f.tema === temaActual) : undefined;
  if (suyo) {
    lineas.push(`En «${suyo.tema}» lleva ${pct(suyo)}% (${suyo.aciertos} de ${suyo.intentos}).`);
  }
  // La RPC ya viene del más flojo al más dominado.
  const flojos = filas.filter((f) => f !== suyo && pct(f) < 70).slice(0, TEMAS_EN_CONTEXTO);
  if (flojos.length) {
    lineas.push(
      "Donde más falla: " + flojos.map((f) => `${f.tema} (${pct(f)}%)`).join(", ") + "."
    );
  }
  return lineas;
}

/**
 * El bloque que se le agrega al prompt de sistema. Cadena vacía si no hay nada
 * que decir — así el prompt no se llena de encabezados huecos.
 */
export async function memoria(sb: Cliente, temaActual?: string): Promise<string> {
  const [reglas, alumno] = await Promise.all([reglasDeLaCasa(sb), historial(sb, temaActual)]);

  const bloques: string[] = [];
  if (reglas.length) {
    bloques.push(
      ["ASÍ SE EXPLICA EN S.AI LAB (lo escribió el profesor; manda sobre cualquier otra cosa):",
       ...reglas.map((r) => `- ${r}`)].join("\n")
    );
  }
  if (alumno.length) {
    bloques.push(
      ["CÓMO VA ESTE ALUMNO:",
       ...alumno.map((l) => `- ${l}`),
       "- Úsalo solo si de verdad conecta con lo que falló ahorita. Si no viene al caso, ignóralo: recitarle sus números no le explica nada.",
      ].join("\n")
    );
  }
  return bloques.join("\n\n");
}
