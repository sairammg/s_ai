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
      <style dangerouslySetInnerHTML={{ __html: HOJA_CASO }} />

      <div
        className="sai-caso-avance"
        role="progressbar"
        aria-valuenow={hechos}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={etiqueta}
      >
        <span style={{ width: `${total ? (hechos / total) * 100 : 0}%` }} />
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
const HOJA_CASO = `
.sai-caso { position: relative; }

/* La línea de avance: 2 px, sin números, pegada al ancho completo. */
.sai-caso-avance {
  height: 2px;
  border-radius: 999px;
  background: var(--sai-color-filo);
  overflow: hidden;
  margin-bottom: 72px;
}
.sai-caso-avance > span {
  display: block;
  height: 100%;
  background: var(--sai-color-tinta);
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

.sai-caso-cuerpo {
  max-width: var(--sai-tipo-medida);
  margin-inline: auto;
}

/* ── EL ANCHO LO FIJA LA COLUMNA, NO CADA PÁRRAFO ─────────────────────────
   «ajustes.css» capa todo <p> del contenido a «--sai-tipo-medida» (58ch). Es
   la regla correcta para las pantallas que no tienen columna propia — pero
   aquí sí la hay, y como «ch» se mide sobre la letra de CADA párrafo, el
   resultado eran anchos distintos apilados: la viñeta a uno, la pregunta a
   otro y el conteo a un tercero. Un borde derecho roto en una columna de
   lectura se lee como descuido.

   La especificidad sube a dos clases a propósito: empatada con «.sai-contenido
   p» ganaría solo por orden de documento, y eso es un empate que se pierde el
   día que alguien mueva un import. */
.sai-caso .sai-caso-cuerpo p { max-width: none; }

.sai-caso-tema {
  margin: 0 0 20px;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-caso-asesino { color: var(--sai-color-terracota-900); font-weight: var(--sai-tipo-peso-titulo); }

/* La viñeta manda: es el texto que contiene la respuesta. Sube de cuerpo a
   cuerpo-l porque ya no compite con nada — se fueron la tarjeta, el distintivo
   y el contador. */
.sai-caso-vineta {
  margin: 0;
  font-size: var(--sai-tipo-cuerpo-l);
  line-height: var(--sai-tipo-cuerpo-l-interlinea);
  color: var(--sai-color-tinta);
}

/* La pregunta no compite con la viñeta: no es más texto que leer, es el
   cambio de tarea —de leer a responder. */
.sai-caso-pregunta {
  margin: 32px 0 32px;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  color: var(--sai-color-tinta);
}

.sai-caso-conteo {
  margin: 32px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

@media (max-width: 640px) {
  .sai-caso-avance { margin-bottom: 44px; }
}
`;
