/**
 * Registro de práctica del alumno: intentos y aciertos por tema del banco.
 *
 * Hoy es lo único que hay para calcular dominio real. El esquema de Supabase
 * guarda `sesiones.dominio` por materia, no por tema, y `public/app.html`
 * nunca ha persistido las respuestas: al recargar se pierden. Así que el
 * dominio por tema se calcula solo con lo que el alumno haya practicado en
 * este navegador.
 *
 * Consecuencia buscada: mientras las pantallas de práctica no llamen a
 * `registrarIntento`, no hay intentos, y `dominio()` devuelve `null`. La
 * interfaz dice "sin practicar" en lugar de inventar un porcentaje.
 *
 * Cuando `s-doctor` / `s-casos` se migren, cada respuesta llama a
 * `registrarIntento(tema, acierto)` y el temario se enciende solo. El día que
 * exista una tabla de intentos en Supabase, este módulo es el único lugar que
 * cambia.
 */

import { registrarDia } from "./agenda";

export type Intentos = { intentos: number; aciertos: number };
export type Progreso = Record<string, Intentos>;

const CLAVE = "sai-progreso";
const VERSION = 1;

type Guardado = { v: number; temas: Progreso };

function valido(x: unknown): x is Intentos {
  const i = x as Intentos;
  return (
    !!i &&
    typeof i.intentos === "number" &&
    typeof i.aciertos === "number" &&
    i.intentos >= 0 &&
    i.aciertos >= 0 &&
    i.aciertos <= i.intentos
  );
}

/** Lee el progreso guardado. Cualquier dato corrupto se descarta, no se adivina. */
export function leerProgreso(): Progreso {
  if (typeof window === "undefined") return {};
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return {};
    const g = JSON.parse(crudo) as Guardado;
    if (!g || g.v !== VERSION || typeof g.temas !== "object") return {};
    const limpio: Progreso = {};
    for (const [tema, dato] of Object.entries(g.temas)) {
      if (valido(dato)) limpio[tema] = { intentos: dato.intentos, aciertos: dato.aciertos };
    }
    return limpio;
  } catch {
    return {};
  }
}

function guardar(p: Progreso) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ v: VERSION, temas: p } satisfies Guardado));
  } catch {
    // Modo privado o cuota llena: se pierde el registro, no la sesión.
  }
}

/**
 * Suma una respuesta al tema y devuelve el progreso ya actualizado.
 *
 * También la anota en la agenda del día, que es de donde salen la racha y el
 * calendario. Un solo lugar que escribe: si esto se llama, las dos cosas
 * quedan al día.
 */
export function registrarIntento(tema: string, acierto: boolean): Progreso {
  const p = leerProgreso();
  const previo = p[tema] ?? { intentos: 0, aciertos: 0 };
  p[tema] = {
    intentos: previo.intentos + 1,
    aciertos: previo.aciertos + (acierto ? 1 : 0),
  };
  guardar(p);
  registrarDia(acierto);
  // Quien muestre progreso se entera solo. Sin esto, el panel lateral seguía
  // diciendo «0 de 10» después de contestar, porque lee al montarse.
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AVISO_PROGRESO));
  }
  return p;
}

/** Nombre del aviso que se dispara cuando el progreso cambia. */
export const AVISO_PROGRESO = "sai-progreso-cambio";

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

/** Borra el registro. Útil para probar la pantalla en su estado vacío. */
export function borrarProgreso() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CLAVE);
  } catch {}
}
