/**
 * Mete los simulacros del segundo parcial a `data/simulacros.json`.
 *
 *   python3 "$HOME/Downloads/sailab_2p/tools/armar_examenes_2p.py" --n 20 --salida /tmp/examenes_2p --semilla 2026
 *   node scripts/importar-simulacros-2p.mjs /tmp/examenes_2p
 *
 * El paquete del 2P (README_CLAUDE_CODE.md, paso 3) trae su propio
 * ensamblador: respeta el blueprint por tema, rota los lotes, baraja opciones
 * y balancea letras. No se reescriben esas reglas aquí; se toma su salida
 * —un `examen_2p_NN.json` por examen, 150 reactivos + 5 problemas— y se
 * traduce al formato a mano de `docs/simulacros-formato.md`, igual que hizo
 * `importar-flashcards.mjs` con los del primero.
 *
 * Los exámenes entran con `parcial: "2P"` y `n` del 21 al 40 —el `n` es la
 * llave del avance guardado del alumno y no puede chocar con los del 1P—,
 * pero se llaman «Simulacro 1» a «Simulacro 20» porque dentro de su pestaña
 * son eso. Cada reactivo lleva su fármaco y su ficha del catálogo del
 * Farmadle, o su concepto si la respuesta no es un fármaco (la misma regla
 * que en el 1P). Correrlo otra vez sustituye los del 2P y deja los demás.
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const carpeta = process.argv[2];
if (!carpeta) { console.error("Uso: node scripts/importar-simulacros-2p.mjs <carpeta con examen_2p_NN.json>"); process.exit(1); }

const raiz = new URL("../", import.meta.url);
const rutaSim = new URL("data/simulacros.json", raiz);
const archivo = JSON.parse(readFileSync(rutaSim, "utf8"));
const catalogo = JSON.parse(readFileSync(new URL("data/farmadle-catalogo.json", raiz), "utf8"));

/* ── Tema del cronograma → tema del banco (el mismo mapa que importar-2p) ── */
const MAPA = {
  "Antiarrítmicos": "Cardiovascular", "Dilatadores coronarios": "Cardiovascular", "Insuficiencia cardiaca": "Cardiovascular",
  "Anticoagulantes y fibrinolíticos": "Sangre y hemostasia", "Antiplaquetarios y expansores de volumen": "Sangre y hemostasia",
  "Dislipidemias": "Cardiovascular", "Glucocorticoides": "Endocrino y metabolismo", "Insulina y análogos": "Endocrino y metabolismo",
  "Biguanidas, sulfonilureas y otros antidiabéticos": "Endocrino y metabolismo", "Hormonas tiroideas y antitiroideos": "Endocrino y metabolismo",
  "Inductores e inhibidores del trabajo de parto": "Endocrino y metabolismo", "Antianémicos": "Sangre y hemostasia",
  "Antitusígenos, mucolíticos y expectorantes": "Respiratorio y digestivo", "Asma": "Respiratorio y digestivo",
  "Antiácidos": "Respiratorio y digestivo", "Catárticos, laxantes, antidiarreicos y procinéticos": "Respiratorio y digestivo",
  "Antieméticos y antiespasmódicos": "Respiratorio y digestivo", "Generalidades de quimioterapia y penicilinas": "Antibióticos",
  "Cefalosporinas y otros betalactámicos": "Antibióticos", "Sulfonamidas, quinolonas, nitrofurantoína, fosfomicina y metenamina": "Antibióticos",
  "Tetraciclinas, aminoglucósidos y cloranfenicol": "Antibióticos",
};
const MAPA_LAB = { "Normalidad": "Molaridad y normalidad", "Molaridad": "Molaridad y normalidad", "Miliequivalentes y LEC": "Reposición de electrolitos" };

/* ── Fármaco → familia y ficha, desde el catálogo (como importar-flashcards) ── */
const normaliza = (x) => String(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function nombresDeCelda(celda) {
  /* Fuera lo que va entre paréntesis ANTES de partir: «Insulina regular
     (rápida)» daba «rapida» como nombre de fármaco. */
  return normaliza(celda).replace(/\([^)]*\)/g, " ")
    .split(/\s*(?:\/|,)\s*/).map((x) => x.trim().split(/\s+/)[0]).filter((x) => x.length > 3);
}
const porNombre = new Map();
for (const [familia, t] of Object.entries(catalogo.familias_tabla ?? {}))
  for (const fila of t.filas) for (const nombre of nombresDeCelda(fila[0])) if (!porNombre.has(nombre)) porNombre.set(nombre, { familia, fila });
const nombresCatalogo = new Set((catalogo.farmaco ?? []).map((x) => normaliza(x).split(/\s+/)[0]));
const clave = (s) => normaliza(s).replace(/^(el|la|los|las)\s+/, "").split(/[\s(\/,]/)[0];

/** La respuesta correcta, si es un fármaco del catálogo; si no, nada. */
function farmacoDe(texto) {
  const limpio = String(texto).replace(/\(.*?\)/g, "").replace(/[,.;:]$/, "").trim();
  if (/\s(con|o|y|\+|\/|más)\s/i.test(limpio) || /\+|\//.test(limpio)) return "";
  if (limpio.split(/\s+/).length > 3) return "";
  const k = clave(limpio);
  return porNombre.has(k) || nombresCatalogo.has(k) ? limpio : "";
}
function fichaDe(farmaco) {
  const hit = porNombre.get(clave(farmaco));
  return hit ? { familia: hit.familia, ficha: { rasgo: hit.fila[1] ?? "", uso: hit.fila[2] ?? "", ojo: hit.fila[3] ?? "" } } : null;
}
/** Para un concepto, los fármacos con tabla que menciona el reactivo. */
function relacionadosDe(texto) {
  const vistos = new Set(); const out = [];
  for (const w of normaliza(texto).split(/[^a-z0-9]+/)) {
    if (w.length <= 4 || !porNombre.has(w) || vistos.has(w)) continue;
    vistos.add(w); const { familia, fila } = porNombre.get(w);
    out.push({ farmaco: fila[0].replace(/\s*\(.*$/, "").split("/")[0].trim(), familia });
    if (out.length >= 4) break;
  }
  return out;
}
function partir(r) {
  if (r.tipo !== "mini_caso") return { vineta: "", q: r.enunciado };
  const m = r.enunciado.match(/^(.*[.!?])\s+([^.!?]+[:?])\s*$/s);
  return m ? { vineta: m[1].trim(), q: m[2].trim() } : { vineta: "", q: r.enunciado };
}

/* ── Traducir ────────────────────────────────────────────────────────────── */
const salidas = readdirSync(carpeta).filter((f) => /^examen_2p_\d+\.json$/.test(f)).sort();
if (!salidas.length) { console.error(`No hay examen_2p_NN.json en ${carpeta}`); process.exit(1); }

const nuevos = salidas.map((f, k) => {
  const e = JSON.parse(readFileSync(join(carpeta, f), "utf8"));
  const preguntas = e.reactivos.map((r) => {
    const tema = MAPA[r.tema];
    if (!tema) { console.error(`${r.id}: tema sin mapa «${r.tema}»`); process.exit(1); }
    const { vineta, q } = partir(r);
    const letras = Object.keys(r.opciones).sort();
    const correcta = r.opciones[r.correcta];
    const opts = letras.map((L) => (L === r.correcta
      ? { t: r.opciones[L], ok: true, why: r.explicacion }
      : { t: r.opciones[L], why: r.trampa ? `Trampa: ${r.trampa}` : undefined }));
    const farmaco = farmacoDe(correcta);
    const ficha = farmaco ? fichaDe(farmaco) : null;
    const base = { tema, subtema: r.tema, parcial: "2P", vineta, q, opts };
    if (farmaco) return { ...base, farmaco, ...(ficha ? { familia: ficha.familia, ficha: ficha.ficha } : {}) };
    const relacionados = relacionadosDe(`${r.enunciado} ${r.explicacion ?? ""}`);
    return { ...base, concepto: correcta.replace(/\s*\(.*$/, "").trim(), ...(relacionados.length ? { relacionados } : {}) };
  });
  const problemas = e.laboratorio.map((p) => ({
    tema: MAPA_LAB[p.tema] ?? "Molaridad y normalidad",
    subtema: `${p.tema} · ${p.subtema}`,
    parcial: "2P",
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
  }));
  return {
    n: 20 + k + 1,
    nombre: `Simulacro ${k + 1}`,
    parcial: "2P",
    semilla: 20261016 + k + 1,
    minutos: 150,
    preguntas,
    problemas,
  };
});

archivo.examenes = [...archivo.examenes.filter((e) => e.parcial !== "2P"), ...nuevos];
writeFileSync(rutaSim, JSON.stringify(archivo));

const conF = nuevos.reduce((a, e) => a + e.preguntas.filter((p) => p.farmaco).length, 0);
const conT = nuevos.reduce((a, e) => a + e.preguntas.filter((p) => p.familia).length, 0);
const conC = nuevos.reduce((a, e) => a + e.preguntas.filter((p) => p.concepto).length, 0);
console.log(`${nuevos.length} simulacros del 2P · ${nuevos[0].preguntas.length} preguntas + ${nuevos[0].problemas.length} problemas cada uno · con fármaco ${conF} · con tabla ${conT} · de concepto ${conC}`);
console.log(`total en el archivo: ${archivo.examenes.length} exámenes (${archivo.examenes.filter((e) => e.parcial === "1P").length} del 1P, ${nuevos.length} del 2P)`);
