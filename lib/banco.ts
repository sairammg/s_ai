/**
 * Lo que tiene el banco, en las palabras con las que se le promete al alumno.
 *
 * Antes vivía aquí un solo número —864 elementos— y eso era hablarle al alumno
 * en el idioma de la base de datos. «864 elementos» no le dice si le alcanza
 * para el parcial; «519 casos clínicos» sí.
 *
 * Todos salen de `data/contenido.json` y se recalculan con:
 *   node scripts/contar-banco.mjs
 *
 * Estos números se le prometen a quien paga: si el banco crece y estos no, la
 * app miente. Corre el script cada vez que edites el banco.
 */

/** Preguntas contestables: incisos de opción múltiple más las de escribir.
 *
 *  751 → 1 136 el 12 de septiembre de 2026, al entrar el banco del segundo
 *  parcial (`scripts/importar-2p.mjs`): 300 reactivos de teoría, 55 de ellos
 *  también como «escribir el fármaco», y 10 problemas de lab de 3 incisos. */
export const PREGUNTAS = 1136;

/** Viñetas que describen a un paciente. Las de aula no cuentan como caso.
 *
 *  518 → 519 al arreglar el caso de la difenhidramina. No se añadió ningún
 *  caso: la viñeta decía «Niño pequeño (o un anciano)» y ninguna de esas
 *  palabras entra en el patrón de `contar-banco.mjs`, que busca «paciente,
 *  masculino, femenino, años, acude, ingresa, hospital, consulta». Al
 *  comprometerla con «Niño de 3 años» pasó a contar. El script tenía razón
 *  antes y la tiene ahora: aquello no describía a un paciente. */
export const CASOS_CLINICOS = 572;

export const FLASHCARDS = 154;

/** Los casos del Farmadle: viñeta, sospecha diagnóstica y cuatro pistas.
 *  Se cuentan al exportar: `python3 scripts/farmadle/exportar.py`.
 *  **No se le enseña al alumno**: ver `CASOS_FARMADLE_ANUNCIO`. */
export const CASOS_FARMADLE = 200;

/**
 * Lo que se anuncia del Farmadle. Sairam pidió que no fuera el conteo
 * exacto —«que no se refleje el trabajo detrás»— sino un piso: «+150». Es
 * la única cifra del banco que se escribe así, y por eso vive aquí y no en
 * las dos pantallas que la enseñan.
 */
export const CASOS_FARMADLE_ANUNCIO = "+150";

export const TEMAS = 31;

/** Los que más caen y más se fallan. Pesan ×1.6 en el dominio. */
export const ASESINOS = 360;

/**
 * El conteo crudo del archivo. **No se le enseña al alumno**: es para cuadrar
 * el banco, no para venderlo.
 */
export const TOTAL_ELEMENTOS = 1229;

/**
 * «Más de 500», no «519». Un número redondo se lee como promesa y uno exacto
 * como inventario — y de paso aguanta que el banco crezca sin volver a mentir.
 */
export function masDe(n: number): string {
  const paso = n >= 1000 ? 500 : n >= 200 ? 100 : 50;
  return `más de ${Math.floor(n / paso) * paso}`;
}

/**
 * Los exámenes simulacros: completos y con tiempo, para los planes de pago.
 * Veinte huecos en `data/simulacros.json`, y el contenido lo pone Sairam —el
 * 9 de septiembre de 2026 pidió vaciar los que se armaron sobre el banco—.
 * Cuántas preguntas trae cada uno lo dice el archivo, no una constante.
 */
export const SIMULACROS = 20;
