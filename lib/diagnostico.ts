/**
 * QUÉ PREGUNTAS ENTRAN AL DIAGNÓSTICO.
 *
 * El prototipo lo vende en tres cifras: «20 preguntas, 11 minutos, 6 temas
 * medidos». Este archivo decide cuáles son esas veinte, y nada más — la
 * pantalla no elige contenido y el contenido no sabe de relojes.
 *
 * ── El criterio, que es el mismo de siempre ────────────────────────────────
 *
 * Los temas salen del orden de ataque de `dominio.ts`: primero lo que menos se
 * ha medido. Es la fórmula única que ya usan el temario, el panel y el plan de
 * la semana, y aquí encaja sola — un diagnóstico existe para medir lo que no
 * está medido, que es literalmente lo que `prioridadTopico` puntúa alto.
 *
 * ── Por qué las preguntas se reparten y no se toman de corrido ─────────────
 *
 * Un caso clínico trae varios incisos sobre la MISMA viñeta. Tomarlos seguidos
 * daría veinte preguntas de tres o cuatro casos y el diagnóstico mediría la
 * suerte de haber leído esas tres viñetas. Se toma un inciso por tema, se da la
 * vuelta, y así hasta llenar: seis temas quedan medidos de verdad.
 */

import { prioridadTopico } from "./dominio";
import { dominio, type Progreso } from "./progreso";
import { barajar } from "./practica";

/** Cuántas preguntas trae un diagnóstico completo. */
export const PREGUNTAS = 20;

/** Cuántos temas se miden. */
export const TEMAS = 6;

/**
 * Segundos por pregunta.
 *
 * 33 × 20 son 660 = los once minutos que promete la pantalla de bienvenida. Se
 * guarda por PREGUNTA y no como un total fijo porque la ronda puede salir más
 * corta —una cuenta gratis recibe el banco recortado—, y once minutos para
 * catorce preguntas no es el mismo examen.
 */
export const SEGUNDOS_POR_PREGUNTA = 33;

/** Una pregunta suelta, ya desprendida de su caso. */
export type Pregunta = {
  tema: string;
  vineta: string;
  q: string;
  opts: { t: string; ok?: boolean; why?: string }[];
};

type CasoConIncisos = {
  tema: string;
  vineta: string;
  incisos: { q: string; opts: { t: string; ok?: boolean; why?: string }[] }[];
};

/**
 * Arma la ronda.
 *
 * @param banco     los casos de la materia, tal como llegan de `/api/contenido`
 * @param registro  el progreso por tema, para saber qué está sin medir
 * @param asesinos  los temas que pesan ×1.6
 */
export function armarDiagnostico(
  banco: CasoConIncisos[],
  registro: Progreso,
  asesinos: Set<string>,
): Pregunta[] {
  /* Las preguntas de cada tema, ya sueltas y barajadas. Un tema sin casos no
     entra: mandar al alumno a medir un tema vacío no mide nada. */
  const porTema = new Map<string, Pregunta[]>();
  for (const caso of banco) {
    const lista = porTema.get(caso.tema) ?? [];
    for (const inc of caso.incisos) {
      lista.push({ tema: caso.tema, vineta: caso.vineta, q: inc.q, opts: inc.opts });
    }
    porTema.set(caso.tema, lista);
  }
  for (const [tema, lista] of porTema) porTema.set(tema, barajar(lista));

  const temas = [...porTema.keys()]
    .sort(
      (a, b) =>
        prioridadTopico(dominio(registro, [b]), asesinos.has(b)) -
        prioridadTopico(dominio(registro, [a]), asesinos.has(a)),
    )
    .slice(0, TEMAS);

  /* Un inciso por tema y vuelta a empezar. Cuando un tema se queda sin
     preguntas se cae de la rueda y los demás siguen: así una ronda con temas
     cortos llega a veinte igual, en vez de quedarse en catorce. */
  const ronda: Pregunta[] = [];
  const cursores = new Map(temas.map((t) => [t, 0]));
  let quedan = true;
  while (ronda.length < PREGUNTAS && quedan) {
    quedan = false;
    for (const tema of temas) {
      if (ronda.length >= PREGUNTAS) break;
      const lista = porTema.get(tema)!;
      const i = cursores.get(tema)!;
      if (i >= lista.length) continue;
      ronda.push(lista[i]);
      cursores.set(tema, i + 1);
      quedan = true;
    }
  }
  return ronda;
}

/** `06:42`, como en el prototipo. */
export function reloj(segundos: number): string {
  const s = Math.max(0, Math.round(segundos));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
