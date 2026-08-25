"use client";

import * as React from "react";
import { Button } from "@/components/sai";

/**
 * La bienvenida: «Bienvenido» pasando por un muestrario de tipografías.
 *
 * ── QUÉ CAMBIA Y QUÉ NO ───────────────────────────────────────────────────
 * Cambia SOLO la palabra. La marca y la línea de abajo se quedan quietas en
 * la tipografía de la casa: son el suelo contra el que se mide el muestrario.
 * Cuando relevaba el bloque entero no había nada quieto con qué comparar, y
 * un muestrario sin referencia no se lee como muestrario.
 *
 * ── POR QUÉ CORTE SECO Y NO DISOLVENCIA ───────────────────────────────────
 * Esto ya no es el «hello» de Apple —aquel encabalga porque cada saludo es
 * una parada—, es el muestrario de un arranque: pasa rápido, a cortes, como
 * quien hojea un catálogo. Una disolvencia de 300 ms sobre una parada de 180
 * convertiría el muestrario en una mancha.
 *
 * ── POR QUÉ FRENA AL FINAL ────────────────────────────────────────────────
 * Las duraciones suben de 140 ms a 320: arranca a toda velocidad y va
 * frenando hasta posarse en la de la casa. Sin esa curva el muestrario se
 * corta en seco y parece que se trabó; con ella, aterriza.
 *
 * ── LAS OCHO SON DEL SISTEMA, Y SON BONITAS ───────────────────────────────
 * Nada de CDN: una fuente que se baja se cae en silencio y el efecto
 * desaparece sin que nadie se entere. macOS e iOS traen este catálogo de
 * fábrica y por ahí entra la mayoría de los alumnos. Los respaldos conservan
 * la categoría cuando no está la de Apple.
 */

const CLAVE_VISTA = "sai-bienvenida-vista";

/** ¿Ya la vio en este aparato? */
export function bienvenidaPendiente(): boolean {
  try { return localStorage.getItem(CLAVE_VISTA) !== "1"; } catch { return false; }
}

function marcarVista() {
  try { localStorage.setItem(CLAVE_VISTA, "1"); } catch {}
}

/**
 * `escala` corrige el ancho de cada familia. A corte seco importa más que
 * nunca: «Bienvenido» en American Typewriter mide bastante más que en Didot
 * al mismo tamaño en píxeles, y sin corregirlo la palabra tiembla de ancho
 * ocho veces en segundo y medio.
 */
const VOCES: { familia: string; escala: number; peso: number; interletra: string }[] = [
  { familia: 'Didot, "Bodoni MT", Georgia, serif', escala: 1.04, peso: 400, interletra: "-.02em" },
  { familia: 'Optima, Candara, "Gill Sans", sans-serif', escala: 1.0, peso: 400, interletra: "-.01em" },
  { familia: '"American Typewriter", Rockwell, "Courier New", serif', escala: 0.9, peso: 400, interletra: "-.03em" },
  { familia: 'Baskerville, "Libre Baskerville", Constantia, Georgia, serif', escala: 1.0, peso: 400, interletra: "-.02em" },
  { familia: 'Futura, "Century Gothic", "Trebuchet MS", sans-serif', escala: 0.95, peso: 500, interletra: "-.025em" },
  { familia: '"Hoefler Text", "Iowan Old Style", Palatino, serif', escala: 1.0, peso: 400, interletra: "-.02em" },
  { familia: '"Avenir Next", Avenir, "Segoe UI", sans-serif', escala: 0.97, peso: 500, interletra: "-.025em" },
  // La de la casa. Siempre al final: la palabra aterriza donde vive la app.
  { familia: "var(--sai-tipo-familia)", escala: 1.0, peso: 400, interletra: "-.03em" },
];

/** Cuánto dura cada muestra. Sube: arranca rápido y frena al posarse. */
const PARADAS = [140, 150, 165, 185, 215, 255, 320];

export function Bienvenida({ onSeguir }: { onSeguir: () => void }) {
  const [voz, setVoz] = React.useState(0);
  const [listo, setListo] = React.useState(false);

  React.useEffect(() => {
    marcarVista();

    // Quien pidió menos movimiento recibe el saludo ya puesto, en la de la
    // casa. Se salta entero, no se acelera: un muestrario rápido es justo lo
    // que esa preferencia está pidiendo evitar.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVoz(VOCES.length - 1);
      setListo(true);
      return;
    }

    const relojes: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const paso = () => {
      if (i >= VOCES.length - 1) { setListo(true); return; }
      const espera = PARADAS[i];
      i += 1;
      setVoz(i);
      relojes.push(setTimeout(paso, espera));
    };
    relojes.push(setTimeout(paso, PARADAS[0]));
    return () => relojes.forEach(clearTimeout);
  }, []);

  /** Quien tiene prisa no debería esperar a que termine el muestrario. */
  function saltar() {
    if (listo) return;
    setVoz(VOCES.length - 1);
    setListo(true);
  }

  const v = VOCES[voz];

  return (
    <main
      className="sai-armazon sai-bienvenida"
      onClick={saltar}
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
      {/* El contenido accesible se escribe una vez y lo visible va oculto al
          lector: si no, cambiar de tipografía ocho veces podría hacer que lo
          anunciara ocho veces. */}
      <h1 className="sai-solo-lector">Bienvenido a s.ai lab</h1>
      <p className="sai-solo-lector">
        Antes de empezar, unas preguntas para dejarlo a tu manera.
      </p>

      <div className="sai-saludo" aria-hidden>
        {/* Lo único que se mueve. */}
        <span
          className="sai-saludo-palabra"
          style={{
            fontFamily: v.familia,
            fontWeight: v.peso,
            letterSpacing: v.interletra,
            fontSize: `calc(var(--sai-saludo-cuerpo) * ${v.escala})`,
          }}
        >
          Bienvenido
        </span>
        {/* Lo que se queda quieto: el suelo contra el que se mide el resto. */}
        <span className="sai-saludo-marca">a <b>s.ai lab</b></span>
        <span className="sai-saludo-pie">
          Antes de empezar, unas preguntas para dejarlo a tu manera.
        </span>
      </div>

      <div
        className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
        style={{ marginTop: 36 }}
      >
        <Button variant="primaria" onClick={(e) => { e.stopPropagation(); onSeguir(); }}>
          Empezar
        </Button>
      </div>

      <style>{`
        .sai-bienvenida { --sai-saludo-cuerpo: clamp(40px, 9vw, 84px); }

        .sai-saludo {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          color: var(--sai-color-tinta);
        }
        /* Alto y ancho fijos: a corte seco, cada familia tiene su propia
           altura y sin reservar la caja el bloque entero brinca en cada
           muestra. La rejilla centra la palabra dentro de esa caja. */
        .sai-saludo-palabra {
          display: grid;
          place-items: center;
          min-height: calc(var(--sai-saludo-cuerpo) * 1.24);
          line-height: 1.1;
          white-space: nowrap;
        }
        .sai-saludo-marca {
          font-family: var(--sai-tipo-familia);
          font-size: clamp(17px, 3.2vw, 24px);
          letter-spacing: -.02em;
        }
        .sai-saludo-marca b { font-weight: 500; }
        /* El ancho va en px y no en unidades de carácter: un ch mide distinto
           en cada familia. Aquí la familia no cambia, pero se deja fijo para
           que el bloque no dependa de eso.
           (Ojo: nada de acentos graves aquí dentro — esta hoja vive en un
           literal de plantilla y un acento grave la cierra a media regla.) */
        .sai-saludo-pie {
          font-family: var(--sai-tipo-familia);
          font-size: 15px;
          line-height: 1.55;
          max-width: 30rem;
          letter-spacing: -.006em;
          color: var(--sai-color-apagado);
        }

        .sai-bienvenida-entra { opacity: 0; transition: opacity .45s var(--sai-curva); }
        .sai-bienvenida-entra.visible { opacity: 1; }

        /* Para lector de pantalla: fuera de la vista pero dentro del árbol.
           Con display:none saldría también del lector, que es lo contrario. */
        .sai-solo-lector {
          position: absolute;
          width: 1px; height: 1px;
          margin: -1px; padding: 0; border: 0;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }

        @media (prefers-reduced-motion: reduce) {
          .sai-bienvenida-entra { transition: none; }
        }
      `}</style>
    </main>
  );
}
