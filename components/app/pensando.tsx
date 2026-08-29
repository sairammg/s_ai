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
    <div className="sai-pensando" style={{ width: tamano, height: tamano }}>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* El aro es el que gira; las letras se quedan quietas en el centro. */}
      <span className="sai-pensando-aro" aria-hidden />

      <span className="sai-pensando-palabra" aria-hidden>
        {texto.split("").map((letra, i) => (
          <span
            key={i}
            className="sai-pensando-letra"
            style={{ animationDelay: `${i * 0.1}s` }}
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
const HOJA = `
.sai-pensando {
  position: relative;
  display: grid;
  place-items: center;
  margin: var(--sai-espacio-4) 0 0;
  user-select: none;
}

/* ── El aro ──────────────────────────────────────────────────────────────
   Las sombras van A LA MITAD de las del original: las suyas están calculadas
   para 180 px y aquí el orbe mide 132. A tamaño completo, una sombra interior
   de 36 px en un orbe de 132 llena el centro y la palabra queda dentro de una
   mancha, que es justo lo que no puede pasar: la palabra va encima.

   EL CUERPO Y EL FILO NO ESTÁN EN EL ORIGINAL, Y AQUÍ HACEN FALTA. El suyo
   flota sobre un degradado casi negro, así que el orbe se recorta solo. Este
   vive sobre papel claro: sin un relleno y una orilla, las sombras interiores
   se difuminaban contra el fondo y quedaba una mancha verde abajo a la
   izquierda en vez de un objeto. El relleno es «superficie-alta» —un escalón,
   no un bloque— y la orilla es el filo del sistema. */
.sai-pensando-aro {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--sai-color-superficie-alta);
  animation: sai-pensando-giro 5s linear infinite;
}

@keyframes sai-pensando-giro {
  0% {
    transform: rotate(90deg);
    box-shadow:
      0 3px 6px 0 var(--sai-degradado-accion) inset,
      0 6px 9px 0 var(--sai-color-azul-600) inset,
      0 18px 24px 4px var(--sai-color-azul-900) inset,
      0 0 0 1px var(--sai-color-filo);
  }
  50% {
    transform: rotate(270deg);
    box-shadow:
      0 3px 6px 0 var(--sai-degradado-accion) inset,
      0 6px 3px 0 var(--sai-color-azul-600) inset,
      0 12px 24px 4px var(--sai-color-azul-900) inset,
      0 0 0 1px var(--sai-color-filo);
  }
  100% {
    transform: rotate(450deg);
    box-shadow:
      0 3px 6px 0 var(--sai-degradado-accion) inset,
      0 6px 9px 0 var(--sai-color-azul-600) inset,
      0 18px 24px 4px var(--sai-color-azul-900) inset,
      0 0 0 1px var(--sai-color-filo);
  }
}

/* ── La palabra ──────────────────────────────────────────────────────────
   Va encima del aro, en el centro del orbe. */
.sai-pensando-palabra {
  position: relative;
  z-index: 1;
  display: flex;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  letter-spacing: .02em;
}

/* EL LATIDO VA EN COLOR, NO EN OPACIDAD.
   El original va de opacity .4 a 1, y al 40 % la tinta sobre papel da 2.3:1 —
   esto es texto y el mínimo es 4.5. De «apagado» a «tinta» los dos extremos
   pasan (5.81 y 10.4), así que ningún fotograma reprueba. */
.sai-pensando-letra {
  display: inline-block;
  color: var(--sai-color-apagado);
  animation: sai-pensando-letra 3s infinite;
}

@keyframes sai-pensando-letra {
  0%, 100% { color: var(--sai-color-apagado); transform: none; }
  20%      { color: var(--sai-color-tinta);   transform: scale(1.15); }
  40%      { color: var(--sai-color-apagado); transform: none; }
}

/* ── Sin movimiento ──────────────────────────────────────────────────────
   Un aro girando sin parar más ocho letras latiendo es justo lo que esta
   preferencia existe para evitar. Apagado queda el orbe quieto con su luz y
   la palabra en tinta: se sigue leyendo «está pensando», que es todo lo que
   tenía que decir. */
@media (prefers-reduced-motion: reduce) {
  .sai-pensando-aro {
    animation: none;
    box-shadow:
      0 3px 6px 0 var(--sai-degradado-accion) inset,
      0 6px 9px 0 var(--sai-color-azul-600) inset,
      0 18px 24px 4px var(--sai-color-azul-900) inset,
      0 0 0 1px var(--sai-color-filo);
  }
  .sai-pensando-letra { animation: none; color: var(--sai-color-tinta); }
}
`;
