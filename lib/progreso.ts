/**
 * El progreso del alumno: intentos y aciertos por tema, y por día.
 *
 * Vive en la cuenta (tabla `intentos` de Supabase, vía `/api/progreso`), con
 * una copia en el navegador que cumple tres papeles: pintar al instante sin
 * esperar a la red, seguir funcionando sin conexión, y no perder respuestas si
 * el envío falla — quedan en una cola y se reintentan al siguiente arranque.
 *
 * Los componentes leen en forma síncrona (`leerProgreso`, `leerDias`) y no
 * saben de dónde salió el dato. Quien quiera enterarse de un cambio escucha
 * `AVISO_PROGRESO`.
 */

import { claveDia } from "./agenda";
import { accesoDeTema } from "./temario";
import type { Acceso } from "./materias";

export type Intentos = { intentos: number; aciertos: number };
/** Por tema: `{ "Sistema autónomo": { intentos, aciertos } }`. */
export type Progreso = Record<string, Intentos>;
/** Por día en hora local: `{ "2026-08-16": { intentos, aciertos } }`. */
export type Actividad = Record<string, Intentos>;

/**
 * Por día **y tema**: `{ "2026-08-16": { "Antiarrítmicos": { intentos, aciertos } } }`.
 *
 * Lo pide el plan semanal, y solo él: es el único sitio de la app que necesita
 * saber no cuánto practicaste ni de qué, sino cuánto de qué en un día concreto.
 * Solo cuenta lo que suma al dominio — una flashcard no cierra «10 casos de X».
 */
export type PorDiaTema = Record<string, Record<string, Intentos>>;

/** Un intento pendiente de subir. */
type Pendiente = {
  tema: string;
  /**
   * De qué acceso es, sacado del temario (`accesoDeTema`). Opcional porque la
   * cola vive en el navegador: lo encolado antes de este campo sube sin él, y
   * `/api/progreso` lo cuenta como Farmacología, que es lo que era.
   */
  materia?: Acceso;
  acierto: boolean;
  dia: string;
  cuentaDominio?: boolean;
  /** El reactivo concreto, cuando quien registra lo conoce. Ver `Detalle`. */
  detalle?: Detalle;
};

/**
 * EL INTENTO, POR REACTIVO.
 *
 * Hasta ahora solo se guardaba «acertaste o no, en tal tema». Con eso «Lo
 * fallado» únicamente podía listar TEMAS con su cuenta, y lo que pide la
 * pantalla es el caso concreto y por qué se falló.
 *
 * Va opcional a propósito: de los siete sitios que registran un intento, solo
 * los que resuelven un reactivo con opciones saben qué se eligió y por qué era
 * incorrecto. El Farmadle o una flashcard no tienen «la otra opción», y
 * obligarlos a inventar una los rompería.
 *
 * `porque` sale del BANCO, no de la IA: es el `why` que ya trae cada opción.
 */
export type Detalle = {
  pregunta: string;
  eligio: string;
  correcta: string;
  porque?: string;
};

const CLAVE = "sai-progreso";
const CLAVE_DIAS = "sai-actividad";
const CLAVE_POR_DIA = "sai-actividad-tema";
const CLAVE_COLA = "sai-por-subir";
const CLAVE_MIGRADO = "sai-migrado";

/** Nombre del aviso que se dispara cuando el progreso cambia. */
export const AVISO_PROGRESO = "sai-progreso-cambio";

const memoria: {
  temas: Progreso;
  dias: Actividad;
  porDia: PorDiaTema;
  cargado: boolean;
} = {
  temas: {},
  dias: {},
  porDia: {},
  cargado: false,
};

// ── copia local ──────────────────────────────────────────────────────────

/** Lee la copia local. Acepta el formato viejo (`{ v, temas }` o `{ v, dias }`). */
function leerCache<T>(clave: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const crudo = localStorage.getItem(clave);
    if (!crudo) return null;
    const g = JSON.parse(crudo);
    return (g?.temas ?? g?.dias ?? g) as T;
  } catch {
    return null;
  }
}

function escribirCache(clave: string, valor: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Modo privado o cuota llena: se pierde la copia, no el dato de la cuenta.
  }
}

function cola(): Pendiente[] {
  const c = leerCache<Pendiente[]>(CLAVE_COLA);
  return Array.isArray(c) ? c : [];
}

function avisar() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AVISO_PROGRESO));
  }
}

// ── lectura ──────────────────────────────────────────────────────────────

/** Intentos y aciertos por tema. */
export function leerProgreso(): Progreso {
  if (!memoria.cargado && !Object.keys(memoria.temas).length) {
    memoria.temas = leerCache<Progreso>(CLAVE) ?? {};
  }
  return memoria.temas;
}

/** Intentos y aciertos por día, para la racha y el calendario. */
export function leerDias(): Actividad {
  if (!memoria.cargado && !Object.keys(memoria.dias).length) {
    memoria.dias = leerCache<Actividad>(CLAVE_DIAS) ?? {};
  }
  return memoria.dias;
}

/** Intentos y aciertos por día y tema, para el plan de la semana. */
export function leerPorDiaTema(): PorDiaTema {
  if (!memoria.cargado && !Object.keys(memoria.porDia).length) {
    memoria.porDia = leerCache<PorDiaTema>(CLAVE_POR_DIA) ?? {};
  }
  return memoria.porDia;
}

/**
 * Dominio de un tópico: aciertos entre intentos de todos sus temas juntos.
 * Sin intentos devuelve `null` — no hay dato, y eso también es información.
 */
export function dominio(progreso: Progreso, temas: string[]): number | null {
  let intentos = 0;
  let aciertos = 0;
  for (const t of temas) {
    const d = progreso[t];
    if (!d) continue;
    intentos += d.intentos;
    aciertos += d.aciertos;
  }
  if (intentos === 0) return null;
  return Math.round((aciertos / intentos) * 100);
}

// ── escritura ────────────────────────────────────────────────────────────

/**
 * Suma una respuesta. Actualiza la vista al instante, la copia local y la
 * cuenta; si el envío falla, el intento queda en la cola y se sube después.
 */
export function registrarIntento(tema: string, acierto: boolean, detalle?: Detalle): Progreso {
  return registrar(tema, acierto, true, detalle);
}

/**
 * Suma un repaso de flashcard: cuenta para la racha y la meta del día, **no
 * para el dominio**.
 *
 * Es autoevaluación — el alumno decide si «se la sabía». Eso es tiempo de
 * estudio real y es el mecanismo que lo trae de vuelta mañana, así que tiene
 * que encender la racha y el calendario. Pero un dominio alimentado por «yo
 * creo que sí» contradice el pie de página de la propia app: «tu nivel sale de
 * lo que resuelves, no de un porcentaje inventado».
 */
export function registrarRepaso(tema: string, seLaSabia: boolean): void {
  registrar(tema, seLaSabia, false);
}

/**
 * Suma MUCHAS respuestas de una vez: un simulacro entrega 165 al terminar.
 *
 * No es azúcar sobre `registrarIntento`: llamarlo 165 veces seguidas dispara
 * 165 `subirCola` a la vez, y cada uno manda la cola ENTERA tal como está en
 * ese instante y después recorta por el tamaño de su lote. Con dos en vuelo
 * ya se duplica en la cuenta lo que el segundo alcanzó a ver. En uso normal
 * no pasa —entre una respuesta y la siguiente hay segundos—, pero al entregar
 * un examen sí. Aquí se anota todo en memoria, se encola de una vez y se sube
 * una sola vez.
 */
export function registrarLote(
  lote: { tema: string; acierto: boolean; detalle?: Detalle }[],
): Progreso {
  const dia = claveDia();
  for (const { tema, acierto } of lote) anotar(tema, acierto, true, dia);
  escribirCache(CLAVE, memoria.temas);
  escribirCache(CLAVE_POR_DIA, memoria.porDia);
  escribirCache(CLAVE_DIAS, memoria.dias);
  escribirCache(CLAVE_COLA, [
    ...cola(),
    ...lote.map(({ tema, acierto, detalle }) => ({ tema, materia: accesoDeTema(tema), acierto, dia, cuentaDominio: true, detalle })),
  ]);
  avisar();
  void subirCola();
  return memoria.temas;
}

/** Suma una respuesta a la copia en memoria, sin escribir ni avisar. */
function anotar(tema: string, acierto: boolean, cuentaDominio: boolean, dia: string) {
  if (cuentaDominio) {
    const t = (memoria.temas[tema] ??= { intentos: 0, aciertos: 0 });
    t.intentos++;
    if (acierto) t.aciertos++;
    const pt = ((memoria.porDia[dia] ??= {})[tema] ??= { intentos: 0, aciertos: 0 });
    pt.intentos++;
    if (acierto) pt.aciertos++;
  }
  const d = (memoria.dias[dia] ??= { intentos: 0, aciertos: 0 });
  d.intentos++;
  if (acierto) d.aciertos++;
}

function registrar(tema: string, acierto: boolean, cuentaDominio: boolean, detalle?: Detalle): Progreso {
  const dia = claveDia();

  if (cuentaDominio) {
    const t = (memoria.temas[tema] ??= { intentos: 0, aciertos: 0 });
    t.intentos++;
    if (acierto) t.aciertos++;
    escribirCache(CLAVE, memoria.temas);

    // El plan de la semana se llena con esto, y tiene que hacerlo AL INSTANTE:
    // resolver el décimo caso y no ver cerrarse la palomita hasta recargar
    // sería peor que no tenerla.
    const pt = ((memoria.porDia[dia] ??= {})[tema] ??= { intentos: 0, aciertos: 0 });
    pt.intentos++;
    if (acierto) pt.aciertos++;
    escribirCache(CLAVE_POR_DIA, memoria.porDia);
  }

  const d = (memoria.dias[dia] ??= { intentos: 0, aciertos: 0 });
  d.intentos++;
  if (acierto) d.aciertos++;

  escribirCache(CLAVE_DIAS, memoria.dias);
  escribirCache(CLAVE_COLA, [...cola(), { tema, materia: accesoDeTema(tema), acierto, dia, cuentaDominio, detalle }]);
  avisar();

  void subirCola();
  return memoria.temas;
}

/**
 * Fuerza el envío de lo que quede pendiente, y dice si quedó todo arriba.
 *
 * El progreso YA se guarda solo: cada intento se escribe en local y se encola,
 * y la cola sale a la cuenta en ese mismo momento. Esto no añade un guardado
 * nuevo — cierra el que pudo quedarse a medias. La cola solo tiene algo dentro
 * si un envío falló, o sea sin conexión o con la cuenta caída, y en ese caso
 * este es el reintento.
 *
 * Existe porque al cambiar de materia hay que poder decirle al alumno «tu
 * avance está guardado» con la verdad delante, no de memoria.
 */
export async function guardarPendientes(): Promise<boolean> {
  await subirCola();
  return cola().length === 0;
}

/** Manda la cola a la cuenta. Lo que no se suba se queda para el siguiente. */
async function subirCola(): Promise<void> {
  if (typeof window === "undefined") return;
  const pendientes = cola();
  if (!pendientes.length) return;

  const lote = pendientes.slice(0, 500);
  try {
    const r = await fetch("/api/progreso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intentos: lote }),
    });
    if (!r.ok) return; // 401 o error: se reintenta al siguiente arranque
    // Se quita lo que se envió; lo que entró mientras tanto se conserva.
    escribirCache(CLAVE_COLA, cola().slice(lote.length));
  } catch {
    // Sin conexión: la cola aguanta.
  }
}

/**
 * Trae el progreso de la cuenta y lo deja listo para leer.
 *
 * De paso sube lo pendiente y migra, una sola vez, el avance que viviera en
 * este navegador de cuando el progreso no era de la cuenta.
 */
export async function cargarProgreso(): Promise<void> {
  if (typeof window === "undefined") return;

  // Lo local primero: la pantalla no espera a la red para mostrar algo.
  const localAlArrancar = leerCache<Progreso>(CLAVE) ?? {};
  memoria.temas = localAlArrancar;
  memoria.dias = leerCache<Actividad>(CLAVE_DIAS) ?? {};
  memoria.porDia = leerCache<PorDiaTema>(CLAVE_POR_DIA) ?? {};
  avisar();

  await subirCola();

  let d = await pedirProgreso();
  if (!d) return; // sin sesión o sin red: se sigue con la copia local

  /**
   * La migración va aquí y no antes, y solo si la cuenta está en blanco.
   *
   * El orden importaba: `sai-progreso` deja de ser «lo que había en este
   * navegador» en cuanto la cuenta responde una vez, porque se sobrescribe
   * con los totales del servidor. Migrando a ciegas, un POST fallido dejaba
   * la marca sin poner y al siguiente arranque se volvía a subir el historial
   * entero —ya con los datos del servidor dentro—, duplicando el dominio.
   *
   * Preguntar primero corta eso de raíz: si la cuenta ya tiene intentos, no
   * hay nada que migrar, y la marca se pone igual. Lo que se pierde es el
   * caso raro del navegador con historial viejo cuya cuenta ya sincronizó en
   * otro lado; perder eso es mejor que contar doble.
   */
  if (!yaMigro()) {
    if ((d.total ?? 0) === 0 && Object.keys(localAlArrancar).length) {
      if (await migrarHistorico(localAlArrancar)) d = (await pedirProgreso()) ?? d;
    }
    marcarMigrado();
  }

  memoria.temas = d.temas ?? {};
  memoria.dias = d.dias ?? {};
  memoria.porDia = d.porDia ?? {};
  memoria.cargado = true;
  escribirCache(CLAVE, memoria.temas);
  escribirCache(CLAVE_DIAS, memoria.dias);
  escribirCache(CLAVE_POR_DIA, memoria.porDia);
  avisar();
}

type Respuesta = { temas?: Progreso; dias?: Actividad; porDia?: PorDiaTema; total?: number };

/** El progreso de la cuenta, o `null` si no se pudo preguntar. */
async function pedirProgreso(): Promise<Respuesta | null> {
  try {
    const r = await fetch("/api/progreso", { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as Respuesta;
  } catch {
    return null;
  }
}

function yaMigro(): boolean {
  try { return localStorage.getItem(CLAVE_MIGRADO) === "1"; } catch { return true; }
}

function marcarMigrado() {
  try { localStorage.setItem(CLAVE_MIGRADO, "1"); } catch {}
}

/**
 * El avance que quedó en este navegador antes de que el progreso viviera en la
 * cuenta se sube una sola vez, marcado como importado y **sin fecha**.
 *
 * Sin fecha a propósito: el registro viejo guardaba cuántos intentos por tema y
 * cuántos por día, pero no qué tema fue qué día. Ponerle una fecha inventada
 * dibujaría días de estudio que nunca ocurrieron. Así el dominio se conserva
 * exacto y el calendario arranca limpio.
 */
async function migrarHistorico(viejos: Progreso): Promise<boolean> {
  const filas: { tema: string; acierto: boolean; importado: true }[] = [];
  for (const [tema, d] of Object.entries(viejos)) {
    for (let i = 0; i < d.aciertos; i++) filas.push({ tema, acierto: true, importado: true });
    for (let i = 0; i < d.intentos - d.aciertos; i++) filas.push({ tema, acierto: false, importado: true });
  }
  if (!filas.length) return false;

  try {
    const r = await fetch("/api/progreso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intentos: filas.slice(0, 500) }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Borra el avance de la cuenta y del navegador. */
export async function borrarProgreso(): Promise<void> {
  memoria.temas = {};
  memoria.dias = {};
  memoria.porDia = {};
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(CLAVE);
      localStorage.removeItem(CLAVE_DIAS);
      localStorage.removeItem(CLAVE_POR_DIA);
      localStorage.removeItem(CLAVE_COLA);
    } catch {}
  }
  avisar();
  try {
    await fetch("/api/progreso", { method: "DELETE" });
  } catch {}
}
