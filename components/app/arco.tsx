"use client";

import * as React from "react";

/**
 * El arco de dominio.
 *
 * Es la pieza que define la referencia que pasó Sairam: un medidor abierto con
 * marcas, el trazo de color recorriendo lo alcanzado, y la cifra en el centro.
 * El dato es el mismo que ya se mostraba como número plano — lo que cambia es
 * que ahora se ve cuánto falta, no solo cuánto hay.
 *
 * Dos decisiones que no son de adorno:
 *
 * - **Las marcas son la escala.** Sin ellas un arco es una forma bonita; con
 *   ellas el 43% se lee como «cuarenta y tres de cien» sin tener que leer el
 *   número. Van cada 5%, con las de cada 25% más largas.
 * - **El color va en el trazo, nunca en el relleno del arco.** El fuego sobre
 *   papel da 2.4:1: si el arco se rellenara y la cifra fuera encima, la cifra
 *   sería ilegible. La cifra va en tinta sobre el fondo de la tarjeta.
 */

/** 240° de recorrido, abierto abajo: un círculo cerrado no tiene principio. */
const BARRIDO = 240;
const INICIO = 90 + (360 - BARRIDO) / 2;

/**
 * Veinte divisiones: una marca cada 5 %.
 *
 * Estaban en 25, y con `i % Math.round(25 / 4)` —o sea `i % 6`— las marcas
 * largas caían en 0, 24, 48, 72 y 96 %. El comentario decía «las de cada 25 %
 * más largas» y ninguna de ellas estaba en un múltiplo de 25: el medidor
 * llevaba una escala que no marcaba lo que decía marcar.
 *
 * Con 20 divisiones, `i % 5` da 0, 25, 50, 75 y 100 exactos.
 */
const MARCAS = 20;
const MARCA_MAYOR = 5;

function polar(cx: number, cy: number, r: number, grados: number) {
  const rad = (grados * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arco(cx: number, cy: number, r: number, desde: number, hasta: number) {
  const a = polar(cx, cy, r, desde);
  const b = polar(cx, cy, r, hasta);
  const largo = hasta - desde > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${largo} 1 ${b.x} ${b.y}`;
}

export function Arco({
  valor,
  etiqueta,
  tamano = 232,
}: {
  /** 0 a 100. */
  valor: number;
  etiqueta?: string;
  tamano?: number;
}) {
  const pct = Math.max(0, Math.min(100, valor));
  const c = tamano / 2;
  const r = c - 22;

  // Se anima al montar, de cero al valor. Sin esto el arco aparece ya dibujado
  // y no se lee como «llegaste hasta aquí», solo como una forma.
  //
  // El recorrido usa `--sai-tiempo-profundidad`. NO `--sai-tiempo-atmosfera`,
  // que vale 26 s: es el token de los fondos que respiran, no de un dato.
  const [dibujado, setDibujado] = React.useState(0);
  React.useEffect(() => {
    const quieto =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (quieto) { setDibujado(pct); return; }
    const t = requestAnimationFrame(() => setDibujado(pct));
    return () => cancelAnimationFrame(t);
  }, [pct]);

  const fin = INICIO + (BARRIDO * dibujado) / 100;
  const largoTotal = (2 * Math.PI * r * BARRIDO) / 360;

  return (
    <div style={{ position: "relative", width: tamano, height: tamano * 0.78 }}>
      <svg
        width={tamano}
        height={tamano}
        viewBox={`0 0 ${tamano} ${tamano}`}
        style={{ display: "block", overflow: "visible" }}
        role="img"
        aria-label={`${pct} de 100${etiqueta ? ` · ${etiqueta}` : ""}`}
      >
        {/* Las marcas: la escala del medidor. */}
        {Array.from({ length: MARCAS + 1 }, (_, i) => {
          const g = INICIO + (BARRIDO * i) / MARCAS;
          const mayor = i % MARCA_MAYOR === 0;
          const a = polar(c, c, r + 7, g);
          const b = polar(c, c, r + (mayor ? 15 : 11), g);
          return (
            <line
              key={i}
              x1={a.x} y1={a.y} x2={b.x} y2={b.y}
              stroke="var(--sai-color-borde)"
              strokeWidth={mayor ? 1.6 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* La pista. */}
        <path
          d={arco(c, c, r, INICIO, INICIO + BARRIDO)}
          fill="none"
          stroke="var(--sai-color-relleno)"
          strokeWidth={12}
          strokeLinecap="round"
        />

        {/* Lo alcanzado. `strokeDasharray` en vez de recalcular la ruta: así el
            recorrido se puede animar con una transición y no con un bucle de
            fotogramas. */}
        <path
          d={arco(c, c, r, INICIO, INICIO + BARRIDO)}
          fill="none"
          stroke="var(--sai-color-accion-600)"
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={largoTotal}
          strokeDashoffset={largoTotal * (1 - dibujado / 100)}
          style={{ transition: "stroke-dashoffset var(--sai-tiempo-profundidad) var(--sai-curva)" }}
        />

        {/*
          EL PUNTO DE LA PUNTA · dice dónde quedó, que en un arco largo no es
          obvio de un vistazo.

          ── POR QUÉ SE MUEVE CON UNA ROTACIÓN Y NO CON `cx`/`cy` ─────────────
          Antes se dibujaba solo si `dibujado > 1`, o sea que MONTABA ya en su
          posición final mientras el arco seguía creciendo por debajo. Durante
          esos 360 ms el punto flotaba solo, despegado del trazo — que es
          exactamente lo que se veía y lo que parecía un error de geometría.

          Ahora existe desde el primer fotograma, en el arranque del arco, y lo
          que se anima es un GIRO alrededor del centro. Importa que sea un giro
          y no `cx`/`cy`: interpolar dos puntos de una circunferencia recorre
          la CUERDA, así que el punto cortaría por dentro en vez de seguir el
          arco. Girando, va pegado al trazo por construcción.
        */}
        <circle
          cx={polar(c, c, r, INICIO).x}
          cy={polar(c, c, r, INICIO).y}
          r={7}
          fill="var(--sai-color-papel)"
          stroke="var(--sai-color-accion-600)"
          strokeWidth={3}
          opacity={dibujado > 1 ? 1 : 0}
          style={{
            transformOrigin: `${c}px ${c}px`,
            transform: `rotate(${(BARRIDO * dibujado) / 100}deg)`,
            transition:
              "transform var(--sai-tiempo-profundidad) var(--sai-curva), opacity var(--sai-tiempo-hover) var(--sai-curva)",
          }}
        />
      </svg>

      {/* La cifra, centrada sobre el arco y en tinta: el fuego no lleva texto. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          top: "6%",
          display: "grid",
          placeContent: "center",
          textAlign: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            fontSize: "var(--sai-tipo-display-l)",
            fontWeight: "var(--sai-tipo-peso-dato)" as unknown as number,
            letterSpacing: "var(--sai-tipo-interletra-dato)",
            lineHeight: "var(--sai-tipo-dato-interlinea)",
            fontVariantNumeric: "tabular-nums",
            color: "var(--sai-color-tinta)",
          }}
        >
          {pct}
          <span style={{ fontSize: "var(--sai-tipo-titulo)", color: "var(--sai-color-apagado)" }}> %</span>
        </div>
        {etiqueta && (
          <div
            style={{
              marginTop: 8,
              maxWidth: tamano - 60,
              fontSize: "var(--sai-tipo-cuerpo-s)",
              lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)",
              color: "var(--sai-color-apagado)",
            }}
          >
            {etiqueta}
          </div>
        )}
      </div>
    </div>
  );
}
