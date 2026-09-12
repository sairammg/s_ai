import { NextResponse } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { createServerClient } from "@/lib/supabase/server";
import { tieneDeep } from "@/lib/acceso-servidor";
import {
  ERROR_PLAN_FREE,
  MINUTOS_SIMULACRO,
  type OpcionSimulacro,
  type ReactivoSimulacro,
  type SimulacroCompleto,
  type SimulacroResumen,
} from "@/lib/simulacros";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * LOS EXÁMENES SIMULACROS —completos, con tiempo—, DETRÁS DEL MURO.
 *
 *   GET /api/simulacros        el índice: qué exámenes hay, cuántos reactivos
 *                              trae cada uno y si el plan los abre. Lo recibe
 *                              cualquiera con sesión —el free tiene que ver
 *                              qué se está perdiendo—, pero sin un solo
 *                              reactivo dentro.
 *   GET /api/simulacros?n=7    el examen 7 entero. Exige plan de pago; sin él,
 *                              402 `plan_free`, igual que las rutas de IA.
 *
 * ── El archivo ─────────────────────────────────────────────────────────────
 *
 * `data/simulacros.json` trae veinte exámenes. Cada pregunta y cada problema
 * puede venir de DOS formas, y se pueden mezclar en el mismo examen:
 *
 *   ESCRITO A MANO   `{ tema, parcial?, vineta, q, opts: [{ t, ok?, why? }] }`
 *                    y el problema `{ tema, parcial?, vineta, incisos: [{ q, opts }] }`.
 *                    Es la forma en que Sairam mete su contenido. Formato
 *                    completo en `docs/simulacros-formato.md`.
 *
 *   REFERENCIA       `{ i, h }` sobre `CASOS_TEORIA` (pregunta) o `CASOS`
 *                    (problema, con `incisos: [0, 1, 2]`). Es lo que escribe
 *                    `scripts/generar-simulacros.mjs`; `h` es el hash de la
 *                    pregunta y si no coincide con el banco el reactivo se
 *                    descarta y se anota en el log, en vez de servir una
 *                    pregunta con la clave de otra.
 *
 * Un examen sin reactivos se lista igual —con `reactivos: 0`— para que el
 * índice enseñe los veinte huecos y la pantalla diga «todavía sin contenido».
 *
 * Falla cerrado: si Supabase no responde, no hay plan y no hay examen.
 */

type Opcion = OpcionSimulacro;
type Inciso = { q: string; opts: Opcion[] };
type Ref = { i: number; h: string };
type RefProblema = Ref & { incisos?: number[] };
type Ficha = { rasgo: string; uso: string; ojo: string };
type PreguntaMano = {
  tema: string; subtema?: string; parcial?: string; vineta?: string; q: string; opts: Opcion[];
  farmaco?: string; familia?: string; ficha?: Ficha;
  concepto?: string; relacionados?: { farmaco: string; familia: string }[];
};
type ProblemaMano = { tema: string; subtema?: string; parcial?: string; vineta?: string; incisos: Inciso[] };
type Examen = {
  n: number;
  nombre?: string;
  /** De qué parcial es («1P», «2P», «3P»). Sin él, del primero. */
  parcial?: string;
  semilla?: number;
  minutos?: number;
  preguntas?: (Ref | PreguntaMano)[];
  problemas?: (RefProblema | ProblemaMano)[];
};
type Archivo = { examenes: Examen[] };

type CasoBanco = { tema: string; parcial?: string; vineta: string; incisos: Inciso[] };
type TablaFamilia = SimulacroCompleto["familias"][string];

let CACHE: { archivo: Archivo; teoria: CasoBanco[]; lab: CasoBanco[]; familias: Record<string, TablaFamilia> } | null = null;

function cargar() {
  if (!CACHE) {
    const raiz = process.cwd();
    const archivo = JSON.parse(readFileSync(join(raiz, "data", "simulacros.json"), "utf8")) as Archivo;
    const banco = JSON.parse(readFileSync(join(raiz, "data", "contenido.json"), "utf8"));
    /* Las tablas por familia del Farmadle: la ventana emergente del fármaco
       es la misma que la del juego. Sin el catálogo, el examen sale igual y
       la ventana solo enseña la ficha. */
    let familias: Record<string, TablaFamilia> = {};
    try {
      const cat = JSON.parse(readFileSync(join(raiz, "data", "farmadle-catalogo.json"), "utf8"));
      if (cat?.familias_tabla && typeof cat.familias_tabla === "object") familias = cat.familias_tabla;
    } catch {}
    CACHE = {
      archivo: { examenes: Array.isArray(archivo?.examenes) ? archivo.examenes : [] },
      teoria: Array.isArray(banco.CASOS_TEORIA) ? banco.CASOS_TEORIA : [],
      lab: Array.isArray(banco.CASOS) ? banco.CASOS : [],
      familias,
    };
  }
  return CACHE;
}

/** El mismo hash del generador: md5 con espacios normalizados, diez caracteres. */
const hash = (texto: string) =>
  createHash("md5").update(String(texto).trim().replace(/\s+/g, " ")).digest("hex").slice(0, 10);

const esRef = (x: unknown): x is Ref =>
  !!x && typeof x === "object" && typeof (x as Ref).i === "number";

/** Una opción válida tiene texto; `ok` solo viaja cuando es verdadero. */
function limpiar(o: Opcion): Opcion | null {
  if (!o || typeof o.t !== "string" || !o.t.trim()) return null;
  return o.ok ? { t: o.t, ok: true, why: o.why } : { t: o.t, why: o.why };
}

function opciones(opts: unknown): Opcion[] | null {
  if (!Array.isArray(opts)) return null;
  const limpias = opts.map(limpiar).filter((o): o is Opcion => !!o);
  /* Sin una correcta no hay reactivo: se calificaría siempre como fallo. */
  if (limpias.length < 2 || !limpias.some((o) => o.ok)) return null;
  return limpias;
}

/** Las preguntas de un examen, ya resueltas y con lo inválido fuera. */
function preguntasDe(e: Examen, teoria: CasoBanco[]): ReactivoSimulacro[] {
  const salida: ReactivoSimulacro[] = [];
  for (const p of e.preguntas ?? []) {
    if (esRef(p)) {
      const c = teoria[p.i];
      const inciso = c?.incisos?.[0];
      if (!inciso || hash(inciso.q) !== p.h) {
        console.warn(`[simulacros] examen ${e.n}: la pregunta ${p.i} ya no es la misma; se descarta`);
        continue;
      }
      const opts = opciones(inciso.opts);
      if (opts) salida.push({ tema: c.tema, parcial: c.parcial ?? "", vineta: c.vineta, q: inciso.q, opts });
      continue;
    }
    const m = p as PreguntaMano;
    const opts = opciones(m.opts);
    if (!m.q || !opts) {
      console.warn(`[simulacros] examen ${e.n}: una pregunta escrita a mano no tiene texto o correcta; se descarta`);
      continue;
    }
    salida.push({
      tema: m.tema || "Sin tema", subtema: m.subtema, parcial: m.parcial ?? "", vineta: m.vineta ?? "", q: m.q, opts,
      ...(m.farmaco ? { farmaco: m.farmaco } : {}),
      ...(m.familia ? { familia: m.familia } : {}),
      ...(m.ficha && m.ficha.rasgo ? { ficha: { rasgo: m.ficha.rasgo, uso: m.ficha.uso ?? "", ojo: m.ficha.ojo ?? "" } } : {}),
      ...(m.concepto ? { concepto: m.concepto } : {}),
      ...(Array.isArray(m.relacionados) && m.relacionados.length
        ? { relacionados: m.relacionados.filter((x) => x && x.farmaco && x.familia).slice(0, 4) }
        : {}),
    });
  }
  return salida;
}

/** Los problemas de un examen: cada inciso es un reactivo que comparte viñeta. */
function problemasDe(e: Examen, lab: CasoBanco[]): ReactivoSimulacro[] {
  const salida: ReactivoSimulacro[] = [];
  const validos: { c: { tema: string; subtema?: string; parcial?: string; vineta: string }; incisos: { q: string; opts: Opcion[] }[] }[] = [];

  for (const p of e.problemas ?? []) {
    if (esRef(p)) {
      const c = lab[p.i];
      if (!c || hash(c.vineta) !== p.h) {
        console.warn(`[simulacros] examen ${e.n}: el problema ${p.i} ya no es el mismo; se descarta`);
        continue;
      }
      const cuales = Array.isArray((p as RefProblema).incisos) ? (p as RefProblema).incisos! : c.incisos.map((_, j) => j);
      const incisos = cuales.map((j) => c.incisos[j]).filter(Boolean)
        .map((inc) => ({ q: inc.q, opts: opciones(inc.opts) }))
        .filter((inc): inc is { q: string; opts: Opcion[] } => !!inc.opts);
      if (incisos.length) validos.push({ c, incisos });
      continue;
    }
    const m = p as ProblemaMano;
    const incisos = (Array.isArray(m.incisos) ? m.incisos : [])
      .map((inc) => ({ q: inc?.q, opts: opciones(inc?.opts) }))
      .filter((inc): inc is { q: string; opts: Opcion[] } => !!inc.q && !!inc.opts);
    if (!incisos.length) {
      console.warn(`[simulacros] examen ${e.n}: un problema escrito a mano no tiene incisos válidos; se descarta`);
      continue;
    }
    validos.push({ c: { tema: m.tema || "Sin tema", subtema: m.subtema, parcial: m.parcial, vineta: m.vineta ?? "" }, incisos });
  }

  validos.forEach(({ c, incisos }, k) => {
    incisos.forEach((inc, j) => {
      salida.push({
        tema: c.tema,
        subtema: c.subtema,
        parcial: c.parcial ?? "",
        vineta: c.vineta,
        q: inc.q,
        opts: inc.opts,
        problema: { n: k + 1, inciso: j, total: incisos.length, de: validos.length },
      });
    });
  });
  return salida;
}

function resolver(e: Examen): SimulacroCompleto {
  const { teoria, lab, familias: todas } = cargar();
  const preguntas = preguntasDe(e, teoria);
  const problemas = problemasDe(e, lab);
  const reactivos = [...preguntas, ...problemas];
  /* Solo las familias que este examen usa: el catálogo entero son 89 tablas
     y el examen suele tocar la mitad. */
  const familias: Record<string, TablaFamilia> = {};
  for (const r of reactivos) {
    if (r.familia && todas[r.familia] && !familias[r.familia]) familias[r.familia] = todas[r.familia];
    for (const x of r.relacionados ?? []) if (todas[x.familia] && !familias[x.familia]) familias[x.familia] = todas[x.familia];
  }
  return {
    familias,
    n: e.n,
    nombre: e.nombre ?? `Simulacro ${e.n}`,
    parcial: e.parcial ?? "1P",
    preguntas: preguntas.length,
    problemas: problemas.length ? problemas[problemas.length - 1].problema!.de : 0,
    minutos: typeof e.minutos === "number" && e.minutos > 0 ? e.minutos : MINUTOS_SIMULACRO,
    semilla: typeof e.semilla === "number" ? e.semilla : 20260911 + e.n,
    reactivos,
  };
}

/** El índice cuenta resolviendo: es la única forma de no prometer reactivos
 *  que después se descartan. Son veinte archivos chicos; se cachea el banco. */
function resumen(e: Examen): SimulacroResumen {
  const r = resolver(e);
  return { n: r.n, nombre: r.nombre, parcial: r.parcial, preguntas: r.preguntas, problemas: r.problemas, reactivos: r.reactivos.length, minutos: r.minutos };
}

export async function GET(req: Request) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const deep = await tieneDeep(supabase, user.id);
  const { archivo } = cargar();
  const cabeceras = { "Cache-Control": "private, no-store" };

  const n = new URL(req.url).searchParams.get("n");
  if (n == null) {
    return NextResponse.json(
      { deep, examenes: archivo.examenes.map(resumen) },
      { headers: cabeceras },
    );
  }

  if (!deep) return NextResponse.json({ error: ERROR_PLAN_FREE }, { status: 402 });

  const examen = archivo.examenes.find((e) => e.n === Number(n));
  if (!examen) return NextResponse.json({ error: "no_existe" }, { status: 404 });

  return NextResponse.json(resolver(examen), { headers: cabeceras });
}
