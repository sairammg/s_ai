"use client";

import * as React from "react";
import { TituloSeccion } from "@/components/app/titular";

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
 */

export type Juego = "farmadle" | "dxdle" | "memorama";

type Ficha = {
  id: Juego;
  nombre: string;
  que: string;
  /** La frase corta de arriba: qué clase de juego es. */
  rotulo: string;
};

const FICHAS: Ficha[] = [
  {
    id: "farmadle",
    rotulo: "uno al día",
    nombre: "Farmadle",
    que: "Se abre una pista, escribes el fármaco. Si no atinas, se abre la siguiente.",
  },
  {
    id: "dxdle",
    rotulo: "uno al día",
    nombre: "Caso del día",
    que: "Pistas de una en una: primero el diagnóstico, después con qué se trata.",
  },
  {
    id: "memorama",
    rotulo: "sin límite",
    nombre: "Memorama",
    que: "Doce cartas, seis pares. Cada fármaco con su mecanismo.",
  },
];

export function Juegos({ onElegir }: { onElegir: (j: Juego) => void }) {
  return (
    <>

      <TituloSeccion
        rotulo="Juegos"
        titulo="Practicar sin que lo parezca"
        contexto="Lo mismo que hay en Práctica, contado como juego. Cuenta para lo que sabes igual que todo lo demás."
      />

      <ul className="sai-jue-lista">
        {FICHAS.map((f) => (
          <li key={f.id}>
            {/*
              La tarjeta ENTERA es el botón, no un botón dentro de la tarjeta.
              Con el botón dentro, la mitad de los toques caen en el hueco de
              alrededor y no pasa nada — y en un teléfono ese hueco es la mayor
              parte de la tarjeta.
            */}
            <button type="button" className="sai-jue-carta sai-tocable" onClick={() => onElegir(f.id)}>
              <span className="sai-eyebrow">{f.rotulo}</span>
              <span className="sai-jue-nombre">{f.nombre}</span>
              <span className="sai-jue-que">{f.que}</span>
              <span className="sai-jue-ir" aria-hidden>Jugar →</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

