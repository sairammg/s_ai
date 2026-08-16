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

export type Intentos = { intentos: number; aciertos: number };
/** Por tema: `{ "Sistema autónomo": { intentos, aciertos } }`. */
export type Progreso = Record<string, Intentos>;
/** Por día en hora local: `{ "2026-08-16": { intentos, aciertos } }`. */
export type Actividad = Record<string, Intentos>;

/** Un intento pendiente de subir. */
type Pendiente = { tema: string; acierto: boolean; dia: string };

const CLAVE = "sai-progreso";
const CLAVE_DIAS = "sai-actividad";
const CLAVE_COLA = "sai-por-subir";
const CLAVE_MIGRADO = "sai-migrado";

/** Nombre del aviso que se dispara cuando el progreso cambia. */
export const AVISO_PROGRESO = "sai-progreso-cambio";

const memoria: { temas: Progreso; dias: Actividad; cargado: boolean } = {
  temas: {},
  dias: {},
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
export function registrarIntento(tema: string, acierto: boolean): Progreso {
  const dia = claveDia();

  const t = (memoria.temas[tema] ??= { intentos: 0, aciertos: 0 });
  t.intentos++;
  if (acierto) t.aciertos++;

  const d = (memoria.dias[dia] ??= { intentos: 0, aciertos: 0 });
  d.intentos++;
  if (acierto) d.aciertos++;

  escribirCache(CLAVE, memoria.temas);
  escribirCache(CLAVE_DIAS, memoria.dias);
  escribirCache(CLAVE_COLA, [...cola(), { tema, acierto, dia }]);
  avisar();

  void subirCola();
  return memoria.temas;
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
  memoria.temas = leerCache<Progreso>(CLAVE) ?? {};
  memoria.dias = leerCache<Actividad>(CLAVE_DIAS) ?? {};
  avisar();

  await migrarHistorico();
  await subirCola();

  try {
    const r = await fetch("/api/progreso", { cache: "no-store" });
    if (!r.ok) return; // sin sesión o error: se sigue con la copia local
    const d = await r.json();
    memoria.temas = d.temas ?? {};
    memoria.dias = d.dias ?? {};
    memoria.cargado = true;
    escribirCache(CLAVE, memoria.temas);
    escribirCache(CLAVE_DIAS, memoria.dias);
    avisar();
  } catch {
    // Sin conexión: la copia local ya está puesta.
  }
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
async function migrarHistorico(): Promise<void> {
  try {
    if (localStorage.getItem(CLAVE_MIGRADO) === "1") return;

    const viejos = leerCache<Progreso>(CLAVE) ?? {};
    const filas: { tema: string; acierto: boolean; importado: true }[] = [];
    for (const [tema, d] of Object.entries(viejos)) {
      for (let i = 0; i < d.aciertos; i++) filas.push({ tema, acierto: true, importado: true });
      for (let i = 0; i < d.intentos - d.aciertos; i++) filas.push({ tema, acierto: false, importado: true });
    }

    if (!filas.length) {
      localStorage.setItem(CLAVE_MIGRADO, "1");
      return;
    }

    const r = await fetch("/api/progreso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intentos: filas.slice(0, 500) }),
    });
    // Solo se marca migrado si la cuenta lo aceptó; si no, se reintenta.
    if (r.ok) localStorage.setItem(CLAVE_MIGRADO, "1");
  } catch {
    // Se reintenta en el siguiente arranque.
  }
}

/** Borra el avance de la cuenta y del navegador. */
export async function borrarProgreso(): Promise<void> {
  memoria.temas = {};
  memoria.dias = {};
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(CLAVE);
      localStorage.removeItem(CLAVE_DIAS);
      localStorage.removeItem(CLAVE_COLA);
    } catch {}
  }
  avisar();
  try {
    await fetch("/api/progreso", { method: "DELETE" });
  } catch {}
}
