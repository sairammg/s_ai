/**
 * Arma 20 exámenes sobre el banco y los escribe en `data/simulacros.json`.
 *
 *   node scripts/generar-simulacros.mjs
 *
 * ── NO ES LA FUENTE DE LAS FLASHCARDS. SOBRESCRIBE EL ARCHIVO. ─────────────
 *
 * El 9 de septiembre de 2026 Sairam pidió vaciar estos exámenes para meter
 * su propio contenido a mano (formato en `docs/flashcards-formato.md`).
 * Correr esto PISA `data/simulacros.json` con veinte exámenes armados sobre
 * el banco. Se conserva como respaldo —si algún día hace falta rellenar
 * huecos con el banco— y como referencia del formato por referencia
 * `{ i, h }` que la API sigue aceptando. No lo corras sin querer.
 *
 * ── Qué es un simulacro ────────────────────────────────────────────────────
 *
 * El formato que pidió Sairam el 9 de septiembre de 2026: 150 preguntas de
 * opción múltiple más 5 problemas de cálculo de 3 incisos cada uno — 165
 * reactivos por examen, 20 exámenes. Las preguntas salen de `CASOS_TEORIA`
 * (553 viñetas, una pregunta cada una) y los problemas de `CASOS` (los 22 de
 * lab, de los que 18 tienen tres incisos o más).
 *
 * ── Por qué se REFERENCIA el banco y no se copia ───────────────────────────
 *
 * El archivo guarda ÍNDICES, no reactivos. Copiar 3 000 preguntas dejaría dos
 * bancos que divergen en cuanto alguien corrija una explicación en
 * `contenido.json` —y el banco se corrige a media semana de examen—. Con
 * índices hay una sola verdad. Cada referencia lleva además el hash de su
 * pregunta: si el banco se reordena y el índice apunta a otra cosa,
 * `/api/simulacros` lo detecta y descarta el reactivo en vez de servir una
 * pregunta con la clave de otra. Cuando eso pase, se vuelve a correr esto.
 *
 * ── Por qué es DETERMINISTA ────────────────────────────────────────────────
 *
 * La semilla es fija. Dos alumnos con el simulacro 7 tienen el mismo
 * simulacro 7 —es lo que hace que se lo cuenten en el pasillo—, y correr el
 * script dos veces no cambia ningún examen ya resuelto.
 *
 * ── Cómo se reparte ────────────────────────────────────────────────────────
 *
 * 553 preguntas no dan para 20 × 150 sin repetir: cada pregunta cae en unos
 * cinco exámenes. Lo que sí se controla es que caiga PAREJO: cada tema tiene su
 * baraja, barajada una vez, y los exámenes van tomando de ella en rueda, así
 * que ninguna pregunta se repite dentro de un examen ni sale diez veces
 * mientras otra sale cero. Dentro de cada examen los temas pesan lo que pesan
 * en el banco: si Antibióticos es el 10 % del banco, es el 10 % del examen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const SEMILLA = 20260911; // la fecha del parcial, para que sea memorable y fija
const EXAMENES = 20;
const PREGUNTAS = 150;
const PROBLEMAS = 5;
const INCISOS = 3;

const raiz = new URL("../", import.meta.url);
const banco = JSON.parse(readFileSync(new URL("data/contenido.json", raiz), "utf8"));

/* mulberry32: un generador chico y reproducible. `Math.random` no acepta
   semilla y aquí la semilla es el punto. */
function generador(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function barajar(arr, azar) {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** El mismo hash que usa la API para comprobar que el índice sigue apuntando
 *  a la misma pregunta. Espacios normalizados, como `lib/hilo.ts`. */
const hash = (texto) =>
  createHash("md5").update(String(texto).trim().replace(/\s+/g, " ")).digest("hex").slice(0, 10);

const azar = generador(SEMILLA);

/* ── Las preguntas: una baraja por tema ──────────────────────────────────── */
const teoria = banco.CASOS_TEORIA;
const porTema = new Map();
teoria.forEach((c, i) => {
  if (!c.incisos?.length) return;
  if (!porTema.has(c.tema)) porTema.set(c.tema, []);
  porTema.get(c.tema).push(i);
});
const temas = [...porTema.keys()];
const barajas = new Map(temas.map((t) => [t, { orden: barajar(porTema.get(t), azar), cursor: 0 }]));
const totalTeoria = temas.reduce((a, t) => a + porTema.get(t).length, 0);

/** Cuántas preguntas de cada tema lleva un examen: proporcional al banco, con
 *  resto mayor para que sumen exactamente 150. */
function cupoPorTema() {
  const crudo = temas.map((t) => ({ t, x: (porTema.get(t).length / totalTeoria) * PREGUNTAS }));
  const cupo = new Map(crudo.map(({ t, x }) => [t, Math.floor(x)]));
  let faltan = PREGUNTAS - [...cupo.values()].reduce((a, b) => a + b, 0);
  for (const { t } of crudo.sort((a, b) => (b.x % 1) - (a.x % 1))) {
    if (faltan <= 0) break;
    cupo.set(t, cupo.get(t) + 1);
    faltan--;
  }
  return cupo;
}

/** Toma `n` de la baraja del tema, en rueda: al agotarla se vuelve a barajar y
 *  se sigue, cuidando no repetir dentro del mismo examen. */
function tomar(tema, n) {
  const b = barajas.get(tema);
  const salida = [];
  const usados = new Set();
  while (salida.length < n) {
    if (b.cursor >= b.orden.length) {
      b.orden = barajar(b.orden, azar);
      b.cursor = 0;
    }
    const i = b.orden[b.cursor++];
    if (usados.has(i)) continue;
    usados.add(i);
    salida.push(i);
  }
  return salida;
}

/* ── Los problemas: los de tres incisos o más ────────────────────────────── */
const lab = banco.CASOS;
const problemasValidos = lab
  .map((c, i) => ({ i, n: c.incisos?.length ?? 0 }))
  .filter((p) => p.n >= INCISOS)
  .map((p) => p.i);
let barajaLab = barajar(problemasValidos, azar);
let cursorLab = 0;

function tomarProblemas(n) {
  const salida = [];
  const usados = new Set();
  while (salida.length < n) {
    if (cursorLab >= barajaLab.length) { barajaLab = barajar(barajaLab, azar); cursorLab = 0; }
    const i = barajaLab[cursorLab++];
    if (usados.has(i)) continue;
    usados.add(i);
    salida.push(i);
  }
  return salida;
}

/* ── Armar ───────────────────────────────────────────────────────────────── */
const examenes = [];
for (let n = 1; n <= EXAMENES; n++) {
  const cupo = cupoPorTema();
  const preguntas = [];
  for (const t of temas) for (const i of tomar(t, cupo.get(t))) preguntas.push(i);
  const orden = barajar(preguntas, azar).map((i) => ({ i, h: hash(teoria[i].incisos[0].q) }));

  const problemas = tomarProblemas(PROBLEMAS).map((i) => ({
    i,
    h: hash(lab[i].vineta),
    /* Los tres primeros incisos, siempre: el único caso de cuatro pierde el
       último para que los cinco problemas pesen lo mismo. */
    incisos: [0, 1, 2].slice(0, INCISOS),
  }));

  examenes.push({
    n,
    nombre: `Simulacro ${n}`,
    /* La semilla con la que el navegador baraja las opciones de ESTE examen.
       Fija, para que al retomarlo las opciones estén donde el alumno las dejó. */
    semilla: SEMILLA + n,
    preguntas: orden,
    problemas,
  });
}

const salida = {
  generado: new Date().toISOString().slice(0, 10),
  semilla: SEMILLA,
  formato: { preguntas: PREGUNTAS, problemas: PROBLEMAS, incisos: INCISOS },
  examenes,
};
writeFileSync(new URL("data/simulacros.json", raiz), JSON.stringify(salida));

/* ── Cuadrar ─────────────────────────────────────────────────────────────── */
const usoPregunta = new Map();
for (const e of examenes) for (const p of e.preguntas) usoPregunta.set(p.i, (usoPregunta.get(p.i) ?? 0) + 1);
const usos = [...usoPregunta.values()];
const usoProblema = new Map();
for (const e of examenes) for (const p of e.problemas) usoProblema.set(p.i, (usoProblema.get(p.i) ?? 0) + 1);

let solapeMax = 0;
for (let a = 0; a < examenes.length; a++)
  for (let b = a + 1; b < examenes.length; b++) {
    const A = new Set(examenes[a].preguntas.map((p) => p.i));
    const s = examenes[b].preguntas.filter((p) => A.has(p.i)).length;
    solapeMax = Math.max(solapeMax, s);
  }

for (const e of examenes) {
  const ids = new Set(e.preguntas.map((p) => p.i));
  if (ids.size !== PREGUNTAS) throw new Error(`Simulacro ${e.n}: pregunta repetida`);
  if (new Set(e.problemas.map((p) => p.i)).size !== PROBLEMAS) throw new Error(`Simulacro ${e.n}: problema repetido`);
}

console.log(`${examenes.length} simulacros · ${PREGUNTAS} preguntas + ${PROBLEMAS}×${INCISOS} incisos = ${PREGUNTAS + PROBLEMAS * INCISOS} reactivos cada uno`);
console.log(`preguntas distintas usadas: ${usoPregunta.size} de ${totalTeoria} · cada una sale entre ${Math.min(...usos)} y ${Math.max(...usos)} veces`);
console.log(`problemas distintos usados: ${usoProblema.size} de ${problemasValidos.length} válidos (${lab.length} en el banco)`);
console.log(`solape máximo entre dos simulacros: ${solapeMax} preguntas de ${PREGUNTAS}`);
