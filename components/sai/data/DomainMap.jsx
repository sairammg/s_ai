import React from 'react';

/**
 * EL MAPA DE DOMINIO · seis ejes, cuatro anillos, un solo polígono.
 *
 * ── QUÉ CAMBIÓ EN LA FASE 2 ───────────────────────────────────────────────
 *
 * 1. LOS RÓTULOS SALEN DEL SVG Y PASAN A SER HTML.
 *
 *    Eran `<text>` dentro del `viewBox`, y eso traía tres problemas a la vez
 *    que en realidad eran el mismo:
 *
 *    · No se envuelven. Un nombre largo no cabía, así que quien lo usaba tenía
 *      que recortarlo en JavaScript a 18 caracteres: en pantalla se leía
 *      «GENERALIDADES Y…» y «REPOSICIÓN DE…». La abreviatura no la pedía el
 *      diseño, la imponía el SVG.
 *    · No respetan la escala tipográfica. El `viewBox` mide 648 de ancho y se
 *      dibujaba a 460 px, o sea a escala 0.71: un `fontSize: 15` acababa
 *      RENDERIZÁNDOSE A 10.6 px. El código decía 15 y la pantalla enseñaba 10,
 *      por debajo del suelo de legibilidad del sistema.
 *    · Se salían del recorte. Los ejes laterales desaparecían por el borde, y
 *      la salida había sido un `overflow: visible` que solo movía el problema
 *      al recorte de la tarjeta.
 *
 *    En HTML se envuelven solos, usan las clases del sistema y no hay nada que
 *    recortar. El SVG se queda con lo que sabe hacer: la forma.
 *
 * 2. AHORA SE VEN LOS VALORES. El diagnóstico decía «sin valores ni leyenda»,
 *    y era cierto: el mapa enseñaba una silueta y el alumno tenía que adivinar
 *    si aquel vértice era un 40 o un 70. Cada eje lleva su porcentaje.
 *
 * 3. LOS COLORES SALEN DE LOS TOKENS. Los puntos iban en #2E5FD0, #6155C4,
 *    #2E8A72 y #6B7479, y el relleno en tres azules de v3.6 escritos a mano.
 *    Ninguno era token, así que ninguno seguía al modo nocturno.
 */

const CX = 280, CY = 200, R = 145;

/** Los seis vértices, empezando arriba y girando a favor del reloj. */
function punto(i, r) {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
}

const anillo = (r) => Array.from({ length: 6 }, (_, i) => punto(i, r).join(',')).join(' ');

/** Dónde cae el rótulo de cada eje dentro de la rejilla de 3×3. */
const CELDA = ['arriba', 'derecha-alta', 'derecha-baja', 'abajo', 'izquierda-baja', 'izquierda-alta'];

export function DomainMap({ axes = [], values = [], kinds = [], className = '', style, ...rest }) {
  const id = React.useId().replace(/:/g, '');
  const forma = values.map((v, i) => punto(i, (v / 100) * R).join(',')).join(' ');

  return (
    <div className={`sai-radar ${className}`.trim()} style={style} {...rest}>
      <svg
        className="sai-radar-lienzo"
        viewBox="0 0 560 400"
        role="img"
        aria-label={
          'Dominio por tema. ' +
          axes.map((a, i) => `${a}: ${Math.round(values[i] ?? 0)} por ciento`).join('. ')
        }
      >
        {/* Los anillos son LA ESCALA, no decoración: sin ellos un polígono es
            una forma bonita y con ellos el 44 % se lee como «cerca de la
            mitad». Van en `borde` y no en `filo` — el filo es el separador más
            tenue del sistema y aquí desaparecía. */}
        <g fill="none" stroke="var(--sai-color-borde)" strokeWidth="1">
          {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={anillo(R * k)} />)}
          <path d={Array.from({ length: 6 }, (_, i) => `M${CX} ${CY} L${punto(i, R).join(' ')}`).join(' ')} />
        </g>

        <defs>
          {/* El relleno sale de la familia de acción y del acento de señal: dos
              cortes 050 del sistema, no tres azules escritos a mano. */}
          <linearGradient id={`relleno${id}`} x1="0.12" y1="0" x2="0.88" y2="1">
            <stop offset="0" stopColor="var(--sai-color-senal-600)" stopOpacity=".28" />
            <stop offset="1" stopColor="var(--sai-color-accion-600)" stopOpacity=".22" />
          </linearGradient>
        </defs>

        <polygon points={forma} fill={`url(#relleno${id})`} />
        <polygon
          points={forma}
          fill="none"
          stroke="var(--sai-color-tinta)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        <g stroke="var(--sai-color-papel)" strokeWidth="2.5">
          {values.map((v, i) => {
            const [x, y] = punto(i, (v / 100) * R);
            const sinDatos = (kinds[i] ?? 'motor') === 'sinDatos';
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="6"
                fill={sinDatos ? 'var(--sai-color-apagado)' : 'var(--sai-color-tinta)'}
              />
            );
          })}
        </g>
      </svg>

      {/* Los rótulos, en HTML: se envuelven solos, usan la escala del sistema y
          nadie los tiene que abreviar. */}
      {axes.map((a, i) => (
        <div className="sai-radar-eje" data-celda={CELDA[i]} key={`${a}-${i}`}>
          <span className="sai-radar-nombre">{a}</span>
          <span className="sai-radar-valor">{Math.round(values[i] ?? 0)} %</span>
        </div>
      ))}
    </div>
  );
}
