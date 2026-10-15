"use client";

import * as React from "react";
import { CASOS_FARMADLE_ANUNCIO } from "@/lib/banco";

/**
 * EL PANEL DE JUEGOS.
 *
 * Sairam lo pidió aparte, y la separación tiene un motivo que no es de orden:
 * PRÁCTICA Y JUEGO NO SE ELIGEN CON LA MISMA CABEZA.
 *
 * A Práctica se entra sabiendo qué se va a hacer —«me falta autónomo»— y lo que
 * hace falta es llegar rápido al tema. A Juegos se entra sin plan, con quince
 * minutos entre clases o a las once de la noche cuando ya no da para una
 * sesión. Mezclarlos obligaba a pasar por delante de «Escribir el fármaco» para
 * llegar al Farmadle, y al revés.
 *
 * Por eso Farmadle y Caso del día SALEN de la rueda de Práctica en vez de
 * duplicarse aquí. Dos puertas al mismo sitio no son el doble de acceso: son
 * dos sitios donde buscarlo.
 *
 * ── Por qué tarjetas y no la ruleta ────────────────────────────────────────
 *
 * La rueda es para listas largas donde importa el orden —dieciocho temas por
 * parcial—. Aquí son tres o cuatro juegos que no tienen orden ninguno, y una
 * rueda de tres fichas es un gesto que sobra para elegir entre tres cosas que
 * caben a la vista.
 *
 * ── QUÉ SE PORTÓ DEL PROTOTIPO Y QUÉ NO ────────────────────────────────────
 *
 * La MAQUETA, entera: `.games` en dos columnas y `.game-card` con su icono de
 * degradado a la izquierda, en las cuatro variantes de color.
 *
 * LOS JUEGOS, no. El prototipo enseña cuatro —«Ruleta de temas», «Memorama de
 * clases», «Números que sí caen» y «¿Inhibe o induce?»— y de esos solo el
 * memorama existe aquí. Los otros tres no son pantallas que falten por
 * conectar: son juegos que habría que escribir, con su banco de contenido
 * propio. Los que se quedan son los tres que sí funcionan y ya cuentan para el
 * dominio: Farmadle, Caso del día y Memorama.
 */

export type Juego = "farmadle" | "dxdle" | "memorama";

type Ficha = {
  id: Juego;
  nombre: string;
  que: string;
  /** La variante de color del icono: el prototipo tiene cuatro. */
  tono?: "b" | "c" | "d";
};

const FICHAS: Ficha[] = [
  {
    id: "farmadle",
    nombre: "Farmadle",
    que: `${CASOS_FARMADLE_ANUNCIO} casos clínicos del parcial. Cuatro pistas, una a la vez: ¿de qué fármaco se trata?`,
  },
  {
    id: "dxdle",
    nombre: "Caso del día",
    que: "Un caso del Farmadle cada día, el mismo para todos. Gratis, con o sin plan.",
    tono: "b",
  },
  {
    id: "memorama",
    nombre: "Memorama",
    que: "Doce cartas, seis pares. Cada fármaco con su mecanismo.",
    tono: "c",
  },
];

/* EL CASO DEL DÍA ES UN CASO DEL FARMADLE, no un juego aparte. Lo fue: un
   «Dxdle» de diagnóstico y después tratamiento, con su propio banco en
   `data/casos-dx.json`. Ese banco nunca pasó de la plantilla y la pantalla
   llevaba semanas diciendo «todavía no hay casos». Se cambió por el caso del
   día del Farmadle —el servidor lo elige sobre los 200 con la fecha como
   semilla y lo entrega a todos, deep o free— y el Dxdle se borró; está en el
   historial. El id `dxdle` se conserva porque es lo que abre la tarjeta. */

/* Los iconos del prototipo, uno por juego. Van aquí y no en un archivo de
   iconos porque no se usan en ningún otro sitio. */
const GLIFOS: Record<Juego, React.ReactNode> = {
  farmadle: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M8 9h8M8 13h5" />
    </svg>
  ),
  dxdle: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M5 4h9l5 5v11H5z" /><path d="M14 4v5h5M8 13h8M8 17h5" />
    </svg>
  ),
  memorama: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" />
    </svg>
  ),
};

export function Juegos({ onElegir }: { onElegir: (j: Juego) => void }) {
  return (
    <div className="wide">
      <div className="view-head">
        {/* Título de pantalla: `h1.h-xl`, como manda la regla 11. Iba en `h2.h-lg`. */}
        {/* El titular en dos tonos del rediseño de octubre de 2026
            (`componentes/lenguaje.css`). */}
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">Juegos,</span>
          <span>rondas cortas que cuentan.</span>
        </h1>
        <p>
          Rondas cortas para fijar lo que ya practicaste. Usan tus temas, no una
          lista genérica, y cuentan para tu dominio igual que todo lo demás.
        </p>
      </div>

      <div className="games">
        {FICHAS.map((f) => (
          /* La tarjeta ENTERA es el botón, no un botón dentro de la tarjeta.
             Con el botón dentro, la mitad de los toques caen en el hueco de
             alrededor y no pasa nada — y en un teléfono ese hueco es la mayor
             parte de la tarjeta. */
          <button type="button" key={f.id} className="game-card" onClick={() => onElegir(f.id)}>
            <span className={`ic${f.tono ? " " + f.tono : ""}`} aria-hidden>{GLIFOS[f.id]}</span>
            <div>
              <span className="h-sm">{f.nombre}</span>
              <p>{f.que}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
