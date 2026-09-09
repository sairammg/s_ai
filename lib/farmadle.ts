import { normalizar, sugerenciasDe } from "./practica";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * FARMADLE — casos clínicos, cuatro pistas, «¿De qué fármaco se trata?»
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── Qué sustituye ─────────────────────────────────────────────────────────
 *
 * Aquí vivieron dos juegos. Primero una rejilla tipo Wordle —tirabas con un
 * fármaco y te decía, columna por columna, qué tenía en común con el
 * secreto—; Sairam la probó y dijo «no se entiende, es ambiguo a pesar de
 * tener instrucciones». Después, seis pistas generadas a partir de la ficha
 * de los 28 fármacos de `lib/farmacos.ts`: funcionaba, pero las pistas eran
 * la ficha destapada de una en una, no un caso.
 *
 * Ahora son 200 CASOS ESCRITOS A MANO para el Parcial 1 (T01–T23), con el
 * formato de doctordle: una viñeta clínica con su sospecha diagnóstica y
 * tres pistas del fármaco, de la familia a lo que casi lo delata. La fuente
 * de verdad son los `scripts/farmadle/unidad*.md`; se exportan a `data/` con
 * `python3 scripts/farmadle/exportar.py` y llegan por `/api/contenido`,
 * detrás del muro como todo lo demás.
 *
 * ── Las reglas del juego, que vienen del README del banco ─────────────────
 *
 *   · Una sola pregunta. Las pistas se revelan una por una y la ÚNICA forma
 *     de avanzar es responder: cada fallo revela la siguiente. No hay botón
 *     de «otra pista» ni de «ver respuesta».
 *   · Dos modos, y el primer intento lo fija: ESCRIBIR (5 intentos, con
 *     autocompletado) u OPCIÓN MÚLTIPLE (2 intentos: la respuesta y los tres
 *     del diferencial, barajados con semilla fija por caso).
 *   · Al agotar los intentos el caso queda sin resolver y se enseña la
 *     respuesta. El cierre es el mismo en los dos casos: diagnóstico,
 *     fármaco y familia, con fuentes.
 *
 * Este archivo solo sabe de datos: comparar, barajar, elegir el del día y
 * guardar el avance. La pantalla está en `components/app/farmadle.tsx`.
 */

export type Dificultad = "facil" | "media" | "dificil";

export type CasoFarmadle = {
  /** `T09-05`: tema + consecutivo. Es la llave del avance. */
  id: string;
  tema: string;
  tema_titulo: string;
  unidad: number;
  unidad_titulo: string;
  concepto: string;
  /** El nombre canónico, DCI en español. */
  respuesta: string;
  /** Otras formas aceptadas al escribir: inglés, marca, apodo. */
  alias: string[];
  /** Los tres fármacos que encajan con las pistas 1–3. Son las otras opciones. */
  diferencial: string[];
  tipo: string;
  dificultad: Dificultad;
  diagnostico: string;
  familia: string;
  dx_info: string;
  /** Fuentes separadas por «; ». */
  dx_fuente: string;
  principio?: string;
  /** Exactamente cuatro. La primera es la viñeta. */
  pistas: string[];
  pregunta: string;
  explicacion: string;
  perla: string;
};

export type TablaFamilia = {
  columnas: string[];
  filas: string[][];
  fuentes: string[];
};

export type CatalogoFarmadle = {
  farmaco: string[];
  familias_tabla: Record<string, TablaFamilia>;
};

export type ModoRespuesta = "escribir" | "opciones";

/** Intentos por modo. Cada fallo revela la siguiente pista. */
export const MAX_INTENTOS: Record<ModoRespuesta, number> = { escribir: 5, opciones: 2 };

export const PISTAS_POR_CASO = 4;

/**
 * Cómo se cerró un caso. Es lo que el README pide persistir, tal cual:
 * `{ id: { ok, pistas, fallos } }`.
 */
export type Cierre = { ok: boolean; pistas: number; fallos: number };
export type ProgresoFarmadle = Record<string, Cierre>;

/* ── Comparar ────────────────────────────────────────────────────────────── */

/**
 * La normalización de Práctica, con las letras griegas delante.
 *
 * `normalizar` tira todo lo que no sea a–z o 0–9, así que «α1» quedaría en
 * «1» y «alfa-1» en «alfa1»: dos escrituras válidas del mismo receptor que no
 * coincidirían. Se traducen antes, igual que hace el validador del banco.
 */
export function normalizaFarmadle(s: string): string {
  return normalizar(
    (s || "")
      .replace(/α/g, "alfa")
      .replace(/β/g, "beta")
      .replace(/µ|μ/g, "mu")
      .replace(/κ/g, "kappa")
      .replace(/δ/g, "delta")
  );
}

/**
 * ¿Lo que escribió es la respuesta? Igualdad exacta tras normalizar, contra
 * el nombre canónico o cualquier alias.
 *
 * SIN la tolerancia de prefijo que usa el Caso del día. Allá «colchic» vale
 * por «colchicina» porque no hay lista; aquí el autocompletado ya escribe el
 * nombre entero, y con prefijos «propranolol» le valdría a «propranol», que
 * no es un fármaco. Un intento es un intento.
 */
export function esCorrecta(caso: CasoFarmadle, valor: string): boolean {
  const v = normalizaFarmadle(valor);
  if (!v) return false;
  return [caso.respuesta, ...(caso.alias ?? [])].some((a) => normalizaFarmadle(a) === v);
}

/** Las sugerencias del campo: prefijo primero, inicio de palabra después. */
export function sugerirFarmaco(texto: string, catalogo: string[]): string[] {
  return sugerenciasDe(texto, catalogo);
}

/* ── Barajar ─────────────────────────────────────────────────────────────── */

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Barajado con semilla: el mismo caso enseña sus opciones siempre en el
 * mismo orden. Si fueran al azar, quien falló ayer «la segunda» y hoy vuelve
 * a por él no podría usar lo que recuerda.
 */
function mezclar<T>(arr: T[], semilla: string): T[] {
  let s = 7;
  for (const ch of semilla) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Las cuatro opciones: la respuesta y el diferencial. Si el diferencial
 * trae menos de tres —no debería, el validador lo exige—, se rellena con
 * fármacos del catálogo elegidos por el id, para que siga siendo estable.
 */
export function opcionesDe(caso: CasoFarmadle, catalogo: string[]): string[] {
  const set = new Set<string>([caso.respuesta]);
  for (const d of caso.diferencial ?? []) if (set.size < 4) set.add(cap(d));
  let k = 0;
  while (set.size < 4 && catalogo.length) {
    set.add(catalogo[(caso.id.charCodeAt(4) * 13 + k * 37) % catalogo.length]);
    k++;
  }
  return mezclar([...set], caso.id);
}

/* ── El caso de hoy ──────────────────────────────────────────────────────── */

const mcd = (a: number, b: number): number => (b ? mcd(b, a % b) : a);

/**
 * Qué índice le toca a un día, dado `YYYYMMDD` como número.
 *
 * Es una función pura para que la usen los dos lados: el SERVIDOR, que
 * elige el caso del día sobre el banco completo y se lo manda a todos, y el
 * navegador, como respaldo si la respuesta no trae el id.
 *
 * ── POR QUÉ UN PASO Y NO UN REVOLTIJO ─────────────────────────────────────
 *
 * La primera versión mezclaba la fecha con el hash del Caso del día viejo y
 * tomaba el módulo. Probado sobre los 200 casos, el 9 y el 10 de septiembre
 * de 2026 caían en el MISMO caso: un hash de 32 bits reducido a 200 no
 * promete nada sobre días seguidos.
 *
 * Esto sí lo promete: se cuenta el día desde la época y se multiplica por un
 * paso coprimo con el tamaño del banco. Un paso coprimo recorre los `total`
 * índices sin repetir ninguno antes de dar la vuelta, así que hay `total`
 * días seguidos —doscientos, hoy— con un caso distinto cada uno. El paso se
 * toma cerca del 61.8 % del total (la proporción áurea) para que dos días
 * seguidos caigan lejos en el archivo, o sea en unidades distintas: medido,
 * los primeros ocho días van T03, T19, T11, T23, T17, T09, T22, T15.
 */
export function indiceDelDia(total: number, clave: number): number {
  if (total <= 1) return 0;
  const y = Math.floor(clave / 10000);
  const m = Math.floor(clave / 100) % 100;
  const d = clave % 100;
  const dia = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  let paso = Math.round(total * 0.6180339887);
  while (mcd(paso, total) !== 1) paso++;
  return (dia * (paso % total || 1)) % total;
}

/**
 * `YYYYMMDD` en hora de Monterrey, como número. El caso del día tiene que
 * cambiar a medianoche de aquí, no de UTC —allí son las seis de la tarde y
 * el caso cambiaría a media tarde de estudio—. En el servidor el reloj está
 * en UTC, así que la zona se pone explícita en vez de leer `getDate()`.
 */
export function claveDeHoy(hoy = new Date()): number {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Monterrey", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(hoy); // «2026-09-08»
  return Number(partes.replace(/-/g, ""));
}

/** El caso de hoy sobre una lista. Igual para todos los que reciban la misma lista. */
export function casoDelDia(casos: CasoFarmadle[], hoy = new Date()): CasoFarmadle | null {
  if (!casos.length) return null;
  return casos[indiceDelDia(casos.length, claveDeHoy(hoy))];
}

/** La primera oración de la viñeta: lo que enseña la ficha sin destapar el caso. */
export function primeraOracion(s: string): string {
  const i = s.indexOf(". ");
  return i > 40 ? s.slice(0, i + 1) : s;
}

/* ── Para el dominio ─────────────────────────────────────────────────────── */

/**
 * El tema del BANCO al que suma cada unidad del Farmadle, para que el caso
 * cuente en el dominio como cualquier otro reactivo.
 *
 * Los temas del Farmadle (T01–T23) son más finos que los del temario de la
 * app —«Catecolaminas» es una parte de «Sistema autónomo»—, así que se
 * agrupan por unidad. Antihipertensivos (T23) es la excepción: en el temario
 * de la app vive en «Cardiovascular», no con los diuréticos.
 */
const TEMA_DE_UNIDAD: Record<number, string> = {
  1: "Generalidades y farmacocinética",
  2: "Sistema autónomo",
  3: "Sistema nervioso central",
  4: "Dolor e inflamación",
  5: "Diuréticos",
};

export function temaDominio(caso: CasoFarmadle): string {
  if (caso.tema === "T23") return "Cardiovascular";
  return TEMA_DE_UNIDAD[caso.unidad] ?? caso.unidad_titulo;
}

/* ── El avance ───────────────────────────────────────────────────────────── */

const CLAVE = "sai-farmadle-progreso";

/**
 * Qué casos cerró y cómo. Vive en el navegador: es lo que pinta las barras
 * de las unidades y el «resuelto» de cada ficha al instante.
 *
 * Cada cierre se registra ADEMÁS como intento en la cuenta —tema, acierto y
 * el detalle del reactivo— por `registrarIntento`, así que cuenta para el
 * dominio, la racha y «Lo fallado» igual que todo lo demás. Lo que no cruza
 * de dispositivo es este mapa de fichas: quien cambie de teléfono ve sus
 * intentos en Progreso pero las fichas de nuevo sin marcar.
 */
export function leerProgresoFarmadle(): ProgresoFarmadle {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CLAVE);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function guardarCierre(id: string, cierre: Cierre): ProgresoFarmadle {
  const p = leerProgresoFarmadle();
  /* Un caso resuelto no se «desresuelve» por repetirlo y fallar: el avance
     mide lo que ya sabes, no la última partida. Sí se actualiza si mejora. */
  const previo = p[id];
  if (!previo || cierre.ok || !previo.ok) {
    p[id] = previo?.ok && cierre.ok && previo.pistas < cierre.pistas ? previo : cierre;
  }
  try {
    localStorage.setItem(CLAVE, JSON.stringify(p));
  } catch {
    /* sin almacenamiento: se pinta esta sesión y ya */
  }
  return p;
}
