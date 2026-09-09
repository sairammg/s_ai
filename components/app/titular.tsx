"use client";

import * as React from "react";

/**
 * EL TITULAR DE SECCIÓN Y LA CIFRA.
 *
 * Dos piezas que el sistema no tenía y que el diagnóstico echó en falta:
 *
 * · Práctica, Juegos, Flashcards y Calendario abrían con rótulo + título +
 *   subtítulo; Temario y Progreso no abrían con nada. Cada pantalla lo
 *   resolvía por su cuenta, así que el sangrado no coincidía —427 px en
 *   Calendario contra 407 en las demás— y los tres textos usaban tamaños
 *   distintos según quién los hubiera escrito.
 * · La cifra grande y lo que la acompaña no compartían línea base. Con
 *   `align-items: center` —que es lo que había— la píldora del porcentaje
 *   flota a media altura del número y se lee como pegada con cinta.
 */

/**
 * El titular de una sección: rótulo, título y UNA línea de contexto.
 *
 * El título es un `<h1>` porque es el encabezado de la pantalla. Hoy hay tres
 * zonas sin `h1` y una con diez `h2` colgando de nada; esto es lo que lo
 * arregla de raíz cuando lo usen las seis.
 */
export function TituloSeccion({
  rotulo,
  titulo,
  contexto,
  accion,
}: {
  /** El rótulo de arriba. En versalita, 12 px. */
  rotulo: string;
  titulo: React.ReactNode;
  /** Una línea. Si necesitas dos, el título no está diciendo lo que debe. */
  contexto?: React.ReactNode;
  /** La acción principal de la pantalla. Una, y a la derecha. */
  accion?: React.ReactNode;
}) {
  return (
    <header className="sai-titular">
      <div className="sai-titular-texto">
        <p className="sai-eyebrow">{rotulo}</p>
        {/* `.h-xl` y no `.sai-display`: es el título de la PANTALLA, y la
            regla 11 le da un solo vestido. La entradilla viste como
            `.view-head p` desde `controles.css`. */}
        <h1 className="h-xl">{titulo}</h1>
        {contexto ? <p className="sai-titular-contexto">{contexto}</p> : null}
      </div>
      {accion ? <div className="sai-titular-accion">{accion}</div> : null}
    </header>
  );
}

/**
 * Una cifra con su unidad y su pie.
 *
 * La cifra y lo que va a su lado comparten LÍNEA BASE. Es la diferencia entre
 * un dato y dos cosas apiladas por casualidad.
 */
export function Dato({
  rotulo,
  valor,
  unidad,
  pie,
  alLado,
}: {
  rotulo?: string;
  valor: React.ReactNode;
  /** «%», «/ 31», «días · 15 h»… */
  unidad?: React.ReactNode;
  /** La línea de abajo: qué significa la cifra. */
  pie?: React.ReactNode;
  /** Una píldora o un distintivo, en la misma línea base que la cifra. */
  alLado?: React.ReactNode;
}) {
  return (
    <div className="sai-dato-bloque">
      {rotulo ? <p className="sai-eyebrow">{rotulo}</p> : null}
      <p className="sai-dato-fila">
        <span className="sai-dato">{valor}</span>
        {unidad ? <span className="sai-dato-unidad">{unidad}</span> : null}
        {alLado}
      </p>
      {pie ? <p className="sai-cuerpo-s sai-tenue">{pie}</p> : null}
    </div>
  );
}
