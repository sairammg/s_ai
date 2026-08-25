"use client";

import * as React from "react";
import { Button } from "@/components/sai";

/**
 * La bienvenida: «Bienvenido» escrito a mano, trazo por trazo.
 *
 * ── POR QUÉ ES SVG Y NO UNA TIPOGRAFÍA ────────────────────────────────────
 * Lo que se dibuja es el ESQUELETO del trazo, no el contorno de una letra.
 * Esa es la diferencia entre que parezca una mano escribiendo y que parezca
 * un globo inflándose: con una fuente script animada verías su contorno —dos
 * líneas persiguiéndose— y el efecto se cae.
 *
 * Además no depende de que el aparato tenga instalada una cursiva decente.
 * En Android no hay ninguna, y el saludo habría aterrizado en Arial justo en
 * los teléfonos por donde entra la mayoría de los alumnos. Suisse Intl
 * tampoco tiene corte manuscrito, así que no había de dónde sacarlo.
 *
 * Las diez letras están trazadas sobre una pauta —ascendente 56, altura de x
 * 130, enlace 156, base 200— y la inclinación la pone un `skewX(-9)` al
 * grupo, no los números: así se afina sin volver a dibujar nada.
 *
 * ── POR QUÉ SE VE UNA SOLA VEZ ────────────────────────────────────────────
 * `lienzo.css` ya dejó escrito el aprendizaje: «una animación que se nota en
 * una pantalla de entrada se vuelve un tic al tercer inicio de sesión». Un
 * alumno entra a esto todos los días las tres semanas antes del parcial. Se
 * marca en el navegador y no vuelve a aparecer, ni siquiera si pospone el
 * cuestionario y regresa mañana.
 */

const CLAVE_VISTA = "sai-bienvenida-vista";

/** ¿Ya la vio en este aparato? */
export function bienvenidaPendiente(): boolean {
  try { return localStorage.getItem(CLAVE_VISTA) !== "1"; } catch { return false; }
}

function marcarVista() {
  try { localStorage.setItem(CLAVE_VISTA, "1"); } catch {}
}

/** Unidades de trazo por milisegundo, y la pluma en el aire entre trazo y trazo. */
const VELOCIDAD = 1.15;
const LEVANTAR = 55;

/**
 * Antes de pintar, no después.
 *
 * `useEffect` corre DESPUÉS de que el navegador pinta, así que la palabra
 * completa alcanzaba a verse un cuadro entero antes de desaparecer y
 * empezarse a dibujar. Un parpadeo que delata el truco en el primer segundo
 * de la app.
 *
 * `useLayoutEffect` corre antes de pintar, pero en el servidor no existe y
 * React avisa por consola en cada render. Se elige uno u otro según dónde
 * estemos, que es el patrón de siempre para esto.
 */
const useEfectoDePintado =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export function Bienvenida({ onSeguir }: { onSeguir: () => void }) {
  const svg = React.useRef<SVGSVGElement | null>(null);
  const [listo, setListo] = React.useState(false);

  useEfectoDePintado(() => {
    marcarVista();
    const raiz = svg.current;
    if (!raiz) return;
    const trazos = Array.from(raiz.querySelectorAll<SVGPathElement>(".sai-trazo"));

    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (quieto) { setListo(true); return; }

    let t = 260;                      // un respiro antes del primer trazo
    const animaciones: Animation[] = [];
    trazos.forEach((p, k) => {
      const L = p.getTotalLength();
      p.style.strokeDasharray = String(L);
      p.style.strokeDashoffset = String(L);
      // La duración sale del LARGO del trazo, no es la misma para todos. Con
      // duraciones iguales la «B» —que mide seis veces lo que una «i»— sale
      // disparada y la «i» se arrastra; con velocidad constante la pluma se
      // mueve como se mueve una pluma. Ese detalle es todo el efecto.
      const dur = Math.max(90, L / VELOCIDAD);
      animaciones.push(p.animate(
        [{ strokeDashoffset: L }, { strokeDashoffset: 0 }],
        { duration: dur, delay: t, easing: "linear", fill: "forwards" }
      ));
      // Los puntos de las íes son los dos últimos trazos y van al final, que
      // es cuando los pone quien escribe de verdad: por eso su pausa es más
      // larga, la pluma tiene que volver atrás.
      t += dur + (k >= trazos.length - 3 ? LEVANTAR * 3 : LEVANTAR);
    });

    const reloj = setTimeout(() => setListo(true), t + 120);
    return () => {
      clearTimeout(reloj);
      animaciones.forEach((a) => a.cancel());
    };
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
      <h1 style={{ margin: 0 }}>
      <svg ref={svg} className="sai-firma" viewBox="0 30 736 190" role="img" aria-label="Bienvenido a s.ai lab">
      <g transform="skewX(-9)">
      <path className="sai-trazo" d="M52,196 C64,148 72,102 77,64 C79,48 98,42 110,52 C126,66 116,98 90,122 C86,126 83,127 81,127 C106,118 138,134 135,162 C132,188 102,204 75,196 C94,199 124,184 156,156"/>
      <path className="sai-trazo" d="M162,156 C167,152 173,134 183,131 C193,128 190,164 190,200 C194,186 201,174 210,156"/>
      <path className="sai-trazo" d="M210,156 C219,148 227,140 236,133 C246,126 243,121 232,126 C222,131 218,152 227,172 C234,188 247,198 257,190 C263,185 268,170 272,156"/>
      <path className="sai-trazo" d="M272,156 C277,152 282,134 292,131 C302,128 299,164 299,200 C303,178 310,134 322,131 C332,128 329,164 329,200 C334,186 341,174 350,156"/>
      <path className="sai-trazo" d="M350,156 C355,152 362,133 372,131 C382,129 379,170 388,199 C395,172 400,140 407,132 C413,127 417,150 420,166"/>
      <path className="sai-trazo" d="M420,156 C429,148 437,140 446,133 C456,126 453,121 442,126 C432,131 428,152 437,172 C444,188 457,198 467,190 C473,185 478,170 482,156"/>
      <path className="sai-trazo" d="M482,156 C487,152 492,134 502,131 C512,128 509,164 509,200 C513,178 520,134 532,131 C542,128 539,164 539,200 C544,186 551,174 560,156"/>
      <path className="sai-trazo" d="M560,156 C565,152 571,134 581,131 C591,128 588,164 588,200 C592,186 599,174 608,156"/>
      <path className="sai-trazo" d="M608,156 C610,148 618,130 632,130 C646,130 647,154 634,166 C621,178 623,198 642,200 C646,172 652,116 658,58 C661,100 656,158 656,200 C661,187 670,174 680,156"/>
      <path className="sai-trazo" d="M680,156 C683,150 693,131 708,130 C723,129 728,154 720,178 C714,196 697,206 690,192 C684,180 689,170 700,163 C711,156 720,148 724,138 C732,133 740,143 746,155"/>
      <path className="sai-trazo sai-tilde" d="M192,98 l1,0"/>
      <path className="sai-trazo sai-tilde" d="M590,98 l1,0"/>
      </g>
      </svg>
      </h1>

      <p className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
         style={{ margin: "12px 0 0", fontSize: "clamp(17px, 3.2vw, 24px)", letterSpacing: "-.02em", color: "var(--sai-color-tinta)" }}>
        a <b style={{ fontWeight: 500 }}>s.ai lab</b>
      </p>

      <p className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
         style={{ margin: "18px 0 0", fontSize: 15, color: "var(--sai-color-apagado)", maxWidth: "44ch" }}>
        Antes de empezar, unas preguntas para que el tutor te explique como tú entiendes.
      </p>

      <div className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
           style={{ marginTop: 32 }}>
        <Button variant="primaria" onClick={onSeguir}>Empezar</Button>
      </div>

      <style>{`
        .sai-firma {
          display: block;
          margin-inline: auto;
          width: min(700px, 86vw);
          height: auto;
          /* El astil de la «d» y el bucle de la «B» se salen de la caja. */
          overflow: visible;
        }
        .sai-trazo {
          fill: none;
          stroke: var(--sai-color-tinta);
          stroke-width: 6;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        /* Los puntos de las íes: trazo casi nulo, todo el peso en el remate. */
        .sai-tilde { stroke-width: 7.5; }

        .sai-bienvenida-entra {
          opacity: 0;
          transition: opacity .5s var(--sai-curva);
        }
        .sai-bienvenida-entra.visible { opacity: 1; }

        /* Sin movimiento: la palabra ya está escrita —el efecto se salta en el
           efecto, no aquí— y lo de abajo aparece sin desvanecido. */
        @media (prefers-reduced-motion: reduce) {
          .sai-bienvenida-entra { transition: none; }
        }
      `}</style>
    </main>
  );
}
