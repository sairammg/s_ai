"use client";

import * as React from "react";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * PENSANDO — el orbe del tutor
 * ══════════════════════════════════════════════════════════════════════════
 *
 * El «ai-loader» de 21st.dev traído a Zuno: un aro que gira con luces por
 * dentro y una palabra cuyas letras se encienden una tras otra.
 *
 * ── Lo que cambió, y por qué ──────────────────────────────────────────────
 *
 * 1. NO ES UN VELO A PANTALLA COMPLETA. El original es `fixed inset-0 z-50`
 *    con un degradado azul de borde a borde. Puesto tal cual en el tutor,
 *    cada respuesta taparía la conversación que el alumno está leyendo —y a
 *    veces está releyendo justo la respuesta anterior mientras pregunta otra
 *    cosa. Vive donde ya vivía la espera: en el hilo, donde antes latían tres
 *    puntos.
 *
 * 2. LOS AZULES SON VERDES. Sus sombras interiores van de #38bdf8 a #1e40af.
 *    Aquí el orbe se construye con la familia de Zuno: la lima como luz alta,
 *    el verde medio y el verde de la banda como fondo del pozo. Los tres son
 *    tokens, así que en nocturno el orbe se invierte con el resto de la app.
 *
 * 3. LAS LETRAS NO SE APAGAN, CAMBIAN DE COLOR. El original las anima de
 *    `opacity: .4` a `1`. Al 40 %, la tinta sobre papel se queda en 2.3:1 y
 *    eso es texto: reprueba el 4.5 durante más de la mitad del ciclo. Aquí el
 *    latido va de `apagado` (5.81:1) a `tinta`, así que ningún fotograma baja
 *    del mínimo. Se ve igual y se lee siempre.
 *
 * 4. SE PUEDE APAGAR. El original no trae `prefers-reduced-motion`, y esto es
 *    un aro girando sin parar más ocho letras latiendo: exactamente lo que esa
 *    preferencia existe para evitar. Sin movimiento queda el orbe quieto con
 *    su luz y la palabra en tinta — sigue diciendo «está pensando».
 *
 * Los dos valores que llegan por prop —el lado y el retraso de cada letra—
 * entran como variables CSS, no como propiedades en línea: la hoja decide
 * qué hacer con ellos (regla 1 del `CLAUDE.md`).
 */
export function Pensando({
  tamano = 132,
  texto = "Pensando",
}: {
  /** Lado del orbe, en píxeles. */
  tamano?: number;
  texto?: string;
}) {
  return (
    <div
      className="sai-pensando"
      style={{ "--sai-pensando-lado": `${tamano}px` } as React.CSSProperties}
    >

      {/* El aro es el que gira; las letras se quedan quietas en el centro. */}
      <span className="sai-pensando-aro" aria-hidden />

      <span className="sai-pensando-palabra" aria-hidden>
        {texto.split("").map((letra, i) => (
          <span
            key={i}
            className="sai-pensando-letra"
            style={{ "--sai-pensando-retraso": `${i * 0.1}s` } as React.CSSProperties}
          >
            {letra}
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
