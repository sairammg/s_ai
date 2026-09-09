"use client";

import * as React from "react";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL ARMAZÓN DE UN REACTIVO
 * ══════════════════════════════════════════════════════════════════════════
 *
 * La forma que comparten los dos modos de práctica: «Escribir el fármaco»
 * (`practica.tsx`) y «Opción múltiple» (`casos.tsx`).
 *
 * ── Por qué vive en un archivo aparte ─────────────────────────────────────
 *
 * Los dos botones salen de la MISMA tarjeta de tema, uno al lado del otro. El
 * alumno toca uno y ve una pantalla; vuelve, toca el de al lado y ve otra. Y
 * eso es lo que pasaba: «Escribir» ya tenía la línea de 2 px y la columna de
 * lectura, y «Opción múltiple» seguía con su distintivo de color, su
 * «Caso 2 / 5 · inciso a)», una barra de 6 px y la viñeta metida en una
 * tarjeta. Dos productos para la misma tarea.
 *
 * Copiar la hoja de una a otra lo arreglaba hoy y lo rompía en tres semanas:
 * el siguiente ajuste entra en una y no en la otra, y nadie se entera hasta
 * que un alumno lo nota. Con un solo archivo, la forma no puede separarse.
 *
 * ── Las decisiones que carga ──────────────────────────────────────────────
 *
 * EL AVANCE ES UNA LÍNEA, NO UN CONTADOR. Saber que vas en el 2 de 5 no cambia
 * cómo resuelves ESTE; solo te recuerda cuánto falta. Queda una línea de 2 px
 * sin números, y el conteo vuelve al resolver, que es cuando sí decide si
 * sigues.
 *
 * LA COLUMNA ES DE LECTURA. Centrada en la pantalla pero con el texto a la
 * izquierda: una viñeta clínica centrada obliga a buscar dónde empieza cada
 * renglón.
 */

export function Reactivo({
  hechos,
  total,
  etiqueta,
  children,
}: {
  /** Cuántos pasos lleva resueltos: es lo que llena la línea. */
  hechos: number;
  total: number;
  /** Lo que oye un lector de pantalla en lugar de la línea. */
  etiqueta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="sai-caso">

      <div
        className="sai-caso-avance"
        role="progressbar"
        aria-valuenow={hechos}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={etiqueta}
      >
        {/* El único valor dinámico, y como variable: es lo que la regla 1 admite. */}
        <span style={{ "--sai-avance": total ? (hechos / total) * 100 : 0 } as React.CSSProperties} />
      </div>

      <div className="sai-caso-cuerpo">{children}</div>
    </div>
  );
}

/**
 * La línea del tema. Un renglón plano: un distintivo de color aquí era una
 * caja compitiendo con la viñeta por ser lo primero que se mira, y la viñeta
 * es lo que hay que leer.
 */
export function TemaDelCaso({ tema, asesino }: { tema: string; asesino?: boolean }) {
  return (
    <p className="sai-caso-tema">
      {tema}
      {asesino && <span className="sai-caso-asesino"> · preguntable ×1.6</span>}
    </p>
  );
}

/**
 * La hoja.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
