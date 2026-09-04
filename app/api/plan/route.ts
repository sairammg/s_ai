import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * EL PLAN DE LA SEMANA, en la cuenta.
 *
 * GET    ?dias=a,b,…   las tareas de esos días. Solo lee.
 * PUT                  reconcilia: agenda lo que falte y devuelve la semana.
 * POST                 una tarea nueva. Las que manda el cliente son SIEMPRE
 *                      del alumno: `auto` no se acepta del cuerpo.
 * PATCH                palomear o mover de día.
 * DELETE ?dias=…       archiva las hechas de esos días.
 *
 * El `user_id` sale de la sesión, nunca del cuerpo.
 *
 * ── Por qué el cliente manda los días y no un número de semana ────────────
 *
 * La semana del alumno depende de SU reloj. El servidor va en UTC, así que un
 * viernes a las siete de la tarde en Monterrey ya es sábado aquí y la «semana
 * actual» del servidor no sería la suya. Es el mismo motivo por el que
 * `intentos` recibe el día ya hecho desde el navegador.
 */

/** Techo de tareas por consulta. Siete días a seis tareas es de sobra. */
const TECHO = 200;

const TIPOS = new Set(["casos", "nota", "repaso", "diagnostico", "juego"]);
const ES_DIA = /^\d{4}-\d{2}-\d{2}$/;
const COLUMNAS = "id, dia, tipo, titulo, tema, minutos, auto, hecha, archivada, origen";

type TareaNueva = {
  dia: string;
  tipo: string;
  titulo: string;
  tema: string | null;
  minutos: number;
  auto: boolean;
  origen: string | null;
};

/**
 * Valida lo que el cliente pide agendar.
 *
 * Se calcula en el CLIENTE porque depende de dos cosas que solo él tiene: el
 * dominio ya cargado y su reloj. Aquí se trata como si viniera de un
 * desconocido, que es lo que es: `auto` se fuerza a `true` y el tipo tiene que
 * ser uno de los cinco.
 */
function aAgendar(lista: unknown): TareaNueva[] {
  if (!Array.isArray(lista)) return [];
  return lista.flatMap((x) => {
    const t = x as Partial<TareaNueva>;
    if (typeof t?.dia !== "string" || !ES_DIA.test(t.dia)) return [];
    if (typeof t?.titulo !== "string" || !t.titulo.trim()) return [];
    return [{
      dia: t.dia,
      tipo: TIPOS.has(String(t.tipo)) ? String(t.tipo) : "casos",
      titulo: t.titulo.trim().slice(0, 200),
      tema: typeof t.tema === "string" && t.tema.trim() ? t.tema.trim().slice(0, 120) : null,
      minutos: Number.isFinite(t.minutos) ? Math.min(180, Math.max(1, Math.round(Number(t.minutos)))) : 10,
      auto: true,
      origen: typeof t.origen === "string" && t.origen.trim() ? t.origen.trim().slice(0, 64) : null,
    }];
  });
}

export async function GET(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const dias = (req.nextUrl.searchParams.get("dias") ?? "").split(",").filter((d) => ES_DIA.test(d));
  if (!dias.length) return NextResponse.json({ error: "sin_dias" }, { status: 400 });

  const { data, error } = await supabase
    .from("plan_tareas")
    .select(COLUMNAS)
    .eq("user_id", user.id)
    .eq("archivada", false)
    .in("dia", dias)
    .order("dia", { ascending: true })
    .order("id", { ascending: true })
    .limit(TECHO);

  if (error) return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });
  return NextResponse.json({ tareas: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

/**
 * RECONCILIAR: agenda lo que falte y devuelve la semana ya completa.
 *
 * Va en PUT y no en el GET, que es donde estaba y estaba mal por dos razones
 * distintas: un GET no debería escribir nada, y el cuerpo viajaba como JSON
 * dentro de la URL —337 caracteres con UN repaso, y una semana con veinte más
 * el material se sale de lo que cualquier proxy garantiza—.
 *
 * PUT y no POST porque es idempotente por definición: correrlo dos veces deja
 * la misma semana, y eso es justamente lo que hay que poder prometer.
 *
 * Agenda dos cosas: los repasos de cada fallo pendiente —a dos días y a la
 * semana, la mecánica que el pie del panel promete— y un bloque de material
 * donde no lo haya.
 */
export async function PUT(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let c: { dias?: unknown; agendar?: unknown };
  try { c = await req.json(); } catch { return NextResponse.json({ error: "json_invalido" }, { status: 400 }); }

  const dias = (Array.isArray(c?.dias) ? c.dias : []).filter(
    (d): d is string => typeof d === "string" && ES_DIA.test(d),
  );
  if (!dias.length) return NextResponse.json({ error: "sin_dias" }, { status: 400 });

  const nuevas = aAgendar(c?.agendar).slice(0, TECHO);
  const filas = nuevas.map((t) => ({ ...t, user_id: user.id }));
  const conOrigen = filas.filter((f) => f.origen);
  const sinOrigen = filas.filter((f) => !f.origen);

  /* Los repasos llevan origen y por tanto llave única: se pueden reintentar
     cuantas veces haga falta y la semana no crece. */
  if (conOrigen.length) {
    const { error } = await supabase
      .from("plan_tareas")
      .upsert(conOrigen, { onConflict: "user_id,origen,dia", ignoreDuplicates: true });
    if (error) return NextResponse.json({ error: "repasos", detalle: error.message }, { status: 500 });
  }

  /* El material NO tiene llave única —dos bloques de casos el mismo día son
     legítimos si el alumno los quiere—, así que el candado lo pone el servidor:
     se descarta el día que ya tenga una tarea del sistema sin origen. El cliente
     ya filtra, pero es él quien decide qué mandar y no puede ser la única
     defensa contra un plan que crece solo. */
  if (sinOrigen.length) {
    const { data: yaHay, error: e1 } = await supabase
      .from("plan_tareas")
      .select("dia")
      .eq("user_id", user.id)
      .eq("auto", true)
      .is("origen", null)
      .in("dia", sinOrigen.map((f) => f.dia));
    if (e1) return NextResponse.json({ error: "material", detalle: e1.message }, { status: 500 });

    const ocupados = new Set((yaHay ?? []).map((f) => f.dia));
    const libres = sinOrigen.filter((f) => !ocupados.has(f.dia));
    if (libres.length) {
      const { error } = await supabase.from("plan_tareas").insert(libres);
      if (error) return NextResponse.json({ error: "material", detalle: error.message }, { status: 500 });
    }
  }

  const { data, error } = await supabase
    .from("plan_tareas")
    .select(COLUMNAS)
    .eq("user_id", user.id)
    .eq("archivada", false)
    .in("dia", dias)
    .order("dia", { ascending: true })
    .order("id", { ascending: true })
    .limit(TECHO);

  if (error) return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });
  return NextResponse.json({ tareas: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let c: Partial<TareaNueva>;
  try { c = await req.json(); } catch { return NextResponse.json({ error: "json_invalido" }, { status: 400 }); }

  const titulo = typeof c?.titulo === "string" ? c.titulo.trim() : "";
  if (!titulo) return NextResponse.json({ error: "sin_titulo" }, { status: 400 });
  if (typeof c?.dia !== "string" || !ES_DIA.test(c.dia)) {
    return NextResponse.json({ error: "dia_invalido" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("plan_tareas")
    .insert({
      user_id: user.id,
      dia: c.dia,
      tipo: TIPOS.has(String(c.tipo)) ? String(c.tipo) : "casos",
      titulo: titulo.slice(0, 200),
      tema: typeof c.tema === "string" && c.tema.trim() ? c.tema.trim().slice(0, 120) : null,
      minutos: Number.isFinite(c.minutos) ? Math.min(180, Math.max(1, Math.round(Number(c.minutos)))) : 10,
      /* NUNCA del cuerpo. Una tarea que llega por aquí la escribió el alumno, y
         `auto` es lo que decide si el sistema puede moverla: aceptarlo del
         cliente dejaría que una tarea suya se reacomodara sola, que es
         exactamente lo que el panel promete que no pasa. */
      auto: false,
      origen: null,
    })
    .select(COLUMNAS)
    .single();

  if (error) return NextResponse.json({ error: "insercion", detalle: error.message }, { status: 500 });
  return NextResponse.json({ tarea: data });
}

export async function PATCH(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let c: { id?: unknown; hecha?: unknown; dia?: unknown };
  try { c = await req.json(); } catch { return NextResponse.json({ error: "json_invalido" }, { status: 400 }); }

  const id = Number(c?.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "id_invalido" }, { status: 400 });

  const cambios: Record<string, unknown> = {};
  if (typeof c.hecha === "boolean") {
    cambios.hecha = c.hecha;
    // Se guarda CUÁNDO y no solo que sí: es lo que permite más adelante decir
    // «lo hiciste el martes» sin adivinarlo por la fecha de la tarea.
    cambios.hecha_en = c.hecha ? new Date().toISOString() : null;
  }
  if (typeof c.dia === "string" && ES_DIA.test(c.dia)) cambios.dia = c.dia;
  if (!Object.keys(cambios).length) return NextResponse.json({ error: "sin_cambios" }, { status: 400 });

  const { error } = await supabase
    .from("plan_tareas")
    .update(cambios)
    .eq("id", id)
    // La RLS ya lo impide; el filtro explícito hace que un id ajeno devuelva
    // «no pasó nada» en vez de depender solo de la política.
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: "actualizacion", detalle: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/**
 * Archiva las hechas. No las BORRA: una tarea archivada es el registro de lo
 * que el alumno hizo, y tirarlo al limpiar la semana sería perder su historial
 * para ganar una consulta más simple.
 */
export async function DELETE(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const dias = (req.nextUrl.searchParams.get("dias") ?? "").split(",").filter((d) => ES_DIA.test(d));
  if (!dias.length) return NextResponse.json({ error: "sin_dias" }, { status: 400 });

  const { data, error } = await supabase
    .from("plan_tareas")
    .update({ archivada: true })
    .eq("user_id", user.id)
    .eq("hecha", true)
    .eq("archivada", false)
    .in("dia", dias)
    .select("id");

  if (error) return NextResponse.json({ error: "archivado", detalle: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, archivadas: data?.length ?? 0 });
}
