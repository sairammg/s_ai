"use client";

import * as React from "react";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * La bienvenida: el titular fijo y, debajo, la promesa tecleándose.
 *
 * ── SOLO ROTA EL ADJETIVO ─────────────────────────────────────────────────
 * «Aquí aprenderás de una manera » se queda quieto y lo único que se teclea y
 * se borra es la última palabra. Teclear la frase entera cada vuelta obliga a
 * releer lo mismo cinco veces y tarda el triple; con el arranque fijo, el ojo
 * ya sabe dónde mirar y solo cambia el remate. Es el patrón que funciona.
 *
 * ── LAS VELOCIDADES NO SON IGUALES ────────────────────────────────────────
 * Escribe a 55 ms por letra y borra a 32. Una mano escribe pensando y borra
 * de un tirón: con la misma velocidad en los dos sentidos el efecto se siente
 * mecánico, y borrar es la parte que nadie quiere ver.
 *
 * ── EL BOTÓN NO ESPERA AL BUCLE ───────────────────────────────────────────
 * Aparece en cuanto termina el primer adjetivo, no cuando acaba la vuelta
 * entera: el bucle es ambiente, no un trámite. Quien ya sabe a qué viene
 * entra al segundo y medio.
 *
 * ── ACCESIBILIDAD ─────────────────────────────────────────────────────────
 * El texto que se teclea cambia varias veces por segundo. Si estuviera en el
 * árbol accesible, un lector de pantalla lo anunciaría en bucle sin parar.
 * Va `aria-hidden` y la frase completa se escribe una sola vez, fuera de la
 * vista pero dentro del árbol.
 *
 * ── POR QUÉ SE VE UNA SOLA VEZ ────────────────────────────────────────────
 * `lienzo.css` ya lo dejó escrito: «una animación que se nota en una pantalla
 * de entrada se vuelve un tic al tercer inicio de sesión». Un alumno entra a
 * esto todos los días hasta el parcial.
 */

const CLAVE_VISTA = "sai-bienvenida-vista";

/** ¿Ya la vio en este aparato? */
export function bienvenidaPendiente(): boolean {
  try { return localStorage.getItem(CLAVE_VISTA) !== "1"; } catch { return false; }
}

function marcarVista() {
  try { localStorage.setItem(CLAVE_VISTA, "1"); } catch {}
}

const ARRANQUE = "Aquí aprenderás de una manera ";

/** Femeninos, porque el arranque dice «de una manera». */
const ADJETIVOS = ["diferente", "única", "divertida", "clara", "tuya"];

/**
 * El que manda es ESPERA_LLENO: es la pausa con la palabra puesta, y era lo
 * que hacía sentir lento el cambio aunque el tecleo fuera rápido. Baja de
 * 1400 a 700, que sigue dando tiempo de leer una palabra sola.
 * Escribir y borrar bajan también, pero manteniendo la proporción: se borra
 * casi al doble de rápido de lo que se escribe, porque una mano escribe
 * pensando y borra de un tirón.
 */
const VEL_ESCRIBE = 36;
const VEL_BORRA = 19;
const ESPERA_LLENO = 700;
const ESPERA_VACIO = 130;

export function Bienvenida({ onSeguir }: { onSeguir: () => void }) {
  const [texto, setTexto] = React.useState("");
  const [listo, setListo] = React.useState(false);

  React.useEffect(() => {
    marcarVista();

    // Quien pidió menos movimiento recibe la frase completa, sin teclado y
    // sin bucle. Se salta entero, no se acelera.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTexto(ADJETIVOS[0]);
      setListo(true);
      return;
    }

    let reloj: ReturnType<typeof setTimeout>;
    let i = 0;
    let n = 0;
    let borrando = false;

    const tic = () => {
      const palabra = ADJETIVOS[i];
      if (!borrando) {
        n += 1;
        setTexto(palabra.slice(0, n));
        if (n >= palabra.length) {
          borrando = true;
          reloj = setTimeout(tic, ESPERA_LLENO);
          return;
        }
        reloj = setTimeout(tic, VEL_ESCRIBE);
      } else {
        n -= 1;
        setTexto(palabra.slice(0, n));
        if (n <= 0) {
          borrando = false;
          i = (i + 1) % ADJETIVOS.length;
          reloj = setTimeout(tic, ESPERA_VACIO);
          return;
        }
        reloj = setTimeout(tic, VEL_BORRA);
      }
    };

    reloj = setTimeout(tic, 260);
    // El botón entra al terminar la primera palabra, no al cerrar la vuelta.
    const abre = setTimeout(
      () => setListo(true),
      260 + ADJETIVOS[0].length * VEL_ESCRIBE + 180
    );

    return () => { clearTimeout(reloj); clearTimeout(abre); };
  }, []);

  return (
    <main
      className="sai-armazon sai-bienvenida"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 20px 44px",
        textAlign: "center",
      }}
    >
      {/* Lo que lee un lector de pantalla: una vez, completo y sin bucle. */}
      <h1 className="sai-solo-lector">
        Bienvenido a s.ai lab. Aquí aprenderás de una manera diferente.
      </h1>

      <p className="sai-saludo-titular" aria-hidden>
        Bienvenido a <b>s.ai lab</b>
      </p>

      <p className="sai-saludo-promesa" aria-hidden>
        {ARRANQUE}
        <span className="sai-saludo-rota">{texto}</span>
        <span className="sai-saludo-cursor" />
      </p>

      <div
        className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
        style={{ marginTop: 36 }}
      >
        {/* El botón de reaparición, no el del sistema: la etiqueta se desliza
            y vuelve con flecha mientras el punto de fuego crece hasta llenarlo.
            Ese relleno es el único momento cromático pleno que permite la regla
            3 del CLAUDE.md, y le toca justo a la acción principal.
            Se compone, no se copia: el efecto ya vive en `boton-vivo.tsx` y si
            se ajusta, se ajusta en un solo sitio. */}
        <BotonVivo texto="Empezar" tono="tinta" onClick={onSeguir} />
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .sai-saludo-titular {
          margin: 0;
          font-size: clamp(30px, 6.4vw, 62px);
          line-height: 1.08;
          letter-spacing: -.03em;
          font-weight: var(--sai-tipo-peso-display);
          color: var(--sai-color-tinta);
          text-wrap: balance;
        }
        .sai-saludo-titular b { font-weight: var(--sai-tipo-peso-titulo); }

        /* Alto reservado en em: la línea que se teclea cambia de ancho todo el
           tiempo y en pantallas angostas pasa de una línea a dos. Sin la caja
           reservada, el botón de abajo brincaría en cada letra. */
        .sai-saludo-promesa {
          margin: 20px 0 0;
          min-height: 3.2em;
          font-size: clamp(16px, 2.6vw, 21px);
          line-height: 1.55;
          letter-spacing: -.01em;
          color: var(--sai-color-texto-medio);
          max-width: 34rem;
        }
        .sai-saludo-rota {
          color: var(--sai-color-tinta);
          font-weight: var(--sai-tipo-peso-titulo);
        }
        /* El cursor, como en la referencia de Framer: un BLOQUE macizo, no una
           raya. Es lo que distingue ese efecto de un typewriter cualquiera —
           la raya fina se lee como un campo de texto, el bloque se lee como
           una terminal.

           Las medidas van en em y no en px para que sigan al tamaño del texto:
           la línea usa clamp() y va de 16 a 21 px, y un bloque de píxeles fijos
           se vería enorme en móvil y raquítico en escritorio.

           Toma el color del acento que el alumno eligió, así que no hay un
           naranja escrito a mano ni se pisa ninguna señal. */
        @keyframes sai-cursor { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0 } }

        /* El bloque tenía clase en el JSX y NINGUNA regla base: su único
           estilo vivía dentro del @media de movimiento reducido, así que para
           todo el mundo era un «span» vacío que no pintaba nada. Se verificó
           en la maqueta, que es otro archivo, y no en el componente.

           Y ese «span» iba escrito con signos de menor y mayor de verdad, lo
           que costó una hidratación entera: dentro de un bloque de estilo el
           servidor los serializa escapados y el cliente no, así que React
           veía dos hojas distintas, tiraba el HTML del servidor y volvía a
           pintar la raíz completa en el navegador. En un bloque de estilo no
           se escriben etiquetas ni acentos graves; van entre comillas
           angulares, como el resto de los comentarios de este archivo. */
        .sai-saludo-cursor {
          display: inline-block;
          /* En em y no en px: la línea usa clamp() de 16 a 21 px, y un bloque
             de píxeles fijos se vería enorme en el celular y raquítico en
             escritorio. */
          width: .55em;
          height: 1.05em;
          margin-left: .06em;
          vertical-align: -.16em;
          border-radius: 1px;
          background: var(--sai-acento-nucleo, var(--sai-color-fuego-600));
          animation: sai-cursor 1s steps(1, end) infinite;
        }

        /* 450 ms no es una duración del sistema: «tiempo.css» tiene cinco y
           ninguna es esa. La más larga que existe para algo que entra son los
           220 de «entrada», y aquí basta — el botón lleva esperando desde que
           terminó de teclearse la primera palabra, no hace falta que además se
           tome medio segundo en aparecer. */
        .sai-bienvenida-entra { opacity: 0; transition: opacity var(--sai-tiempo-entrada) var(--sai-curva); }
        .sai-bienvenida-entra.visible { opacity: 1; }

        /* «.sai-solo-lector» ya NO se declara aquí: es una utilidad global y
           vive en «ajustes.css». Estaba solo en este archivo, así que existía
           únicamente mientras esta pantalla estuviera montada. */

        @media (prefers-reduced-motion: reduce) {
          .sai-saludo-cursor { animation: none; opacity: 1; }
          .sai-bienvenida-entra { transition: none; }
        }
      ` }} />
    </main>
  );
}
