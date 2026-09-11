"use client";

import * as React from "react";
import { BLOQUES, bloque, type BloqueId } from "@/lib/temario";

/**
 * EL SELECTOR DE BLOQUE: primer, segundo o tercer parcial, o el final.
 *
 * Sairam, 11 de septiembre de 2026: «sepárame la app por parciales y por
 * final, según el temario». Vive en el riel, debajo de la materia, y en el
 * menú «Más» del teléfono: es una elección de toda la app —qué temas ofrece
 * la rueda, qué mide el diagnóstico, de qué se arma el repaso, a qué examen
 * cuenta el reloj—, no de una pantalla.
 *
 * Cuatro botones con `aria-pressed`, como `Pestanas`: un grupo, no pestañas
 * ARIA, porque los paneles los montan otras pantallas. Van con el nombre
 * corto —«1P», «2P», «3P», «Final»— porque en 264 px no caben cuatro
 * nombres, y con el nombre entero en `aria-label` y `title`.
 */
export function SelectorBloque({
  bloque: actual,
  onBloque,
  compacto = false,
}: {
  bloque: BloqueId;
  onBloque: (b: BloqueId) => void;
  /** En el teléfono: sin la fecha debajo. */
  compacto?: boolean;
}) {
  const b = bloque(actual);
  return (
    <div className="sai-bloque" data-compacto={compacto ? "si" : undefined}>
      <div className="sai-bloque-fila" role="group" aria-label="Qué examen preparas">
        {BLOQUES.map((x) => (
          <button
            key={x.id}
            type="button"
            className="sai-bloque-boton"
            aria-pressed={x.id === actual}
            aria-label={x.nombre}
            title={x.nombre}
            onClick={() => onBloque(x.id)}
          >
            {x.corto}
          </button>
        ))}
      </div>
      {!compacto && (
        <p className="sai-bloque-fecha">{b.nombre} · {fechaCorta(b.examen)}</p>
      )}
    </div>
  );
}

/** «vie 11 sep», en español y sin depender del idioma del navegador. */
export function fechaCorta(clave: string): string {
  const [a, m, d] = clave.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  const dias = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return `${dias[f.getDay()]} ${d} ${meses[m - 1]}`;
}
