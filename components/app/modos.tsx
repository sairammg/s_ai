"use client";

import * as React from "react";

/**
 * El índice de modos: las tarjetas de color de la referencia, puestas donde
 * arreglan algo.
 *
 * La auditoría encontró que tres de los cinco modos eran **inalcanzables desde
 * la navegación**: «Escribir el fármaco» —el modo insignia— solo aparece si
 * entras por una fila del temario, y quien entra ya cae en él por omisión, así
 * que nunca se entera de que hay tres. Y entrar a Práctica por la barra
 * mostraba dos pestañas sueltas con dos palabras cada una.
 *
 * Aquí están los cinco, con lo que hace cada uno escrito.
 *
 * **El color va en el relleno, y es una desviación deliberada** de la regla 3
 * del CLAUDE.md. Se sostiene porque usa los cortes 050 —lavados casi blancos—
 * y no los 600: un 050 se lee como superficie, un 600 se lee como estado. Así
 * el menta decorativo de una tarjeta no se confunde con el menta de
 * «correcto», que sigue viviendo en trazos y en texto.
 */

export type Modo = "repaso" | "contrarreloj" | "farmadle" | "escribir" | "opcion";

type Ficha = {
  id: Modo;
  nombre: string;
  que: string;
  glifo: string;
  tinte: string;
  /** Los que necesitan un tema mandan al temario en vez de abrirse. */
  pideTema?: boolean;
};

const FICHAS: Ficha[] = [
  { id: "repaso", nombre: "Repaso", glifo: "R", tinte: "var(--sai-color-fuego-050)",
    que: "20 reactivos de todo el temario. Caen más los que peor dominas." },
  { id: "contrarreloj", nombre: "Contrarreloj", glifo: "90", tinte: "var(--sai-color-terracota-050)",
    que: "Noventa segundos, los que puedas. Entrena recuperar rápido." },
  { id: "escribir", nombre: "Escribir el fármaco", glifo: "Rx", tinte: "var(--sai-color-menta-050)",
    que: "Una viñeta y lo sacas de la nada, sin opciones.", pideTema: true },
  { id: "opcion", nombre: "Opción múltiple", glifo: "ABC", tinte: "var(--sai-color-azul-050)",
    que: "Casos con cuatro opciones, como en el examen.", pideTema: true },
  { id: "farmadle", nombre: "Farmadle", glifo: "F", tinte: "var(--sai-color-lavanda-050)",
    que: "Adivina el fármaco del día por sus atributos." },
];

export function Modos({ onElegir }: { onElegir: (m: Modo, pideTema: boolean) => void }) {
  return (
    <>
      <style>{CSS}</style>
      <header style={{ marginBottom: 24 }}>
        <div className="sai-eyebrow">practicar</div>
        <h1
          style={{
            margin: "8px 0 0",
            fontFamily: "var(--sai-tipo-familia)",
            fontSize: "var(--sai-tipo-display-m)",
            fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
            letterSpacing: "var(--sai-tipo-interletra-display-m)",
            lineHeight: "var(--sai-tipo-display-m-interlinea)",
            color: "var(--sai-color-tinta)",
          }}
        >
          Cómo quieres practicar
        </h1>
        <p className="sai-medida" style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-apagado)" }}>
          Cinco formas de resolver el mismo banco. Las dos últimas son de un tema
          en concreto; las otras cruzan el temario entero.
        </p>
      </header>

      <div className="sai-modos">
        {FICHAS.map((f) => (
          <button
            key={f.id}
            type="button"
            className="sai-modo"
            style={{ background: f.tinte }}
            onClick={() => onElegir(f.id, !!f.pideTema)}
          >
            <span className="sai-modo-alto">
              <span className="sai-modo-glifo" aria-hidden>{f.glifo}</span>
              <span className="sai-modo-flecha" aria-hidden>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="1.8"
                     strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7M9 7h8v8" />
                </svg>
              </span>
            </span>

            <span className="sai-modo-nombre">{f.nombre}</span>
            <span className="sai-modo-que">{f.que}</span>
            {f.pideTema && <span className="sai-modo-pie">eliges el tema</span>}
          </button>
        ))}
      </div>
    </>
  );
}

const CSS = `
  .sai-modos {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 12px;
  }

  .sai-modo {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    min-height: 180px;
    padding: 20px;
    border: 0;
    border-radius: var(--sai-radio-card);
    text-align: left;
    cursor: pointer;
    font-family: var(--sai-tipo-familia);
    transition:
      transform var(--sai-tiempo-presion) var(--sai-curva),
      box-shadow var(--sai-tiempo-hover) var(--sai-curva);
  }

  .sai-modo-alto {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  /* El disco en tinta de la referencia. Lleva letras y no un icono abstracto:
     cinco iconos en una rejilla se vuelven cinco manchas iguales, y «90» dice
     lo que es un contrarreloj mejor que cualquier cronómetro dibujado. */
  .sai-modo-glifo {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 999px;
    background: var(--sai-color-tinta);
    color: var(--sai-color-papel);
    font-size: 12px;
    letter-spacing: .01em;
    font-variant-numeric: tabular-nums;
  }

  .sai-modo-flecha {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    border: 1px solid var(--sai-color-borde);
    color: var(--sai-color-texto-medio);
    transition:
      transform var(--sai-tiempo-hover) var(--sai-curva),
      background var(--sai-tiempo-hover) var(--sai-curva),
      color var(--sai-tiempo-hover) var(--sai-curva);
  }

  .sai-modo-nombre {
    font-size: var(--sai-tipo-titulo);
    letter-spacing: var(--sai-tipo-interletra-titulo);
    line-height: 1.2;
    color: var(--sai-color-tinta);
  }

  .sai-modo-que {
    font-size: var(--sai-tipo-cuerpo-s);
    line-height: 1.45;
    color: var(--sai-color-texto-medio);
  }

  .sai-modo-pie {
    margin-top: auto;
    padding-top: 10px;
    font-size: var(--sai-tipo-eyebrow);
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--sai-color-apagado);
  }

  @media (hover: hover) and (pointer: fine) {
    .sai-modo:hover { box-shadow: var(--sai-sombra-2); }
    .sai-modo:hover .sai-modo-flecha {
      background: var(--sai-color-tinta);
      border-color: var(--sai-color-tinta);
      color: var(--sai-color-papel);
      transform: translate(2px, -2px);
    }
  }

  .sai-modo:active { transform: scale(.99); }

  @media (prefers-reduced-motion: reduce) {
    .sai-modo, .sai-modo-flecha { transition: none; }
    .sai-modo:active { transform: none; }
    .sai-modo:hover .sai-modo-flecha { transform: none; }
  }
`;
