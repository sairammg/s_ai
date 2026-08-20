/**
 * El mazo del repaso: una sesión mezclada entre temas, no una ronda de un tema.
 *
 * La idea viene de GineSys, el sistema de Ginecología: en vez de elegir un tema
 * y molerlo, el mazo se arma de todo el temario y cada reactivo entra con un
 * peso. Caen más los de los temas que peor dominas y los asesinos, que es donde
 * está el examen. Practicar lo que ya sabes se siente productivo y no lo es.
 */

import type { Progreso } from "./progreso";

/** Cuántos reactivos trae una sesión. */
export const LARGO_SESION = 20;

/**
 * Dominio suavizado, entre 0 y 1.
 *
 * El suavizado (`+ 3` en el denominador) evita que dos aciertos de suerte
 * pongan un tema en 100 % y lo saquen del mazo. Un tema sin practicar vale 0:
 * dominio cero, peso máximo, es justo lo que hay que ver.
 */
export function dominioSuave(progreso: Progreso, temas: string[]): number {
  let intentos = 0;
  let aciertos = 0;
  for (const t of temas) {
    const d = progreso[t];
    if (!d) continue;
    intentos += d.intentos;
    aciertos += d.aciertos;
  }
  if (!intentos) return 0;
  return aciertos / (intentos + 3);
}

/** Peso de un reactivo: lo flojo pesa más, y el asesino pesa ×1.6 como siempre. */
export function pesoReactivo(
  progreso: Progreso,
  tema: string,
  asesino: boolean
): number {
  const suelo = 0.05; // un tema dominado sigue apareciendo de vez en cuando
  const flojera = Math.max(suelo, 1 - dominioSuave(progreso, [tema]));
  return flojera * (asesino ? 1.6 : 1);
}

/**
 * Muestreo ponderado SIN reemplazo: se saca uno, se quita del bombo y se
 * vuelve a sortear sobre lo que queda. Sin quitarlo, un tema muy flojo saldría
 * repetido y la sesión perdería la mezcla.
 */
export function armarMazo<T extends { tema: string; asesino?: boolean }>(
  candidatos: T[],
  progreso: Progreso,
  largo: number
): T[] {
  const bolsa = candidatos.map((q) => ({
    q,
    w: pesoReactivo(progreso, q.tema, !!q.asesino),
  }));
  const mazo: T[] = [];
  const n = Math.min(largo, bolsa.length);
  for (let k = 0; k < n; k++) {
    const total = bolsa.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    let i = 0;
    while (i < bolsa.length - 1 && (r -= bolsa[i].w) > 0) i++;
    mazo.push(bolsa.splice(i, 1)[0].q);
  }
  return mazo;
}
