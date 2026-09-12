/**
 * Importa los exámenes de la carpeta de Sairam a `data/simulacros.json`.
 *
 *   node scripts/importar-flashcards.mjs "/ruta/a/examenes farma s_ai"
 *
 * La carpeta trae `salida/examen_NN.json`, uno por examen, con 150 reactivos
 * de teoría y 5 problemas de laboratorio de 3 incisos (README_examenes.md).
 * Aquí se traducen al formato a mano que lee `/api/simulacros`
 * (`docs/simulacros-formato.md`), y el archivo queda con reactivos ESCRITOS,
 * no referencias: este contenido no vive en `contenido.json`.
 *
 * ── El tema ────────────────────────────────────────────────────────────────
 *
 * Los exámenes vienen con 23 temas finos (T01 Absorción … T23
 * Antihipertensivos) en cinco unidades. El dominio, «Lo fallado» y el plan
 * hablan en los temas del banco de la app, así que `tema` se traduce a esos
 * —U1 es «Generalidades y farmacocinética», U2 «Sistema autónomo»…— para que
 * un fallo en un simulacro sume al mismo tema que un fallo en Casos, y el
 * botón «Practicar» de «Lo fallado» abra algo. El tema fino se conserva en
 * `subtema`, que la pantalla enseña en el desglose sin usarlo para nada más.
 *
 * ── La explicación ─────────────────────────────────────────────────────────
 *
 * Cada reactivo trae UNA explicación —de la correcta— y no una por opción
 * como el banco de Casos. Va como `why` de la correcta; al fallar, el
 * resultado dice «La correcta era X» seguido de ese texto. En los problemas
 * la explicación es el procedimiento del cálculo y se repite en los tres
 * incisos, porque es el mismo problema.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const carpeta = process.argv[2];
/** `--parcial 2P` para los exámenes de otro parcial. */
const PARCIAL = (() => { const i = process.argv.indexOf("--parcial"); return i > 0 ? process.argv[i + 1] : "1P"; })();
if (!carpeta || !existsSync(join(carpeta, "salida"))) {
  console.error("Uso: node scripts/importar-flashcards.mjs <carpeta con salida/examen_NN.json>");
  process.exit(1);
}

const raiz = new URL("../", import.meta.url);

/** Unidad del examen → tema del banco de la app (`lib/temario.ts`). */
const TEMA_DE_UNIDAD = {
  1: "Generalidades y farmacocinética",
  2: "Sistema autónomo",
  3: "Sistema nervioso central",
  4: "Dolor e inflamación",
  5: "Diuréticos",
};
/* T23 Antihipertensivos va en la unidad 5 del examen pero en el banco es
   Cardiovascular; se respeta el banco para que el dominio no mienta. */
const TEMA_DE_CODIGO = { T23: "Cardiovascular" };

const temaDe = (codigo, unidad) => TEMA_DE_CODIGO[codigo] ?? TEMA_DE_UNIDAD[unidad] ?? "Sin tema";

/**
 * La explicación del examen empieza con «Respuesta: <la correcta>.» y el
 * resultado de la app ya dice «La correcta era <la correcta>» justo antes:
 * se quita ese arranque para no leer la misma respuesta dos veces seguidas.
 */
function sinRespuestaRepetida(why, correcta) {
  if (!why) return why;
  const limpio = why.replace(/^Respuesta:\s*/i, "");
  const t = correcta.trim().replace(/\.$/, "");
  if (limpio.toLowerCase().startsWith(t.toLowerCase())) {
    return limpio.slice(t.length).replace(/^[.\s]+/, "") || why;
  }
  return limpio;
}

/**
 * La explicación del examen trae, tras la nota específica, el párrafo del
 * fármaco: «X pertenece a la familia Y. Rasgo distintivo: … Uso clave: …
 * Ojo con: …». Se parte: la nota se queda como `why` y el párrafo se vuelve
 * la FICHA que abre la ventana emergente —con la tabla de su familia, la
 * misma del Farmadle—. Sin ese párrafo, la explicación va entera en `why`.
 */
function partirFicha(why) {
  if (!why) return { why, ficha: null };
  const m = why.match(/^(.*?)\s*([^.\s][^.]*?) pertenece a la familia (.+?)\. Rasgo distintivo: (.+?)\. Uso clave: (.+?)\. Ojo con: (.+?)\.?$/s);
  if (!m) return { why, ficha: null };
  const [, nota, farmaco, familia, rasgo, uso, ojo] = m;
  return { why: nota.trim() || why, ficha: { farmaco, familia, rasgo, uso, ojo } };
}

/** `{A, B, C, D}` + letra correcta → opciones del formato de la app. */
function opciones(op, correcta, why) {
  const letras = Object.keys(op).sort();
  if (!op[correcta]) throw new Error(`correcta «${correcta}» no está entre ${letras.join("")}`);
  return letras.map((L) =>
    L === correcta ? { t: op[L], ok: true, why: sinRespuestaRepetida(why, op[L]) } : { t: op[L] },
  );
}

/* ── El catálogo del Farmadle, para enlazar fármaco → familia ──────────────
   Los exámenes traen `farmaco` en poco más de la mitad de los reactivos y el
   párrafo de familia en menos. El resto se recupera desde las tablas: si la
   respuesta correcta es un fármaco del catálogo, ese es el fármaco; si no,
   el primero que aparezca en la pregunta o en la explicación. Y con el
   fármaco, su familia y su ficha salen de la fila de la tabla. Sin esto,
   1 259 reactivos se quedaban sin ventana de «Repasar sobre este fármaco». */
const catalogo = JSON.parse(readFileSync(new URL("data/farmadle-catalogo.json", raiz), "utf8"));
const normaliza = (x) => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Los nombres que caben en la primera celda: «Rivastigmina / galantamina»,
 *  «Levotiroxina (T4)», «Escopolamina (hioscina)». Cada uno por su primera
 *  palabra. */
function nombresDeCelda(celda) {
  /* Fuera lo que va entre paréntesis ANTES de partir: «Insulina regular
     (rápida)» daba «rapida» como nombre de fármaco, y con eso cualquier
     explicación que dijera «rápida» enlazaba a la insulina. */
  return normaliza(celda)
    .replace(/\([^)]*\)/g, " ")
    .split(/\s*(?:\/|,)\s*/)
    .map((x) => x.trim().split(/\s+/)[0])
    .filter((x) => x.length > 3);
}
const porNombre = new Map(); // primera palabra → { familia, fila }
for (const [familia, t] of Object.entries(catalogo.familias_tabla ?? {})) {
  for (const fila of t.filas) for (const nombre of nombresDeCelda(fila[0])) if (!porNombre.has(nombre)) porNombre.set(nombre, { familia, fila });
}
const nombresCatalogo = new Set((catalogo.farmaco ?? []).map((x) => normaliza(x).split(/\s+/)[0]));
const clave = (farmaco) => normaliza(farmaco).replace(/^(el|la|los|las)\s+/, "").split(/[\s(\/,]/)[0];

/** El fármaco de un reactivo que no lo trae: la respuesta correcta, si es
 *  un fármaco del catálogo. Y nada más: antes se tomaba el primer fármaco
 *  que apareciera en el texto, y una pregunta sobre la albúmina abría la
 *  ventana de la warfarina porque la explicación la mencionaba. Sairam lo
 *  vio en producción: «cuando se trate de fichas diferentes a fármacos
 *  quiero que se hable de la albúmina o de la ficha en concreto». */
function inferirFarmaco(t) {
  const ok = t.opciones[t.correcta] ?? "";
  const k = clave(ok);
  if (porNombre.has(k) || nombresCatalogo.has(k)) return ok.replace(/\s*\(.*$/, "").trim();
  return "";
}

/**
 * La ficha de CONCEPTO, para el reactivo que no es de un fármaco: el título
 * es la respuesta correcta (la albúmina, el volumen de distribución, la
 * cinética de orden cero…) y, como apoyo, los fármacos con tabla que el
 * reactivo menciona —hasta cuatro, sin repetir—, para que la ventana pueda
 * enseñar «fármacos relacionados» con su fila.
 */
function conceptoDe(t) {
  const ok = (t.opciones[t.correcta] ?? "").replace(/\s*\(.*$/, "").trim();
  const texto = normaliza(`${t.pregunta} ${t.explicacion ?? ""}`);
  const vistos = new Set();
  const relacionados = [];
  for (const w of texto.split(/[^a-z0-9]+/)) {
    if (w.length <= 4 || !porNombre.has(w) || vistos.has(w)) continue;
    vistos.add(w);
    const { familia, fila } = porNombre.get(w);
    relacionados.push({ farmaco: fila[0].replace(/\s*\(.*$/, "").split("/")[0].trim(), familia });
    if (relacionados.length >= 4) break;
  }
  return { concepto: ok || t.tema_titulo, relacionados };
}

/** La ficha desde la fila de la tabla, cuando el examen no la trae. */
function fichaDesdeTabla(farmaco) {
  const hit = porNombre.get(clave(farmaco));
  if (!hit) return null;
  return { familia: hit.familia, ficha: { rasgo: hit.fila[1] ?? "", uso: hit.fila[2] ?? "", ojo: hit.fila[3] ?? "" } };
}

const examenes = [];
let totalPreguntas = 0;
let totalIncisos = 0;

for (let n = 1; n <= 20; n++) {
  const ruta = join(carpeta, "salida", `examen_${String(n).padStart(2, "0")}.json`);
  if (!existsSync(ruta)) { console.warn(`falta ${ruta}; el hueco ${n} queda vacío`); examenes.push({ n, nombre: `Simulacro ${n}`, semilla: 20260911 + n, minutos: 150, preguntas: [], problemas: [] }); continue; }
  const e = JSON.parse(readFileSync(ruta, "utf8"));

  const preguntas = (e.teoria ?? []).map((t) => {
    const { why, ficha } = partirFicha(t.explicacion);
    /* El fármaco: el del examen, el de la ficha, o el que se infiere del
       reactivo. Y la familia con su ficha: la del examen si la trae, o la
       fila de la tabla del catálogo. Sin fármaco no hay ventana. */
    const farmaco = t.farmaco || ficha?.farmaco || inferirFarmaco(t);
    const desdeTabla = farmaco && !ficha ? fichaDesdeTabla(farmaco) : null;
    const familia = ficha?.familia ?? desdeTabla?.familia;
    const fichaFinal = ficha ? { rasgo: ficha.rasgo, uso: ficha.uso, ojo: ficha.ojo } : desdeTabla?.ficha;
    /* Sin fármaco, la ventana es del concepto. */
    const { concepto, relacionados } = farmaco ? { concepto: "", relacionados: [] } : conceptoDe(t);
    return {
      tema: temaDe(t.tema, t.unidad),
      subtema: t.tema_titulo,
      parcial: "1P",
      vineta: "",
      q: t.pregunta,
      opts: opciones(t.opciones, t.correcta, why),
      ...(farmaco ? { farmaco } : {}),
      ...(familia ? { familia } : {}),
      ...(fichaFinal ? { ficha: fichaFinal } : {}),
      ...(concepto ? { concepto } : {}),
      ...(relacionados.length ? { relacionados } : {}),
    };
  });

  const problemas = (e.laboratorio ?? []).map((l) => ({
    tema: temaDe(l.tema, l.unidad),
    subtema: l.tema_titulo,
    parcial: "1P",
    vineta: l.titulo ? `${l.titulo}. ${l.problema}` : l.problema,
    incisos: l.incisos.map((inc) => ({
      q: inc.pregunta,
      opts: opciones(inc.opciones, inc.correcta, l.explicacion),
    })),
  }));

  totalPreguntas += preguntas.length;
  totalIncisos += problemas.reduce((a, p) => a + p.incisos.length, 0);

  examenes.push({
    n,
    nombre: `Simulacro ${n}`,
    /* De qué parcial es: la app enseña solo los del bloque puesto. Los de
       la carpeta de hoy son todos del primero; cuando lleguen los del
       segundo, se importan con otro valor. */
    parcial: PARCIAL,
    semilla: 20260911 + n,
    minutos: 150,
    preguntas,
    problemas,
  });
}

/* Conserva los exámenes de OTROS parciales que ya estén en el archivo: este
   importador solo manda sobre los del suyo (`PARCIAL`). */
let previos = [];
try { previos = (JSON.parse(readFileSync(new URL("data/simulacros.json", raiz), "utf8")).examenes ?? []).filter((e) => e.parcial && e.parcial !== PARCIAL); } catch {}
writeFileSync(
  new URL("data/simulacros.json", raiz),
  JSON.stringify({
    generado: new Date().toISOString().slice(0, 10),
    fuente: "examenes farma s_ai/salida (importado con scripts/importar-flashcards.mjs) + lotes de otros parciales",
    examenes: [...examenes, ...previos],
  }),
);

const conFicha = examenes.reduce((a, e) => a + e.preguntas.filter((p) => p.ficha).length, 0);
const conTabla = examenes.reduce((a, e) => a + e.preguntas.filter((p) => p.familia && catalogo.familias_tabla[p.familia]).length, 0);
const conConcepto = examenes.reduce((a, e) => a + e.preguntas.filter((p) => p.concepto).length, 0);
console.log(`con tabla comparativa: ${conTabla} · de concepto: ${conConcepto}`);
const conFarmaco = examenes.reduce((a, e) => a + e.preguntas.filter((p) => p.farmaco).length, 0);
console.log(`${examenes.length} exámenes · ${totalPreguntas} preguntas + ${totalIncisos} incisos de problemas · ${conFarmaco} con fármaco · ${conFicha} con ficha de familia`);
