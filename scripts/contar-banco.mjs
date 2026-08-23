/**
 * Cuenta el banco y escupe los números que la app le promete al alumno.
 *
 *   node scripts/contar-banco.mjs
 *
 * Existe porque estos números se le prometen a quien paga. Estaban escritos a
 * mano en cuatro lugares y al crecer el banco los cuatro quedaron mintiendo;
 * ahora viven en `lib/banco.ts`, pero un solo lugar equivocado sigue siendo un
 * lugar equivocado. Esto los vuelve a calcular en un segundo.
 */
import { readFileSync } from "node:fs";

const b = JSON.parse(readFileSync(new URL("../data/contenido.json", import.meta.url), "utf8"));

const incisos = (k) => b[k].reduce((a, c) => a + c.incisos.length, 0);

// Una viñeta cuenta como caso clínico cuando describe a un paciente. Las que
// no —«en una clase se explica que…»— son teoría con contexto, y venderlas
// como casos clínicos es prometer de más.
const PACIENTE = /paciente|masculino|femenino|años|acude|ingresa|hospital|consulta/i;
const conPaciente = (k) => b[k].filter((x) => PACIENTE.test(x.vineta || "")).length;

const preguntas = incisos("CASOS") + incisos("CASOS_TEORIA") + b.DR_CASOS.length;
const casos = conPaciente("CASOS") + conPaciente("CASOS_TEORIA") + conPaciente("DR_CASOS");
const temas = new Set(
  ["CASOS", "CASOS_TEORIA", "DR_CASOS", "FLASHCARDS"].flatMap((k) => b[k].map((x) => x.tema))
).size;
const asesinos =
  b.CASOS_TEORIA.filter((x) => x.asesino).length +
  b.DR_CASOS.filter((x) => x.asesino).length +
  b.FLASHCARDS.filter((x) => x.killer).length;

console.log(`PREGUNTAS       ${preguntas}   (opción múltiple + escribir)`);
console.log(`CASOS_CLINICOS  ${casos}   (viñetas que describen a un paciente)`);
console.log(`FLASHCARDS      ${b.FLASHCARDS.length}`);
console.log(`TEMAS           ${temas}`);
console.log(`ASESINOS        ${asesinos}`);
console.log(`TOTAL_ELEMENTOS ${Object.values(b).reduce((a, v) => a + v.length, 0)}`);
