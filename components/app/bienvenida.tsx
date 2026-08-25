"use client";

import * as React from "react";
import { Button } from "@/components/sai";

/**
 * La bienvenida: el saludo COMPLETO relevando tipografías.
 *
 * ── EL RELEVO ES DE TODO EL BLOQUE, NO DE UNA PALABRA ─────────────────────
 * La versión anterior solo cambiaba «Bienvenido»: el resto —la marca y la
 * línea de abajo— estaba en opacidad 0 hasta el final, así que no había nada
 * más a lo que mirarle la tipografía. Ahora el bloque entero está a la vista
 * desde el primer cuadro y cambia junto, que es lo que hace que se lea como
 * «la pantalla se cambió de ropa» y no como un truco sobre una palabra.
 *
 * ── LAS CINCO SON BONITAS, Y ESO COSTÓ UNA VUELTA ─────────────────────────
 * La lista anterior era Georgia, Impact, Courier New y Trebuchet. Son
 * literalmente las «web-safe fonts» de 2005: las únicas con las que se podía
 * contar antes de que existieran las fuentes web, y por eso una página que
 * las usa se ve de esa época. El diagnóstico del dueño fue exacto.
 *
 * El callejón venía de no querer depender de un CDN —una fuente que se baja
 * se cae en silencio y el efecto desaparece sin que nadie se entere—. Pero
 * macOS e iOS traen un catálogo precioso instalado de fábrica, y por ahí
 * entra la mayoría de los alumnos:
 *
 *   Didot               serif de alto contraste, editorial, de revista
 *   Optima              humanista sin remates, astas flareadas
 *   American Typewriter egipcia con carácter (la máquina de escribir, bien hecha)
 *   Avenir Next         geométrica humanista, limpia y cálida
 *   Suisse Intl         la de la casa
 *
 * Cada pareja consecutiva sigue saltando de categoría —que es lo que hace que
 * el cambio se vea— pero ahora las cinco son tipografías que alguien elegiría
 * a propósito. Los respaldos conservan la categoría cuando no está la de
 * Apple: Bodoni en vez de Didot, Candara en vez de Optima, Rockwell en vez de
 * American Typewriter, Century Gothic en vez de Avenir.
 *
 * ── EL RITMO ──────────────────────────────────────────────────────────────
 * 900 ms quieto + 300 ms de relevo = 1.2 s por tipografía, el compás del
 * «hello» de Apple. El relevo ENCABALGA: la que se va y la que llega conviven
 * esos 300 ms, así que nunca hay un cuadro en blanco.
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

/**
 * `escala` corrige el ancho: «Bienvenido» en American Typewriter mide bastante
 * más que en Didot al mismo tamaño en píxeles, y sin corregirlo la palabra
 * pega un salto en cada relevo y se lee como un error de carga.
 */
const VOCES: { familia: string; escala: number; peso: number; interletra: string }[] = [
  { familia: 'Didot, "Bodoni MT", "Playfair Display", Georgia, serif',
    escala: 1.04, peso: 400, interletra: "-.02em" },
  { familia: 'Optima, Candara, "Gill Sans", "Gill Sans MT", sans-serif',
    escala: 1.0, peso: 400, interletra: "-.01em" },
  { familia: '"American Typewriter", Rockwell, "Courier New", serif',
    escala: 0.9, peso: 400, interletra: "-.03em" },
  { familia: '"Avenir Next", Avenir, Futura, "Century Gothic", sans-serif',
    escala: 0.97, peso: 500, interletra: "-.025em" },
  { familia: "var(--sai-tipo-familia)",
    escala: 1.0, peso: 400, interletra: "-.03em" },
];

const QUIETO = 900;
const CRUCE = 300;

export function Bienvenida({ onSeguir }: { onSeguir: () => void }) {
  const [voz, setVoz] = React.useState(0);
  /** La que se está yendo, mientras dura el relevo. `null` el resto del tiempo. */
  const [saliente, setSaliente] = React.useState<number | null>(null);
  const [listo, setListo] = React.useState(false);

  React.useEffect(() => {
    marcarVista();

    // Quien pidió menos movimiento recibe el saludo ya puesto, en la de la
    // casa. Se salta entero, no se acelera: una versión rápida de algo que
    // marea sigue mareando.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVoz(VOCES.length - 1);
      setListo(true);
      return;
    }

    const relojes: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const paso = () => {
      if (i >= VOCES.length - 1) { setListo(true); return; }
      const iba = i;
      i += 1;
      setSaliente(iba);
      setVoz(i);
      // La saliente se retira del DOM cuando termina su animación, no antes:
      // quitarla en el mismo cuadro cancelaría el encabalgado.
      relojes.push(setTimeout(() => setSaliente(null), CRUCE));
      relojes.push(setTimeout(paso, QUIETO + CRUCE));
    };
    relojes.push(setTimeout(paso, QUIETO));
    return () => relojes.forEach(clearTimeout);
  }, []);

  /** Quien tiene prisa no debería esperar cinco segundos para tocar algo. */
  function saltar() {
    if (listo) return;
    setVoz(VOCES.length - 1);
    setSaliente(null);
    setListo(true);
  }

  /** Una copia completa del bloque, en una de las cinco voces. */
  const bloque = (i: number, clase: string) => (
    <div
      key={`${clase}-${i}`}
      className={`sai-saludo-capa ${clase}`}
      aria-hidden
      style={{
        fontFamily: VOCES[i].familia,
        fontWeight: VOCES[i].peso,
        letterSpacing: VOCES[i].interletra,
      }}
    >
      <span
        className="sai-saludo-palabra"
        style={{ fontSize: `calc(var(--sai-saludo-cuerpo) * ${VOCES[i].escala})` }}
      >
        Bienvenido
      </span>
      <span className="sai-saludo-marca">a s.ai lab</span>
      <span className="sai-saludo-pie">
        Antes de empezar, unas preguntas para dejarlo a tu manera.
      </span>
    </div>
  );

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
      {/* El contenido accesible se escribe una sola vez y las capas animadas
          van ocultas: si no, un lector de pantalla leería el saludo entero dos
          veces en cada relevo, ocho veces en cinco segundos. */}
      <h1 className="sai-solo-lector">Bienvenido a s.ai lab</h1>
      <p className="sai-solo-lector">
        Antes de empezar, unas preguntas para dejarlo a tu manera.
      </p>

      <div className="sai-saludo-pila">
        {saliente !== null && bloque(saliente, "sale")}
        {bloque(voz, "entra")}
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

        /* Las dos capas comparten celda, así que se cruzan encima del mismo
           sitio en vez de empujarse. Alto fijo porque las cinco familias miden
           distinto y si no, el botón de abajo brincaría en cada relevo. */
        .sai-saludo-pila {
          display: grid;
          place-items: center;
          min-height: calc(var(--sai-saludo-cuerpo) * 2.4);
        }
        .sai-saludo-capa {
          grid-area: 1 / 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          color: var(--sai-color-tinta);
        }
        .sai-saludo-palabra { line-height: 1.1; white-space: nowrap; }
        .sai-saludo-marca { font-size: clamp(17px, 3.2vw, 24px); }
        /* El ancho va en px y no en unidades de carácter: un ch mide distinto
           en cada familia, así que la misma frase caía en una línea con
           American Typewriter y en dos con Didot, y el bloque brincaba de
           alto en mitad del relevo.
           (Ojo: nada de acentos graves aquí dentro — esta hoja vive en un
           literal de plantilla y un acento grave la cierra a media regla.) */
        .sai-saludo-pie {
          font-size: 15px;
          line-height: 1.55;
          max-width: 30rem;
          color: var(--sai-color-apagado);
        }

        .sai-saludo-capa.entra { animation: sai-voz-entra ${CRUCE}ms var(--sai-curva) both; }
        .sai-saludo-capa.sale  { animation: sai-voz-sale  ${CRUCE}ms var(--sai-curva) both; }
        @keyframes sai-voz-entra {
          from { opacity: 0; transform: translateY(10px) }
          to   { opacity: 1; transform: none }
        }
        @keyframes sai-voz-sale {
          from { opacity: 1; transform: none }
          to   { opacity: 0; transform: translateY(-10px) }
        }

        .sai-bienvenida-entra { opacity: 0; transition: opacity .5s var(--sai-curva); }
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
          .sai-saludo-capa { animation: none; }
          .sai-bienvenida-entra { transition: none; }
        }
      `}</style>
    </main>
  );
}
