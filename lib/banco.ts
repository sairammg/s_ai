/**
 * Lo que tiene el banco, en las palabras con las que se le promete al alumno.
 *
 * Antes vivía aquí un solo número —864 elementos— y eso era hablarle al alumno
 * en el idioma de la base de datos. «864 elementos» no le dice si le alcanza
 * para el parcial; «518 casos clínicos» sí.
 *
 * Todos salen de `data/contenido.json` y se recalculan con:
 *   node scripts/contar-banco.mjs
 *
 * Estos números se le prometen a quien paga: si el banco crece y estos no, la
 * app miente. Corre el script cada vez que edites el banco.
 */

/** Preguntas contestables: incisos de opción múltiple más las de escribir. */
export const PREGUNTAS = 751;

/** Viñetas que describen a un paciente. Las de aula no cuentan como caso. */
export const CASOS_CLINICOS = 518;

export const FLASHCARDS = 154;

export const TEMAS = 31;

/** Los que más caen y más se fallan. Pesan ×1.6 en el dominio. */
export const ASESINOS = 360;

/**
 * El conteo crudo del archivo. **No se le enseña al alumno**: es para cuadrar
 * el banco, no para venderlo.
 */
export const TOTAL_ELEMENTOS = 864;

/**
 * «Más de 500», no «518». Un número redondo se lee como promesa y uno exacto
 * como inventario — y de paso aguanta que el banco crezca sin volver a mentir.
 */
export function masDe(n: number): string {
  const paso = n >= 1000 ? 500 : n >= 200 ? 100 : 50;
  return `más de ${Math.floor(n / paso) * paso}`;
}
