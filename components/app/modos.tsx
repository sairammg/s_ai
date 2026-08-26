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
 *
 * ── LA HOJA ────────────────────────────────────────────────────────────────
 * Las cinco tarjetas ya no van sueltas sobre la arena: van sobre una hoja de
 * `papel` con 12 px de margen por lado y 12 px de calle entre ellas.
 *
 * El reclamo era «el fondo no hace que destaquen», y la referencia que le
 * gustó al dueño tiene las tarjetas pastel sobre blanco. La razón medible: la
 * arena (#EDE3D7) está en el MISMO matiz que el durazno y la terracota, así
 * que esas dos no tenían con qué separarse —ni luminancia ni croma— mientras
 * las frías se separaban por matiz. Cinco tarjetas con dos maneras distintas
 * de despegarse del fondo se leen como si unas estuvieran apagadas.
 *
 * Sobre papel el campo deja de competir: es casi acromático, así que cada
 * tinte aporta su propio color, y como los cinco 050 quedaron todos en L* 94
 * (ver `sai/color.css`) las cinco se separan **1.12:1, las cinco igual**.
 *
 * Y lo importante para «que se separen por igual»: cada tarjeta tiene
 * exactamente los mismos 12 px de papel alrededor, en los cuatro lados, caiga
 * donde caiga en la rejilla. La separación deja de depender de la posición.
 *
 * La hoja NO se lleva el titular de la pantalla: ese se queda sobre la arena,
 * que es donde ahora vive la luz de la marca. Tres planos, en este orden:
 * marco cálido → hoja de trabajo → tarjeta de color. Es la jerarquía que un
 * alumno lee sin que nadie se la explique.
 *
 * Los radios quedan concéntricos: hoja 28, margen 12, tarjeta 16. 28 − 12 = 16.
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
  { id: "repaso", nombre: "Repaso", glifo: "R", tinte: "var(--sai-color-superficie-alta)",
    que: "20 reactivos de todo el temario. Caen más los que peor dominas." },
  { id: "contrarreloj", nombre: "Contrarreloj", glifo: "90", tinte: "var(--sai-color-superficie-alta)",
    que: "Noventa segundos, los que puedas. Entrena recuperar rápido." },
  { id: "escribir", nombre: "Escribir el fármaco", glifo: "Rx", tinte: "var(--sai-color-superficie-alta)",
    que: "Una viñeta y lo sacas de la nada, sin opciones.", pideTema: true },
  { id: "opcion", nombre: "Opción múltiple", glifo: "ABC", tinte: "var(--sai-color-superficie-alta)",
    que: "Casos con cuatro opciones, como en el examen.", pideTema: true },
  { id: "farmadle", nombre: "Farmadle", glifo: "F", tinte: "var(--sai-color-superficie-alta)",
    que: "Adivina el fármaco del día por sus atributos." },
];

export function Modos({ onElegir }: { onElegir: (m: Modo, pideTema: boolean) => void }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header style={{ marginBottom: 20 }}>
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
            /* Las cinco tarjetas comparten superficie.
               Antes cada una llevaba su propio tinte 050 —durazno, rosa,
               verde, azul, lila— y dos de esos, menta y terracota, son
               colores de ESTADO: en SOAN existen solo en el feedback de
               respuesta. Verlos aquí, donde no significan «correcta» ni
               «fallada», les quita el significado justo donde sí lo tienen.
               Y el resto tampoco decía nada: el color era decoración.
               Ahora las cinco son el nivel 1 de la escalera —dE 6.90 sobre
               el marco de día, 7.95 de noche— y lo que las distingue es su
               glifo y su nombre, que es lo que de verdad las distingue. */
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
  /* La hoja. El filo es lo que la sostiene en nocturno, donde el papel y la
     página se distinguen apenas 1.04:1 y el sistema no tiene sombras: ahí el
     borde (1.28:1 contra la hoja) es la única orilla que hay. En claro la hoja
     ya se lee sola contra la arena a 1.22:1 y el filo solo la remata. */
  .sai-modos {
    /* El filo de las tarjetas sale de \`tinta\`, no del 600 de cada familia.
       Un filo por familia habría devuelto cinco separaciones distintas —el
       problema que se está arreglando— y habría puesto trazos de menta y de
       terracota a competir con las señales de «correcto» y de «atención»,
       que es lo que la regla 3 del CLAUDE.md protege. Uno solo, igual para
       las cinco, y \`tinta\` se invierte sola en nocturno. */
    --sai-modo-filo: color-mix(in srgb, var(--sai-color-tinta) 24%, transparent);
    --sai-modo-filo-alto: color-mix(in srgb, var(--sai-color-tinta) 44%, transparent);

    display: grid;
    /* Seis tramos, no cinco columnas: ver el bloque de saltos de abajo. */
    grid-template-columns: repeat(6, 1fr);
    gap: 12px;
    padding: 12px;
    background: var(--sai-color-papel);
    border: 1px solid var(--sai-color-borde);
    border-radius: var(--sai-radio-card);
  }

  /* ── Por qué la rejilla es de seis y no \`auto-fit\` ───────────────────────
     Con \`repeat(auto-fit, minmax(240px, 1fr))\` la fila caben cuatro y la
     quinta tarjeta se iba sola al renglón de abajo. Suelta sobre la arena eso
     solo se leía como «se acabaron las tarjetas»; sobre la hoja deja un hueco
     de papel vacío del ancho de tres tarjetas, y un hueco dentro de una caja
     se lee como un error de carga.

     Cinco es primo: NINGUNA rejilla de columnas iguales lo llena. Se llena con
     saltos explícitos sobre seis tramos —2+3 arriba y abajo—, así que la hoja
     nunca enseña papel de más y las dos primeras, que son las que cruzan el
     temario entero y son por donde se empieza, se llevan el mayor blanco.

     Los cortes son 1180 y 640, no los 900 del armazón: entre 900 y 1180 la
     columna lateral todavía se lleva 304 px, así que tres tarjetas ahí caen a
     260 y el título de «Escribir el fármaco» se parte en tres renglones. */
  .sai-modo { grid-column: span 3; }
  .sai-modo:nth-child(n + 3) { grid-column: span 2; }

  @media (max-width: 1180px) {
    .sai-modo,
    .sai-modo:nth-child(n + 3) { grid-column: span 3; }
    .sai-modo:nth-child(5) { grid-column: span 6; }
  }

  @media (max-width: 640px) {
    .sai-modo,
    .sai-modo:nth-child(n + 3),
    .sai-modo:nth-child(5) { grid-column: span 6; }
  }

  /* Nocturno: \`tinta\` ya es clara, así que el mismo color-mix da una línea de
     luz en vez de una de sombra. Baja a 20 y 36 porque sobre fondo oscuro el
     mismo porcentaje pesa más: a 24 la línea se veía como un borde metálico. */
  [data-modo=nocturno] .sai-modos {
    --sai-modo-filo: color-mix(in srgb, var(--sai-color-tinta) 20%, transparent);
    --sai-modo-filo-alto: color-mix(in srgb, var(--sai-color-tinta) 36%, transparent);
  }

  .sai-modo {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    min-height: 180px;
    padding: 20px;
    /* Filo de verdad y no \`inset box-shadow\`: en nocturno \`--sai-sombra-1\` y
       \`--sai-sombra-2\` valen \`none\`, y \`box-shadow: inset …, none\` es CSS
       inválido — el navegador tira la declaración entera y la tarjeta se queda
       sin orilla justo en el modo donde la orilla es lo único que hay. Con
       \`border\` los dos canales son independientes. */
    border: 1px solid var(--sai-modo-filo);
    /* 16, no 28: concéntrico con la hoja (28) menos su margen (12). */
    border-radius: var(--sai-radio-fila);
    text-align: left;
    cursor: pointer;
    font-family: var(--sai-tipo-familia);
    /* En claro, un susurro de elevación sobre el papel. En nocturno es
       \`none\`, que es la regla del sistema: de noche separa el filo. */
    box-shadow: var(--sai-sombra-1);
    transition:
      transform var(--sai-tiempo-presion) var(--sai-curva),
      border-color var(--sai-tiempo-hover) var(--sai-curva),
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
    font-size: var(--sai-tipo-cuerpo-s);
    letter-spacing: .01em;
    font-variant-numeric: tabular-nums;
  }

  /* El anillo salía de \`--sai-color-borde\`, que está calibrado contra papel y
     arena. Sobre un 050 nocturno (#2B200F y compañía) daba 1.1:1: el anillo
     no existía de noche. Va al mismo filo que la tarjeta, que se invierte
     solo, y así los dos trazos del componente son el mismo trazo. */
  .sai-modo-flecha {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    border: 1px solid var(--sai-modo-filo);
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
    /* El hover sube el filo Y la sombra. Solo la sombra dejaba el nocturno
       sin respuesta ninguna, porque ahí la sombra vale \`none\`. */
    .sai-modo:hover {
      border-color: var(--sai-modo-filo-alto);
      box-shadow: var(--sai-sombra-2);
      transform: translateY(-1px);
    }
    .sai-modo:hover .sai-modo-flecha {
      background: var(--sai-color-tinta);
      border-color: var(--sai-color-tinta);
      color: var(--sai-color-papel);
      transform: translate(2px, -2px);
    }
  }

  /* Va después del bloque de hover a propósito: misma especificidad, así que
     manda el orden. En el teléfono no hay cursor y esto es la única respuesta
     al toque; el filo se sube igual que en hover para que la señal no dependa
     de un movimiento que \`prefers-reduced-motion\` puede apagar. */
  .sai-modo:active {
    border-color: var(--sai-modo-filo-alto);
    transform: scale(.99);
  }

  /* El anillo de foco, escrito aquí a la fuerza.
     \`global.css\` lo pone con \`:where(a, button):focus-visible\`, y \`:where()\`
     no aporta especificidad: ese selector pesa lo mismo que \`.sai-modo\`
     (0,1,0). Mientras la tarjeta no declaraba \`box-shadow\` en reposo daba
     igual, pero al añadirle la elevación esta hoja —que se inyecta en el
     cuerpo, o sea DESPUÉS de global.css— habría ganado el empate y borrado el
     anillo. Quien navega con teclado se habría quedado sin saber dónde está,
     en el índice que es la puerta a los cinco modos.
     Con \`:focus-visible\` propio son 0,2,0 y el empate desaparece. Va al final
     para ganarle también al hover, que pesa lo mismo.

     El foco también sube el filo, y no es adorno: \`--sai-sombra-foco\` dibuja
     el anillo con #E5B685, que sobre la hoja da **1.78:1** — por debajo del
     3:1 que pide un indicador de foco. El filo alto sí llega a 3.16:1, así
     que en estas tarjetas quien navega con teclado tiene una señal medible
     aunque el anillo del sistema se quede corto. El anillo en sí no se toca
     aquí: es «un solo anillo en todo el sistema» y arreglarlo es un cambio de
     las diecisiete pantallas, no de esta. */
  .sai-modo:focus-visible {
    outline: none;
    border-color: var(--sai-modo-filo-alto);
    box-shadow: var(--sai-sombra-foco);
  }

  @media (prefers-reduced-motion: reduce) {
    .sai-modo, .sai-modo-flecha { transition: none; }
    .sai-modo:active { transform: none; }
    .sai-modo:hover { transform: none; }
    .sai-modo:hover .sai-modo-flecha { transform: none; }
  }`;
