import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * El perfil con el que cada alumno configura su asistente.
 *
 * `GET` devuelve `perfil: null` cuando nunca lo ha contestado — eso es lo que
 * usa la app para lanzarle el cuestionario la primera vez. Un perfil vacío
 * pero existente NO es lo mismo: significa que ya pasó por ahí y prefirió no
 * decir nada, y volvérselo a poner enfrente sería no haber escuchado.
 */

const ESTILOS = ["analogia", "contraste", "literal", "regla"] as const;
const LARGOS = ["corto", "normal", "amplio"] as const;
/** Lo que se puede atorar. Se valida contra esta lista para que un cliente
 *  modificado no meta texto libre en un campo que va al prompt. */
const ATORAS = ["calculos", "mecanismos", "nombres", "adversos", "casos"] as const;

const LIMITE_NOMBRE = 40;
const LIMITE_TUTOR = 40;
const LIMITE_NOTAS = 400;

/**
 * `tutor` es una columna nueva (`supabase/perfil_ia_tutor.sql`).
 *
 * Mientras esa migración no se corra en producción, pedirla haría fallar la
 * consulta entera y la app leería «este alumno no tiene perfil»: le lanzaría
 * el cuestionario de alta a TODO el mundo, incluidos los que ya lo
 * contestaron. Por eso hay dos listas y un reintento — se pide la buena, y si
 * la base todavía no la tiene, se cae a la de siempre y queda anotado.
 *
 * Cuando la migración esté corrida en todos lados, esto se borra y se queda
 * solo `CAMPOS`.
 */
const CAMPOS = "nombre, tutor, atora, estilo, largo, notas";
const CAMPOS_SIN_TUTOR = "nombre, atora, estilo, largo, notas";

/** ¿El error es «esa columna no existe» y no otra cosa? */
function faltaLaColumna(mensaje: string) {
  return /tutor/i.test(mensaje) && /(column|columna|schema cache)/i.test(mensaje);
}

export async function GET() {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const leer = (campos: string) =>
    sb.from("perfil_ia").select(campos).eq("user_id", user.id).maybeSingle();

  let { data, error } = await leer(CAMPOS);
  if (error && faltaLaColumna(error.message)) {
    console.warn("[perfil-ia] falta la columna `tutor`; corre supabase/perfil_ia_tutor.sql");
    ({ data, error } = await leer(CAMPOS_SIN_TUTOR));
  }
  if (error) {
    console.error("[perfil-ia] select:", error.message);
    return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  }
  return NextResponse.json({ perfil: data ?? null });
}

export async function PUT(req: NextRequest) {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let c: {
    nombre?: string; tutor?: string; atora?: string[];
    estilo?: string; largo?: string; notas?: string;
  };
  try { c = await req.json(); } catch {
    return NextResponse.json({ error: "json", mensaje: "Petición mal formada." }, { status: 400 });
  }

  // Todo se recorta y se valida aquí y no en el navegador: esto se va derechito
  // al prompt de la IA, y un campo sin tope es una forma barata de inyectarle
  // instrucciones o de inflar la factura de tokens.
  const limpio = (s: unknown, n: number) =>
    typeof s === "string" ? s.trim().slice(0, n) || null : null;

  const fila = {
    user_id: user.id,
    nombre: limpio(c.nombre, LIMITE_NOMBRE),
    // El nombre del tutor lo escribe el alumno y termina en el prompt, así que
    // se recorta igual que todo lo demás. Va aparte de `fila` más abajo por lo
    // de la migración pendiente.
    atora: Array.isArray(c.atora)
      ? [...new Set(c.atora.filter((a): a is typeof ATORAS[number] =>
          (ATORAS as readonly string[]).includes(a)))]
      : [],
    estilo: (ESTILOS as readonly string[]).includes(c.estilo ?? "") ? c.estilo : null,
    largo: (LARGOS as readonly string[]).includes(c.largo ?? "") ? c.largo : null,
    notas: limpio(c.notas, LIMITE_NOTAS),
    actualizado_en: new Date().toISOString(),
  };

  const tutor = limpio(c.tutor, LIMITE_TUTOR);

  const guardar = (f: Record<string, unknown>, campos: string) =>
    sb.from("perfil_ia").upsert(f, { onConflict: "user_id" }).select(campos).single();

  let { data, error } = await guardar({ ...fila, tutor }, CAMPOS);
  if (error && faltaLaColumna(error.message)) {
    // Se guarda todo lo demás. Perder el nombre del tutor es una molestia;
    // perder el alta entera de un alumno a tres semanas del parcial, no.
    console.warn("[perfil-ia] falta la columna `tutor`; corre supabase/perfil_ia_tutor.sql");
    ({ data, error } = await guardar(fila, CAMPOS_SIN_TUTOR));
  }
  if (error) {
    console.error("[perfil-ia] upsert:", error.message);
    return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  }
  return NextResponse.json({ perfil: data });
}
