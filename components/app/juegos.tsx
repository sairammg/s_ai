"use client";

import * as React from "react";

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
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      <header className="sai-jue-cabeza">
        <div className="sai-eyebrow">juegos</div>
        <h1 className="sai-jue-titulo">Practicar sin que lo parezca</h1>
        <p className="sai-jue-sub">
          Lo mismo que hay en Práctica, contado como juego. Cuenta para lo que
          sabes igual que todo lo demás.
        </p>
      </header>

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

const HOJA = `
.sai-jue-cabeza { margin-bottom: var(--sai-espacio-5); }
.sai-jue-titulo {
  margin: 6px 0 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-display);
  letter-spacing: var(--sai-tipo-interletra-display-m);
  color: var(--sai-color-tinta);
  text-wrap: balance;
}
.sai-jue-sub {
  margin: 10px 0 0;
  max-width: var(--sai-tipo-medida);
  font-size: var(--sai-tipo-cuerpo);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-texto-medio);
}

.sai-jue-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  /* «auto-fill» con un mínimo y no un número fijo de columnas: con tres juegos
     caben tres, y el día que haya cuatro o cinco se reacomodan sin tocar esto.
     «minmax(0, …)» porque el mínimo por omisión de una pista es «auto» y un
     texto largo la estira fuera del panel — la trampa que ya costó una tarde. */
  grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
  gap: var(--sai-espacio-4);
}

.sai-jue-carta {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: var(--sai-espacio-5);
  border: 1px solid var(--sai-color-filo);
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-papel);
  text-align: left;
  cursor: pointer;
  box-sizing: border-box;
}
@media (hover: hover) and (pointer: fine) {
  .sai-jue-carta:hover { border-color: var(--sai-color-borde); }
}
.sai-jue-carta:focus-visible { outline: none; box-shadow: var(--sai-sombra-foco); }

.sai-jue-nombre {
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}
.sai-jue-que {
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-texto-medio);
}
/* «Jugar →» va al fondo y separado: con «margin-top: auto» las tres tarjetas
   lo alinean aunque sus textos midan distinto. */
.sai-jue-ir {
  margin-top: auto;
  padding-top: var(--sai-espacio-3);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-azul-900);
}
`;
