/**
 * Saca los bancos de contenido de public/app.html y los deja en data/contenido.json,
 * fuera de /public para que nadie los descargue sin pasar por /api/contenido.
 *
 * Se corre una sola vez (o cada que edites el contenido dentro de app.html).
 */
import { readFileSync, writeFileSync } from "node:fs";

const RUTA = "public/app.html";
const BANCOS = ["CASOS", "CASOS_TEORIA", "DR_CASOS", "FLASHCARDS"];

let html = readFileSync(RUTA, "utf8");

function extraer(nombre) {
  const re = new RegExp(`(const|let|var)\\s+${nombre}\\s*=\\s*`);
  const m = html.match(re);
  if (!m) throw new Error(`No encontré ${nombre}`);
  const inicio = m.index + m[0].length;
  const abre = html[inicio];
  if (abre !== "[") throw new Error(`${nombre} no es un arreglo`);
  let prof = 0, i = inicio, enCadena = null;
  for (; i < html.length; i++) {
    const c = html[i];
    if (enCadena) {
      if (c === "\\") { i++; continue; }
      if (c === enCadena) enCadena = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { enCadena = c; continue; }
    if (c === "[") prof++;
    else if (c === "]") { prof--; if (prof === 0) break; }
  }
  const literal = html.slice(inicio, i + 1);
  return { literal, desde: m.index, hasta: i + 1, declaracion: m[0] };
}

const salida = {};
// De atrás hacia adelante para que los índices no se recorran al cortar.
const cortes = BANCOS.map((n) => ({ nombre: n, ...extraer(n) })).sort((a, b) => b.desde - a.desde);

for (const c of cortes) {
  salida[c.nombre] = eval(c.literal);
  html = html.slice(0, c.desde) + `let ${c.nombre}=[];` + html.slice(c.hasta);
  console.log(`${c.nombre}: ${salida[c.nombre].length} elementos, ${c.literal.length} chars fuera del HTML`);
}

writeFileSync("data/contenido.json", JSON.stringify(salida));
writeFileSync(RUTA, html);
console.log("→ data/contenido.json escrito");
