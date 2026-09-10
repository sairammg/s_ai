/**
 * EXPORTAR A ANKI.
 *
 * Sairam, el 9 de septiembre de 2026: «quiero que las ventanas emergentes se
 * puedan exportar como ankis». Cada ventana —el reactivo con su respuesta,
 * la explicación y la ficha del fármaco— se vuelve una tarjeta: el frente es
 * la pregunta con sus opciones, el reverso la correcta con el porqué y el
 * fármaco.
 *
 * El formato es el archivo de texto que Anki importa sin complementos
 * (Archivo → Importar): tabulador entre campos, HTML permitido, y las
 * cabeceras `#separator`, `#html` y `#tags column` que Anki 2.1.55+ lee para
 * no preguntar nada. Un `.apkg` sería SQLite dentro de un zip: más trabajo
 * para lo mismo.
 *
 * Todo pasa por `escapar`: un tabulador o un salto de línea dentro de un
 * campo rompería la fila, y una pregunta con `<` se leería como etiqueta.
 */

import { celdaEs, type OpcionSimulacro, type ReactivoSimulacro, type TablaFamilia } from "@/lib/simulacros";

export type TarjetaAnki = { frente: string; reverso: string; etiquetas: string[] };

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sin tabuladores ni saltos: un campo es una sola línea de HTML. */
const campo = (html: string) => html.replace(/\t/g, " ").replace(/\r?\n/g, "<br>");

const etiqueta = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "_").replace(/^_+|_+$/g, "").toLowerCase();

/**
 * La tarjeta de un reactivo, con las opciones en el orden en que el alumno
 * las vio (para que la letra de la correcta coincida con lo que recuerda).
 */
export function tarjetaDe(
  r: ReactivoSimulacro,
  orden: OpcionSimulacro[],
  tabla?: TablaFamilia,
  nombreExamen?: string,
  /** Las tablas del examen, para las filas de los fármacos relacionados de un concepto. */
  familias: Record<string, TablaFamilia> = {},
): TarjetaAnki {
  const k = orden.findIndex((o) => o.ok);
  const buena = orden[k] ?? r.opts.find((o) => o.ok);
  const letra = (i: number) => String.fromCharCode(65 + i);

  const frente = [
    r.vineta ? `<p><i>${escapar(r.vineta)}</i></p>` : "",
    `<p><b>${escapar(r.q)}</b></p>`,
    `<ol type="A">${orden.map((o) => `<li>${escapar(o.t)}</li>`).join("")}</ol>`,
  ].join("");

  const fila = tabla?.filas.find((f) => celdaEs(f[0], r.farmaco));
  const ficha = r.ficha ?? (fila ? { rasgo: fila[1] ?? "", uso: fila[2] ?? "", ojo: fila[3] ?? "" } : undefined);

  const reverso = [
    `<p><b>${k >= 0 ? letra(k) + ". " : ""}${escapar(buena?.t ?? "")}</b></p>`,
    buena?.why ? `<p>${escapar(buena.why)}</p>` : "",
    r.farmaco
      ? `<p><b>${escapar(r.farmaco)}</b>${r.familia ? ` · ${escapar(r.familia)}` : ""}</p>`
      : r.concepto ? `<p><b>${escapar(r.concepto)}</b></p>` : "",
    !r.farmaco && r.relacionados?.length
      ? `<p><b>Fármacos relacionados</b></p><ul>${r.relacionados.map((x) => {
          const f = familias[x.familia]?.filas.find((ff) => celdaEs(ff[0], x.farmaco));
          return `<li><b>${escapar(x.farmaco)}</b>: ${escapar(f ? `${f[1]}. Ojo con: ${f[3]}` : x.familia)}</li>`;
        }).join("")}</ul>`
      : "",
    ficha
      ? `<ul><li><b>Rasgo distintivo:</b> ${escapar(ficha.rasgo)}</li><li><b>Uso clave:</b> ${escapar(ficha.uso)}</li><li><b>Ojo con:</b> ${escapar(ficha.ojo)}</li></ul>`
      : "",
    tabla && tabla.filas.length > 1
      ? `<table border="1" cellpadding="4" style="border-collapse:collapse;font-size:90%"><tr>${tabla.columnas.map((c) => `<th>${escapar(c)}</th>`).join("")}</tr>${tabla.filas.map((f) => `<tr>${f.map((c) => `<td>${escapar(c)}</td>`).join("")}</tr>`).join("")}</table>`
      : "",
    `<p style="font-size:80%;color:#666">${escapar([r.subtema, r.tema].filter(Boolean).join(" · "))}</p>`,
  ].join("");

  const etiquetas = ["sailab", etiqueta(r.tema), r.subtema ? etiqueta(r.subtema) : "", nombreExamen ? etiqueta(nombreExamen) : ""].filter(Boolean);
  return { frente: campo(frente), reverso: campo(reverso), etiquetas };
}

/** El archivo entero, listo para Archivo → Importar en Anki. */
export function archivoAnki(tarjetas: TarjetaAnki[]): string {
  const cabecera = ["#separator:tab", "#html:true", "#tags column:3", "#columns:Frente\tReverso\tEtiquetas"];
  const filas = tarjetas.map((t) => [t.frente, t.reverso, t.etiquetas.join(" ")].join("\t"));
  return [...cabecera, ...filas].join("\n") + "\n";
}

/** Dispara la descarga en el navegador. */
export function descargarAnki(nombre: string, tarjetas: TarjetaAnki[]) {
  if (typeof window === "undefined" || !tarjetas.length) return;
  const blob = new Blob([archivoAnki(tarjetas)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre.replace(/[^\w.-]+/g, "-")}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
