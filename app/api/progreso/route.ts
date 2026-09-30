import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { claveHilo } from "@/lib/hilo";
import { esAcceso } from "@/lib/materias";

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

/** Cuántos fallos pendientes se listan. Es una cola de revancha, no un archivo. */
const TECHO_FALLADOS = 60;

/**
 * Cuántos días de detalle por tema se devuelven.
 *
 * Eran ocho, que bastaban cuando el plan solo miraba su propia semana. La
 * rejilla del bloque mira de dos semanas atrás a tres adelante, así que las
 * pasadas necesitan veintiún días de historia; cuarenta y cinco deja margen sin
 * que la respuesta crezca de verdad —son días con actividad, no días de
 * calendario, y el alumno más constante practica uno al día—.
 */
const DIAS_POR_TEMA = 45;

export async function GET(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  /* ── LOS FALLOS PENDIENTES ───────────────────────────────────────────────
     Con `?fallados=1`, igual que `/api/hilos?pregunta=`: la misma ruta con un
     parámetro, en vez de una ruta nueva para leer la misma tabla.

     PENDIENTE quiere decir que el ÚLTIMO intento de ese reactivo falló. No
     «alguna vez lo fallaste»: un caso que fallaste en septiembre y acertaste
     ayer no tiene ninguna revancha pendiente, y dejarlo en la lista convierte
     la pantalla en un reproche en vez de en una cola de trabajo.

     Se resuelve leyendo los intentos CON DETALLE del más nuevo al más viejo y
     quedándose con la primera aparición de cada llave: la primera que sale es
     por definición la más reciente. */
  if (req.nextUrl.searchParams.get("fallados")) {
    const { data, error } = await supabase
      .from("intentos")
      .select("clave, pregunta, tema, acierto, eligio, correcta, porque, creado_en")
      .eq("user_id", user.id)
      .not("clave", "is", null)
      .order("creado_en", { ascending: false })
      .limit(TECHO);
    if (error) {
      return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });
    }
    const vistos = new Set<string>();
    const fallados = [];
    for (const f of data ?? []) {
      if (vistos.has(f.clave)) continue;
      vistos.add(f.clave);
      if (!f.acierto) fallados.push(f);
      if (fallados.length >= TECHO_FALLADOS) break;
    }
    return NextResponse.json({ fallados });
  }

  /* ── EL FILTRO POR MATERIA ───────────────────────────────────────────────
     Con `?materia=patologia` el agregado sale de esa materia sola. Sin el
     parámetro salen todas juntas, que es lo que devolvía esta ruta cuando solo
     había una y es lo que siguen esperando las pantallas que no lo mandan.

     Un valor que no sea una materia conocida se IGNORA en vez de rebotar con
     un 400: el que pregunta es el panel de Progreso, y dejarlo sin datos por
     un parámetro mal escrito le pinta al alumno un dominio de cero. Con el
     filtro fuera ve de más, no de menos. */
  const pedida = req.nextUrl.searchParams.get("materia");
  const materia = esAcceso(pedida) ? pedida : null;

  let consulta = supabase
    .from("intentos")
    .select("tema, acierto, dia, cuenta_dominio")
    .eq("user_id", user.id);
  if (materia) consulta = consulta.eq("materia", materia);

  const { data, error } = await consulta
    .order("creado_en", { ascending: false })
    .limit(TECHO);

  if (error) {
    // Falla legible: el front sigue con su copia local en vez de quedarse mudo.
    return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });
  }

  const temas: Record<string, { intentos: number; aciertos: number }> = {};
  const dias: Record<string, { intentos: number; aciertos: number }> = {};
  /* POR DÍA **Y** TEMA. Es lo que el plan semanal necesita para llenar sus
     palomitas: «10 casos de antiarrítmicos» solo se puede dar por hecha si se
     sabe cuántos reactivos de ESE tema se resolvieron ESE día, y ni `temas`
     —que son totales— ni `dias` —que no distinguen tema— lo dicen.

     No cuesta una consulta más: las mismas filas que ya se están recorriendo
     traen `tema` y `dia`. Se recorta al final a los últimos días, que es todo
     lo que el plan mira. */
  const porDia: Record<string, Record<string, { intentos: number; aciertos: number }>> = {};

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

      // El plan mide trabajo resuelto, así que aquí NO entran las flashcards:
      // ya quedaron fuera arriba, con el resto de lo que no cuenta al dominio.
      const pt = ((porDia[f.dia] ??= {})[f.tema] ??= { intentos: 0, aciertos: 0 });
      pt.intentos++;
      if (f.acierto) pt.aciertos++;
    }
  }

  /* Solo los últimos días. La clave es `YYYY-MM-DD`, así que ordenarla como
     texto la ordena como fecha, y el plan nunca mira más atrás que hoy. */
  const recientes = Object.keys(porDia).sort().slice(-DIAS_POR_TEMA);
  const porDiaRecorte = Object.fromEntries(recientes.map((d) => [d, porDia[d]]));

  return NextResponse.json(
    { temas, dias, porDia: porDiaRecorte, total: data?.length ?? 0, techo: TECHO },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

type Entrada = {
  tema?: unknown; materia?: unknown; acierto?: unknown; dia?: unknown; importado?: unknown; cuentaDominio?: unknown;
  detalle?: { pregunta?: unknown; eligio?: unknown; correcta?: unknown; porque?: unknown };
};

/** Topes del detalle. Una viñeta clínica es larga; su explicación, también. */
const MAX_PREGUNTA = 2000;
const MAX_OPCION = 500;
const MAX_PORQUE = 2000;

/**
 * Saca el detalle por reactivo de una entrada de la cola, ya recortado.
 *
 * Devuelve las cinco columnas en nulo cuando no viene detalle: así una entrada
 * antigua de la cola —guardada antes de que estas columnas existieran— se
 * inserta igual que siempre en vez de reventar el lote entero.
 */
function detalleDe(x: Entrada) {
  const d = x.detalle;
  const pregunta = typeof d?.pregunta === "string" ? d.pregunta.trim() : "";
  if (!pregunta) return { clave: null, pregunta: null, eligio: null, correcta: null, porque: null };
  const texto = (v: unknown, max: number) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
  return {
    clave: claveHilo(pregunta),
    pregunta: pregunta.slice(0, MAX_PREGUNTA),
    eligio: texto(d?.eligio, MAX_OPCION),
    correcta: texto(d?.correcta, MAX_OPCION),
    porque: texto(d?.porque, MAX_PORQUE),
  };
}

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
      /* DE QUÉ MATERIA ES EL REACTIVO. Lo que no diga materia cuenta como
         Farmacología, igual que el default de la columna: una cola local
         guardada antes de que este campo existiera se sube tal cual, y todo
         lo que hay ahí dentro es de Farmacología porque no había otra cosa.
         Un valor desconocido cae en el mismo sitio en vez de tumbar el lote
         entero contra el `check` de la tabla — el alumno perdería la sesión
         de práctica que acaba de hacer. */
      materia: esAcceso(x.materia) ? x.materia : "farmacologia",
      acierto: !!x.acierto,
      // Solo se acepta una fecha con forma de fecha; cualquier otra cosa va nula.
      dia: typeof x.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.dia) ? x.dia : null,
      // Solo `false` explícito lo saca del dominio: cualquier otra cosa —una
      // entrada vieja de la cola, un cliente que no manda el campo— cuenta,
      // que es el comportamiento que había antes de existir esta columna.
      cuenta_dominio: x.cuentaDominio !== false,
      importado: !!x.importado,
      /* EL DETALLE DEL REACTIVO, cuando quien lo registró lo conoce.
         La llave la calcula el SERVIDOR y no el navegador: `claveHilo` usa
         `crypto` de node, y tener dos implementaciones del mismo md5 es tener
         dos que algún día dejan de coincidir. Es además la misma llave que ya
         usa `hilos_ia`, así que un reactivo se llama igual en las dos tablas. */
      ...detalleDe(x),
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
