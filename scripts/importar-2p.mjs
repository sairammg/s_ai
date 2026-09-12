/**
 * Importa el banco del segundo parcial (`~/Downloads/sailab_2p`) al banco de
 * la app, `data/contenido.json`.
 *
 *   node scripts/importar-2p.mjs "$HOME/Downloads/sailab_2p"
 *
 * Sairam, 12 de septiembre de 2026: «agrega todo el contenido de banco de
 * teoría y de lab en sus respectivos apartados; que sea un lote en Casos;
 * repártelos ahí en opción múltiple, en repaso y en escribir el fármaco».
 *
 * Qué entra y a dónde:
 *
 *   300 reactivos de teoría  → CASOS_TEORIA  (Opción múltiple y Repaso)
 *   los que preguntan por un
 *   fármaco concreto         → DR_CASOS      (Escribir el fármaco y Repaso),
 *                              además de quedar en opción múltiple
 *   10 problemas de lab      → CASOS         (Lab, con sus 3 incisos)
 *
 * El texto se copia tal cual —el README del paquete lo pide y es la regla de
 * la casa: la app no reescribe farmacología—. Lo único que se transforma es
 * la forma: `enunciado` → `q`, `opciones{a..d}` + `correcta` → `opts[{t, ok}]`,
 * `explicacion` → `why` de la correcta, `trampa` → `why` de las incorrectas,
 * `procedimiento` y `error_asociado[letra]` → `why` por inciso en lab.
 *
 * Los temas del paquete son los del cronograma y se traducen a los temas del
 * banco de la app —«Antiarrítmicos» cae en «Cardiovascular»— con su
 * `concepto`, que es lo que usa el filtro por parcial (`lib/temario.ts`).
 * Dos conceptos son nuevos y tapan dos «Próximamente» del segundo parcial:
 * `antidiabeticos_orales` y `laxantes_procineticos`.
 *
 * Es idempotente: cada reactivo conserva su `id` del paquete (CV-001,
 * LAB-2P-001…) y si ya está en el banco no se vuelve a meter. Así los lotes
 * siguientes se importan con el mismo comando. Después de correrlo:
 *
 *   node scripts/contar-banco.mjs   → y copiar los números a lib/banco.ts
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const carpeta = process.argv[2];
if (!carpeta) { console.error("Uso: node scripts/importar-2p.mjs <carpeta sailab_2p>"); process.exit(1); }

const raiz = new URL("../", import.meta.url);
const rutaBanco = new URL("data/contenido.json", raiz);
const banco = JSON.parse(readFileSync(rutaBanco, "utf8"));
const catalogo = JSON.parse(readFileSync(new URL("data/farmadle-catalogo.json", raiz), "utf8"));

/* ── Tema del cronograma → tema del banco + concepto ─────────────────────── */
const MAPA = {
  "Antiarrítmicos":                                   ["Cardiovascular", "antiarritmicos"],
  "Dilatadores coronarios":                           ["Cardiovascular", "dilatadores_coronarios"],
  "Insuficiencia cardiaca":                           ["Cardiovascular", "insuf_cardiaca"],
  "Anticoagulantes y fibrinolíticos":                 ["Sangre y hemostasia", "anticoagulantes"],
  "Antiplaquetarios y expansores de volumen":         ["Sangre y hemostasia", "antiplaquetarios"],
  "Dislipidemias":                                    ["Cardiovascular", "dislipidemias"],
  "Glucocorticoides":                                 ["Endocrino y metabolismo", "glucocorticoides"],
  "Insulina y análogos":                              ["Endocrino y metabolismo", "insulina"],
  "Biguanidas, sulfonilureas y otros antidiabéticos": ["Endocrino y metabolismo", "antidiabeticos_orales"],
  "Hormonas tiroideas y antitiroideos":               ["Endocrino y metabolismo", "tiroides"],
  "Inductores e inhibidores del trabajo de parto":    ["Endocrino y metabolismo", "utero"],
  "Antianémicos":                                     ["Sangre y hemostasia", "antianemicos"],
  "Antitusígenos, mucolíticos y expectorantes":       ["Respiratorio y digestivo", "tos_expectorantes"],
  "Asma":                                             ["Respiratorio y digestivo", "asma"],
  "Antiácidos":                                       ["Respiratorio y digestivo", "antiacidos"],
  "Catárticos, laxantes, antidiarreicos y procinéticos": ["Respiratorio y digestivo", "laxantes_procineticos"],
  "Antieméticos y antiespasmódicos":                  ["Respiratorio y digestivo", "antiemeticos"],
  "Generalidades de quimioterapia y penicilinas":     ["Antibióticos", "penicilinas"],
  "Cefalosporinas y otros betalactámicos":            ["Antibióticos", "cefalosporinas"],
  "Sulfonamidas, quinolonas, nitrofurantoína, fosfomicina y metenamina": ["Antibióticos", "sulfas_quinolonas"],
  "Tetraciclinas, aminoglucósidos y cloranfenicol":   ["Antibióticos", "tetraciclinas_aminoglucosidos"],
};
/* Los de lab van a los temas de lab que ya existen en `TEMARIO.lab` (2P). */
const MAPA_LAB = {
  "Normalidad": "Molaridad y normalidad",
  "Molaridad": "Molaridad y normalidad",
  "Miliequivalentes y LEC": "Reposición de electrolitos",
};

/* ── ¿La respuesta correcta es un fármaco? (para «Escribir el fármaco») ──── */
const normaliza = (x) => String(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/* Solo los NOMBRES del catálogo del Farmadle (457 fármacos), no las filas de
   las tablas: ahí caben clases —«Fluoroquinolonas (comparación)»— y una
   clase no se «escribe» como fármaco. */
const nombres = new Set((catalogo.farmaco ?? []).map((n) => normaliza(n).split(/\s+/)[0]));
/* Clases y genéricos que el catálogo trae como nombre pero no son UN fármaco. */
const NO_ES_FARMACO = new Set(["aine", "aines", "insulina", "penicilina", "sulfato", "acido", "sales", "suero", "vacuna", "solucion", "hierro"]);
const VIAS = /\s+(iv|im|sc|vo|oral|intravenos[ao]|subcut[aá]ne[ao]|inhalad[ao]|t[oó]pic[ao]|nasal|rectal)$/i;
/*
 * «Adenosina IV» → ans «Adenosina» con alias «Adenosina IV»; «Sulfato
 * ferroso» → ans «Sulfato ferroso» (el nombre entero, porque la primera
 * palabra sola no es un fármaco); «Fluoroquinolonas» → no entra. La opción
 * tiene que ser corta (hasta tres palabras) y su primera palabra estar en el
 * catálogo; `esCorrecta` (lib/practica.ts) acepta el alias y el prefijo.
 */
function farmacoDe(texto) {
  const limpio = String(texto).replace(/\(.*?\)/g, "").replace(/[,.;:]$/, "").trim();
  /* «Penicilina con tetraciclina», «Difenhidramina o biperideno»: dos
     fármacos no se escriben como uno. */
  if (/\s(con|o|y|\+|\/|más)\s/i.test(limpio) || /\+|\//.test(limpio)) return null;
  const palabras = limpio.split(/\s+/);
  if (palabras.length > 3) return null;
  const w = normaliza(palabras[0]).replace(/[^a-z0-9]/g, "");
  if (!nombres.has(w)) return null;
  /* Plural = clase («Cefalosporinas», «Tiazidas»). */
  if (/s$/.test(w) && !nombres.has(w.replace(/s$/, "")) && !/^(nitratos)$/.test(w) && palabras.length === 1) return null;
  if (NO_ES_FARMACO.has(w)) {
    /* «Sulfato ferroso», «Ácido fólico», «Insulina glargina»: vale con apellido. */
    return palabras.length >= 2 ? { ans: limpio, alias: [] } : null;
  }
  const sinVia = limpio.replace(VIAS, "").trim();
  const ans = sinVia.split(/\s+/).length <= 2 ? sinVia : palabras[0];
  const alias = normaliza(limpio) !== normaliza(ans) ? [limpio] : [];
  return { ans, alias };
}

/* Un mini-caso trae el caso y la pregunta en el mismo `enunciado`: la última
   oración es la pregunta («Fármaco de primera elección:»), lo anterior es la
   viñeta. Una pregunta directa no tiene viñeta. */
function partir(r) {
  if (r.tipo !== "mini_caso") return { vineta: "", q: r.enunciado };
  const m = r.enunciado.match(/^(.*[.!?])\s+([^.!?]+[:?])\s*$/s);
  if (!m) return { vineta: "", q: r.enunciado };
  return { vineta: m[1].trim(), q: m[2].trim() };
}

const yaEstan = new Set([
  ...banco.CASOS_TEORIA.map((x) => x.id), ...banco.DR_CASOS.map((x) => x.id), ...banco.CASOS.map((x) => x.id),
].filter(Boolean));

let nTeoria = 0, nEscribir = 0, nLab = 0, saltados = 0;
const temasNuevos = new Set();

/* ── Teoría ──────────────────────────────────────────────────────────────── */
const dirTeoria = join(carpeta, "banco_2p", "teoria");
for (const archivo of readdirSync(dirTeoria).filter((f) => f.endsWith(".json")).sort()) {
  const f = JSON.parse(readFileSync(join(dirTeoria, archivo), "utf8"));
  for (const r of f.reactivos) {
    if (yaEstan.has(r.id)) { saltados++; continue; }
    const mapa = MAPA[r.tema];
    if (!mapa) { console.error(`${r.id}: tema sin mapa «${r.tema}»`); process.exit(1); }
    const [tema, concepto] = mapa;
    const { vineta, q } = partir(r);
    const letras = Object.keys(r.opciones).sort();
    const opts = letras.map((L) => (L === r.correcta
      ? { t: r.opciones[L], ok: true, why: r.explicacion }
      : { t: r.opciones[L], why: r.trampa ? `Trampa: ${r.trampa}` : undefined }));

    banco.CASOS_TEORIA.push({
      id: r.id, parcial: "2P", tema, concepto, asesino: false, dif: "media",
      lote: f.lote, tipo: r.tipo, subtema: r.tema,
      vineta, incisos: [{ q, opts }],
    });
    nTeoria++;
    temasNuevos.add(tema);

    /* Escribir el fármaco: solo si la correcta ES un fármaco. */
    const farmaco = farmacoDe(r.opciones[r.correcta]);
    if (farmaco) {
      banco.DR_CASOS.push({
        id: r.id, tema, parcial: "2P", asesino: false, concepto, subtema: r.tema,
        vineta: vineta ? `${vineta} ${q}` : q,
        q: "¿Qué fármaco es?",
        ans: farmaco.ans, alias: farmaco.alias, exp: r.explicacion,
      });
      nEscribir++;
    }
  }
}

/* ── Laboratorio ─────────────────────────────────────────────────────────── */
const dirLab = join(carpeta, "banco_2p", "laboratorio");
for (const archivo of readdirSync(dirLab).filter((f) => f.endsWith(".json")).sort()) {
  const f = JSON.parse(readFileSync(join(dirLab, archivo), "utf8"));
  for (const p of f.problemas) {
    if (yaEstan.has(p.id)) { saltados++; continue; }
    const tema = MAPA_LAB[p.tema];
    if (!tema) { console.error(`${p.id}: tema de lab sin mapa «${p.tema}»`); process.exit(1); }
    banco.CASOS.push({
      id: p.id, parcial: "2P", tema, subtema: `${p.tema} · ${p.subtema}`, lote: f.lote,
      vineta: p.enunciado,
      incisos: p.incisos.map((inc) => {
        const letras = Object.keys(inc.opciones).sort();
        return {
          q: inc.pregunta,
          opts: letras.map((L) => (L === inc.correcta
            ? { t: inc.opciones[L], ok: true, why: inc.procedimiento }
            : { t: inc.opciones[L], why: inc.error_asociado?.[L] ? `Error: ${inc.error_asociado[L]}.` : undefined })),
        };
      }),
    });
    nLab++;
  }
}

writeFileSync(rutaBanco, JSON.stringify(banco));
console.log(`teoría: ${nTeoria} a CASOS_TEORIA · ${nEscribir} de ellos también a DR_CASOS (escribir el fármaco) · lab: ${nLab} problemas a CASOS · ya estaban: ${saltados}`);
console.log(`temas del banco tocados: ${[...temasNuevos].join(" · ")}`);
console.log(`totales: CASOS_TEORIA ${banco.CASOS_TEORIA.length} · DR_CASOS ${banco.DR_CASOS.length} · CASOS ${banco.CASOS.length}`);
