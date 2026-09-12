/**
 * LOS EXÁMENES SIMULACROS: los tipos, el reloj y el avance del alumno.
 *
 * Un simulacro es un examen completo con tiempo: preguntas de opción
 * múltiple y problemas de cálculo con incisos, que se corrige solo al
 * entregar. Viven en `data/simulacros.json`, detrás del muro:
 * `/api/simulacros` solo entrega un examen a quien tiene plan de pago.
 *
 * Sin directiva `"use client"` a propósito: la ruta de la API importa los
 * tipos y las constantes, y la pantalla importa el avance. Nada de aquí toca
 * `window` fuera de las funciones que lo comprueban.
 */

import { SIMULACROS } from "@/lib/banco";

export { SIMULACROS };

/**
 * El tiempo del examen cuando el archivo no dice otro: 150 minutos, poco
 * menos de un minuto por reactivo en un examen de 165. Cada examen puede
 * traer su propio `minutos` en `data/simulacros.json`. Al agotarse se
 * entrega solo, como en el aula.
 */
export const MINUTOS_SIMULACRO = 150;

/** La calificación aprobatoria de la facultad, sobre 100. */
export const APROBATORIA = 70;

/** El código que devuelve `/api/simulacros` cuando el plan no alcanza. */
export const ERROR_PLAN_FREE = "plan_free";

export const MENSAJE_SIMULACROS_FREE =
  "Los exámenes simulacros son parte de los planes de pago. Actívalos con un plan y practica con el formato real del parcial.";

// ── Lo que viaja de la API a la pantalla ──────────────────────────────────

export type OpcionSimulacro = { t: string; ok?: boolean; why?: string };

/**
 * Un reactivo ya resuelto contra el banco. Los 150 de teoría llevan su propia
 * viñeta; los 15 incisos de problemas comparten la del problema, y `problema`
 * dice cuál y en qué inciso van para que la pantalla no repita la viñeta al
 * pasar de a) a b).
 */
export type ReactivoSimulacro = {
  /** El tema del banco de la app: es por lo que suma al dominio. */
  tema: string;
  /** El tema fino del examen («Anticonvulsivantes II»). Solo se enseña. */
  subtema?: string;
  parcial: string;
  /** Puede ir vacía: una pregunta directa no tiene caso. */
  vineta: string;
  q: string;
  opts: OpcionSimulacro[];
  /** El fármaco del reactivo. Con él se abre la ventana emergente. */
  farmaco?: string;
  /** Su familia: la clave de `familias` en el examen, la tabla del Farmadle. */
  familia?: string;
  /** El párrafo del fármaco, partido en tres: lo que lo distingue, para qué
   *  se usa y con qué hay que tener cuidado. */
  ficha?: { rasgo: string; uso: string; ojo: string };
  /** Cuando el reactivo NO es de un fármaco: de qué es («Albúmina»). La
   *  ventana habla de eso, no de un fármaco que el texto mencione de paso. */
  concepto?: string;
  /** Los fármacos con tabla que el reactivo de concepto menciona, de apoyo. */
  relacionados?: { farmaco: string; familia: string }[];
  /** Solo en los incisos de problema: cuál es, en qué inciso va y de cuántos. */
  problema?: { n: number; inciso: number; total: number; de: number };
};

export type SimulacroResumen = {
  n: number;
  nombre: string;
  /** De qué parcial es: «1P», «2P», «3P». La app enseña los del bloque puesto. */
  parcial: string;
  preguntas: number;
  problemas: number;
  /** Reactivos en total: preguntas más todos los incisos de los problemas. */
  reactivos: number;
  minutos: number;
};

/** El examen entero: el resumen, la semilla con la que se barajan las
 *  opciones, y los reactivos en vez de su cuenta. */
export type TablaFamilia = { columnas: string[]; filas: string[][]; fuentes: string[] };

export type SimulacroCompleto = Omit<SimulacroResumen, "reactivos"> & {
  semilla: number;
  reactivos: ReactivoSimulacro[];
  /** Las tablas comparativas de las familias que aparecen en este examen,
   *  sacadas del catálogo del Farmadle. */
  familias: Record<string, TablaFamilia>;
};

// ── Barajar con semilla ───────────────────────────────────────────────────

/**
 * Las opciones se barajan con semilla y no con `Math.random`: si el alumno
 * cierra la pestaña a la pregunta 80 y vuelve, las opciones de las 80 que ya
 * contestó tienen que estar donde las dejó. Las respuestas se guardan por
 * TEXTO, así que aunque el orden cambiara la calificación sería la misma; lo
 * que se protege es que al releer no vea la «B» que eligió convertida en «D».
 */
function generador(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function barajarConSemilla<T>(arr: T[], semilla: number): T[] {
  const azar = generador(semilla);
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

// ── El avance del alumno, por examen ─────────────────────────────────────

/**
 * Lo que se guarda de cada simulacro en este navegador.
 *
 * `respuestas` va por índice de reactivo → texto de la opción elegida. En
 * curso, se escribe en cada respuesta para que un cierre de pestaña no tire
 * ochenta minutos de examen. Al entregar se calcula el `resultado` y los 165
 * intentos entran al progreso de la cuenta por `registrarLote`, que es lo que
 * de verdad persiste: esta copia local es para retomar y para releer.
 */
export type AvanceSimulacro = {
  estado: "en-curso" | "entregado";
  inicio: number;
  respuestas: Record<number, string>;
  /** Solo cuando `estado === "entregado"`. */
  resultado?: ResultadoSimulacro;
};

export type FilaTema = { tema: string; total: number; aciertos: number };

export type ResultadoSimulacro = {
  entregado: number;
  /** Minutos que tardó, redondeados hacia arriba. */
  minutos: number;
  total: number;
  aciertos: number;
  contestadas: number;
  /** Sobre 100. */
  calificacion: number;
  teoria: { total: number; aciertos: number };
  problemas: { total: number; aciertos: number };
  porTema: FilaTema[];
  /** Lo que falló, para releer: pregunta, lo que eligió, la correcta y el porqué. */
  fallos: { indice: number; q: string; eligio: string; correcta: string; porque: string }[];
};

const CLAVE = "sai-simulacros";

type Guardado = Record<string, AvanceSimulacro>;

function leerTodo(): Guardado {
  if (typeof window === "undefined") return {};
  try {
    const crudo = localStorage.getItem(CLAVE);
    const g = crudo ? JSON.parse(crudo) : {};
    return g && typeof g === "object" ? (g as Guardado) : {};
  } catch {
    return {};
  }
}

function escribirTodo(g: Guardado) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(g));
  } catch {
    // Modo privado o cuota llena: el progreso de la cuenta sigue intacto.
  }
}

export function leerAvance(n: number): AvanceSimulacro | null {
  return leerTodo()[String(n)] ?? null;
}

export function leerAvances(): Record<number, AvanceSimulacro> {
  const salida: Record<number, AvanceSimulacro> = {};
  for (const [k, v] of Object.entries(leerTodo())) salida[Number(k)] = v;
  return salida;
}

export function guardarAvance(n: number, avance: AvanceSimulacro) {
  const g = leerTodo();
  g[String(n)] = avance;
  escribirTodo(g);
}

export function borrarAvance(n: number) {
  const g = leerTodo();
  delete g[String(n)];
  escribirTodo(g);
}

// ── Calificar ─────────────────────────────────────────────────────────────

/**
 * La calificación sale de las respuestas guardadas contra el banco que llegó.
 * Sin contestar cuenta como fallo: en el examen real una pregunta en blanco
 * tampoco suma.
 */
export function calificar(
  reactivos: ReactivoSimulacro[],
  respuestas: Record<number, string>,
  inicio: number,
  ahora = Date.now(),
): ResultadoSimulacro {
  /* Un examen sin contenido no se califica; la pantalla no deja llegar aquí,
     pero si llegara, un 0 de 0 no es una calificación. */
  const porTema = new Map<string, FilaTema>();
  const teoria = { total: 0, aciertos: 0 };
  const problemas = { total: 0, aciertos: 0 };
  const fallos: ResultadoSimulacro["fallos"] = [];
  let aciertos = 0;
  let contestadas = 0;

  reactivos.forEach((r, i) => {
    const eligio = respuestas[i];
    const buena = r.opts.find((o) => o.ok);
    const elegida = eligio != null ? r.opts.find((o) => o.t === eligio) : undefined;
    const ok = !!elegida?.ok;
    if (eligio != null) contestadas++;
    if (ok) aciertos++;

    const grupo = r.problema ? problemas : teoria;
    grupo.total++;
    if (ok) grupo.aciertos++;

    const fila = porTema.get(r.tema) ?? { tema: r.tema, total: 0, aciertos: 0 };
    fila.total++;
    if (ok) fila.aciertos++;
    porTema.set(r.tema, fila);

    if (!ok) {
      fallos.push({
        indice: i,
        q: r.q,
        eligio: eligio ?? "",
        correcta: buena?.t ?? "",
        porque: eligio == null
          ? "La dejaste sin contestar."
          : elegida?.why ?? (buena ? `La correcta era «${buena.t}». ${buena.why ?? ""}`.trim() : "Sin explicación en el banco."),
      });
    }
  });

  const total = reactivos.length;
  return {
    entregado: ahora,
    minutos: Math.max(1, Math.ceil((ahora - inicio) / 60000)),
    total,
    aciertos,
    contestadas,
    calificacion: total ? Math.round((aciertos / total) * 100) : 0,
    teoria,
    problemas,
    porTema: [...porTema.values()].sort((a, b) => (a.aciertos / a.total) - (b.aciertos / b.total)),
    fallos,
  };
}

/**
 * ¿La celda «Fármaco» de una tabla es este fármaco? Una celda puede decir
 * «Rivastigmina / galantamina» o «Escopolamina (hioscina)»: se compara la
 * primera palabra de cada nombre que quepa en ella, sin acentos.
 */
export function celdaEs(celda: string, farmaco: string | undefined): boolean {
  if (!farmaco) return false;
  const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const buscado = norm(farmaco).split(/[\s(\/,]/)[0];
  if (!buscado) return false;
  return norm(celda)
    .replace(/\((comparaci[oó]n|antidoto)\)/g, "")
    .split(/\s*(?:\/|\(|\)|,)\s*/)
    .map((x) => x.trim().split(/\s+/)[0])
    .some((x) => x === buscado);
}

/** «02:15:03» para el reloj; sin horas cuando no hacen falta. */
export function formatoReloj(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  const dd = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${dd(m)}:${dd(seg)}` : `${dd(m)}:${dd(seg)}`;
}
