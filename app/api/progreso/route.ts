import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * El progreso del alumno, en su cuenta.
 *
 * GET  → agregados por tema y por día, listos para pintar.
 * POST → uno o varios intentos. El cliente manda el día en hora local; el
 *        servidor no lo deduce, porque su reloj está en UTC y practicar a las
 *        siete de la noche en Monterrey caería en el día siguiente.
 *
 * El `user_id` sale siempre de la sesión, nunca del cuerpo: si viniera del
 * cliente, cualquiera podría escribir en el avance de otro.
 */

/** Techo de filas por consulta. 26 días a 50 reactivos son 1 300. */
const TECHO = 5000;

type Fila = { tema: string; acierto: boolean; dia: string | null; cuenta_dominio: boolean };

export async function GET() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const { data, error } = await supabase
    .from("intentos")
    .select("tema, acierto, dia, cuenta_dominio")
    .eq("user_id", user.id)
    .order("creado_en", { ascending: false })
    .limit(TECHO);

  if (error) {
    // Falla legible: el front sigue con su copia local en vez de quedarse mudo.
    return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });
  }

  const temas: Record<string, { intentos: number; aciertos: number }> = {};
  const dias: Record<string, { intentos: number; aciertos: number }> = {};

  for (const f of (data ?? []) as Fila[]) {
    // Las flashcards son autoevaluación: cuentan para el día, no para el
    // dominio. Un dominio alimentado por «yo creo que sí me la sabía»
    // contradice el pie de página de la propia app.
    if (f.cuenta_dominio === false) {
      if (f.dia) {
        const d = (dias[f.dia] ??= { intentos: 0, aciertos: 0 });
        d.intentos++;
        if (f.acierto) d.aciertos++;
      }
      continue;
    }

    const t = (temas[f.tema] ??= { intentos: 0, aciertos: 0 });
    t.intentos++;
    if (f.acierto) t.aciertos++;

    // Sin día es histórico importado: cuenta para el dominio, no para el
    // calendario. Inventarle una fecha sería dibujar días que nadie estudió.
    if (f.dia) {
      const d = (dias[f.dia] ??= { intentos: 0, aciertos: 0 });
      d.intentos++;
      if (f.acierto) d.aciertos++;
    }
  }

  return NextResponse.json(
    { temas, dias, total: data?.length ?? 0, techo: TECHO },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

type Entrada = { tema?: unknown; acierto?: unknown; dia?: unknown; importado?: unknown; cuentaDominio?: unknown };

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let cuerpo: { intentos?: Entrada[] };
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "json_invalido" }, { status: 400 });
  }

  const crudos = Array.isArray(cuerpo?.intentos) ? cuerpo.intentos : [];
  if (!crudos.length) return NextResponse.json({ error: "sin_intentos" }, { status: 400 });
  if (crudos.length > 500) return NextResponse.json({ error: "demasiados" }, { status: 413 });

  const filas = crudos
    .filter((x) => typeof x?.tema === "string" && (x.tema as string).trim())
    .map((x) => ({
      user_id: user.id,
      tema: String(x.tema).slice(0, 120),
      acierto: !!x.acierto,
      // Solo se acepta una fecha con forma de fecha; cualquier otra cosa va nula.
      dia: typeof x.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.dia) ? x.dia : null,
      // Solo `false` explícito lo saca del dominio: cualquier otra cosa —una
      // entrada vieja de la cola, un cliente que no manda el campo— cuenta,
      // que es el comportamiento que había antes de existir esta columna.
      cuenta_dominio: x.cuentaDominio !== false,
      importado: !!x.importado,
    }));

  if (!filas.length) return NextResponse.json({ error: "sin_intentos" }, { status: 400 });

  const { error } = await supabase.from("intentos").insert(filas);
  if (error) {
    return NextResponse.json({ error: "insercion", detalle: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, guardados: filas.length });
}

/** Borra el avance del alumno. Solo el suyo: la RLS no deja tocar otro. */
export async function DELETE() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const { error } = await supabase.from("intentos").delete().eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "borrado" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
