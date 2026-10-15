"use client";

import * as React from "react";

/**
 * s-modos: por dónde se entra a practicar.
 *
 * Aquí vivía una explicación larga de los tintes de las cinco tarjetas y de
 * cómo quedaban sus radios concéntricos. Se fue con las tarjetas: la pantalla
 * es ahora la misma ruleta que el temario y Flashcards, y el color de fondo lo
 * pone el componente, no cada modo.
 */

export type Modo = "repaso" | "contrarreloj" | "farmadle" | "dxdle" | "escribir" | "opcion";

type Ficha = {
  id: Modo;
  nombre: string;
  que: string;
  /** Los que necesitan un tema mandan al temario en vez de abrirse. */
  pideTema?: boolean;
};

const FICHAS: Ficha[] = [
  { id: "repaso", nombre: "Repaso",
    que: "20 reactivos de todo el temario. Caen más los que peor dominas." },
  { id: "contrarreloj", nombre: "Contrarreloj",
    que: "Noventa segundos, los que puedas. Entrena recuperar rápido." },
  { id: "escribir", nombre: "Escribir el fármaco",
    que: "Una viñeta y lo sacas de la nada, sin opciones.", pideTema: true },
  { id: "opcion", nombre: "Opción múltiple",
    que: "Casos con cuatro opciones, como en el examen.", pideTema: true },
  /* FARMADLE Y CASO DEL DÍA SE FUERON A «JUEGOS», y no se duplican aquí.
     Dos puertas al mismo sitio no son el doble de acceso: son dos sitios donde
     buscarlo. A Práctica se entra sabiendo qué se va a hacer; a Juegos se entra
     sin plan, y pasar por delante de «Escribir el fármaco» para llegar al
     Farmadle era cobrarle a cada uno el camino del otro. */
];

/* Los iconos, uno por modo. Van aquí porque no se usan en ningún otro sitio. */
const GLIFOS: Record<Modo, React.ReactNode> = {
  repaso: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v5h-5" />
    </svg>
  ),
  contrarreloj: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" />
    </svg>
  ),
  escribir: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
    </svg>
  ),
  opcion: (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 7h16M4 12h16M4 17h9" /><circle cx="19" cy="17" r="2.4" />
    </svg>
  ),
  farmadle: null,
  dxdle: null,
};

const TONO: Partial<Record<Modo, string>> = { contrarreloj: "b", escribir: "c", opcion: "d" };

/**
 * ── POR QUÉ SE FUE LA RULETA ──────────────────────────────────────────────
 *
 * Esta pantalla era la misma rueda giratoria del temario y de Flashcards. Las
 * dos zonas de las que venía ya no tienen puerta, y el prototipo no tiene
 * ninguna rueda: su equivalente para «elige entre cuatro cosas que caben a la
 * vista» es la rejilla de tarjetas de Juegos.
 *
 * Con eso además desaparece la queja que el comentario de Juegos ya dejaba
 * escrita: «una rueda de tres fichas es un gesto que sobra para elegir entre
 * tres cosas que caben a la vista». Aquí son cuatro y valía lo mismo.
 */
export function Modos({
  onElegir,
  onSimulacros,
  rotulo,
}: {
  onElegir: (m: Modo, pideTema: boolean) => void;
  /** La tarjeta de Simulacros lleva a su zona. */
  onSimulacros: () => void;
  /** El bloque puesto —«Segundo parcial»—: todo lo de aquí se arma con él. */
  rotulo?: string;
}) {
  return (
    <div className="wide">
      <div className="view-head">
        {/* Titular en dos tonos: el parcial puesto en gris, la pregunta en
            tinta. El rótulo de arriba se fue: ahora es el primer renglón. */}
        <h2 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">{rotulo ? `${rotulo},` : "Casos,"}</span>
          <span>¿cómo quieres practicar?</span>
        </h2>
        <p>
          Cuatro formas de resolver el mismo banco, y los exámenes simulacros.
          Las dos que piden tema lo dicen; el resto cruza el temario entero.
        </p>
      </div>

      <div className="games">
        {FICHAS.map((f) => (
          <button type="button" key={f.id} className="game-card"
                  onClick={() => onElegir(f.id, !!f.pideTema)}>
            <span className={`ic${TONO[f.id] ? " " + TONO[f.id] : ""}`} aria-hidden>{GLIFOS[f.id]}</span>
            <div>
              <span className="h-sm">{f.nombre}</span>
              <p>{f.que}</p>
              {/* El rótulo dice lo único que cambia el flujo: si el modo abre
                  solo o manda antes a elegir tema. */}
              <span className="pill modo-pista">{f.pideTema ? "eliges el tema" : "cruza el temario"}</span>
            </div>
          </button>
        ))}
        {/* EXÁMENES SIMULACROS: los completos con tiempo. Esta tarjeta fue
            «próximamente» hasta el 9 de septiembre de 2026. Es la puerta desde
            Casos a su zona —tienen la suya en el riel— y no un modo más: un
            examen con reloj no cabe en el patrón de sesión corta de esta
            rejilla. */}
        <button type="button" className="game-card" onClick={onSimulacros}>
          <span className="ic" aria-hidden>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" />
            </svg>
          </span>
          <div>
            <span className="h-sm">Exámenes Simulacros</span>
            <p>Exámenes completos con tiempo y el formato del parcial. Se corrigen al entregar, como en el aula.</p>
            <span className="pill modo-pista">planes de pago</span>
          </div>
        </button>
      </div>
    </div>
  );
}


