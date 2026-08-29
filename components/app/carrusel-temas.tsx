"use client";

import * as React from "react";
import type { Materia, Topico } from "@/lib/temario";
import { PARCIALES } from "@/lib/temario";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL CARRUSEL DE TEMAS
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Adaptado del «FeatureCarousel» de 21st.dev al lenguaje de Zuno. La forma es
 * la suya: panel oscuro a la izquierda con una rueda vertical de fichas, y a
 * la derecha una baraja donde la anterior y la siguiente se ven giradas al
 * fondo. Lo que cambia es todo lo demás, y cada cambio tiene su motivo.
 *
 * ── Lo que NO se copió, y por qué ─────────────────────────────────────────
 *
 * 1. LAS TRES DEPENDENCIAS. Pedía `motion/react` y dos paquetes de iconos.
 *    Sus animaciones son transformaciones FIJAS por estado —la activa está en
 *    x:0 scale:1, la anterior en x:-100 scale:.85 rotate:-3— y eso es
 *    exactamente lo que hace una transición CSS. El muelle daría un rebote
 *    distinto; a cambio, aquí `prefers-reduced-motion` apaga todo con una
 *    regla y no hace falta cargar una librería de física en un teléfono que
 *    se abre la noche antes del parcial.
 *
 * 2. LAS FOTOS DE UNSPLASH. En Zuno las tarjetas son fotos porque Zuno vende
 *    un producto y la foto ES el contenido. Aquí el contenido es el tema, y
 *    una foto de archivo sobre «Sistema autónomo» no enseña nada: ocuparía el
 *    80 % de la tarjeta para decir menos que la línea de texto que tapa.
 *    La tarjeta lleva los datos del tema, que es lo que se mira para decidir.
 *
 * 3. EL AVANCE AUTOMÁTICO cada tres segundos. El original es un carrusel de
 *    marketing: nadie lo toca y tiene que moverse solo para que se vea. Esto
 *    es un SELECTOR. Una tarjeta que cambia sola mientras el alumno lee cuál
 *    le conviene es un blanco móvil, y el toque cae en el tema equivocado.
 *
 * ── Los colores, medidos ──────────────────────────────────────────────────
 *
 * El panel azul #62B2FE pasa al verde oscuro de Zuno (#1F3634), que es el de
 * la banda del pie de la plantilla. Sobre él:
 *
 *   ficha apagada   texto blanco al 70 %  ·  filo blanco al 24 %
 *   ficha activa    relleno LIMA con tinta #243027 — 10.96:1
 *
 * La lima solo rellena, nunca es trazo ni texto: contra blanco da 1.25:1. Es
 * la misma regla que en toda la app, y aquí se cumple porque el texto que va
 * encima es la tinta oscura de la plantilla.
 */

/** Alto de cada ficha de la rueda. Fija el paso del desplazamiento. */
const PASO = 60;

/** Cuántas fichas se ven a cada lado antes de que la opacidad llegue a cero. */
const ALCANCE = 4;

/**
 * Distancia mínima entre dos posiciones de un anillo.
 *
 * Sin esto, pasar del último tema al primero recorrería diecisiete fichas
 * hacia arriba en vez de una hacia abajo: la rueda daría una vuelta entera
 * cada vez que se cierra el ciclo.
 */
function distanciaAnillo(i: number, actual: number, largo: number): number {
  let d = i - actual;
  if (d > largo / 2) d -= largo;
  if (d < -largo / 2) d += largo;
  return d;
}

export type ModoPractica = "escribir" | "opcion";

export function CarruselTemas({
  topicos,
  materia,
  dominioDe,
  reactivosDe,
  esAsesino,
  recomendado,
  onPracticar,
}: {
  topicos: Topico[];
  materia: Materia;
  dominioDe: (t: Topico) => number | null;
  reactivosDe: (t: Topico) => number | null;
  esAsesino: (t: Topico) => boolean;
  /** El tema que el panel recomienda, si está en la lista. */
  recomendado?: Topico | null;
  onPracticar: (t: Topico, modo: ModoPractica) => void;
}) {
  const [actual, setActual] = React.useState(0);
  const rueda = React.useRef<HTMLDivElement>(null);

  // Al cambiar de materia o de búsqueda la lista es otra: volver al principio
  // evita quedarse apuntando a un índice que ya no existe.
  React.useEffect(() => {
    setActual(0);
  }, [topicos]);

  // Se arranca en el recomendado, que es la respuesta a «¿por dónde empiezo?».
  React.useEffect(() => {
    if (!recomendado) return;
    const i = topicos.findIndex((t) => t.titulo === recomendado.titulo);
    if (i >= 0) setActual(i);
  }, [recomendado, topicos]);

  const largo = topicos.length;
  const tema = topicos[actual];

  const mover = React.useCallback(
    (paso: number) => {
      setActual((v) => (v + paso + largo) % largo);
    },
    [largo]
  );

  if (!largo || !tema) return null;

  const pct = dominioDe(tema);
  const reactivos = reactivosDe(tema);
  const asesino = esAsesino(tema);

  return (
    <div
      className="sai-car"
      role="group"
      aria-label="Temas"
      // El paso de la rueda lo dicta el componente y lo usa la hoja. Escrito en
      // los dos sitios, el día que uno cambie el otro se queda y las fichas se
      // encabalgan sin que nada avise.
      style={{ ["--sai-car-paso" as string]: `${PASO}px` }}
      onKeyDown={(e) => {
        // Las flechas mueven la rueda, como en cualquier lista vertical.
        if (e.key === "ArrowDown") { e.preventDefault(); mover(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); mover(-1); }
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* ═══ LA RUEDA ══════════════════════════════════════════════════════ */}
      <div className="sai-car-rueda">
        {/* Los dos velos: la rueda no termina en seco arriba y abajo, se
            desvanece. Sin ellos las fichas se cortan a media letra contra el
            borde y se lee como un error de dibujado, no como un ciclo. */}
        <span className="sai-car-velo sai-car-velo-arriba" aria-hidden />
        <span className="sai-car-velo sai-car-velo-abajo" aria-hidden />

        <div className="sai-car-pista" ref={rueda}>
          {topicos.map((t, i) => {
            const d = distanciaAnillo(i, actual, largo);
            const fuera = Math.abs(d) > ALCANCE;
            return (
              <button
                key={t.titulo}
                type="button"
                className="sai-car-ficha"
                data-activa={i === actual ? "si" : undefined}
                // `inert` no basta en navegadores viejos: se saca del orden de
                // tabulación a mano para que el teclado no visite fichas que
                // están fuera de la vista.
                tabIndex={fuera ? -1 : 0}
                aria-hidden={fuera || undefined}
                aria-current={i === actual ? "true" : undefined}
                data-fuera={fuera ? "si" : undefined}
                // Variables y no `transform` en línea: un estilo en línea solo
                // se vence con `!important`, y la tira horizontal del teléfono
                // necesita anular estas dos. Con variables, la hoja manda y no
                // hace falta ninguna excepción.
                style={{
                  ["--sai-car-d" as string]: d,
                  ["--sai-car-op" as string]: fuera ? 0 : 1 - Math.abs(d) * 0.22,
                }}
                onClick={() => setActual(i)}
              >
                {/* El punto sustituye al icono del original. Tres iconos
                    abstractos en una columna se vuelven tres manchas iguales;
                    un punto que se enciende dice «esta» y nada más. */}
                <span className="sai-car-punto" aria-hidden />
                <span className="sai-car-ficha-texto">{t.titulo}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══ LA BARAJA ═════════════════════════════════════════════════════ */}
      <div className="sai-car-baraja">
        <div className="sai-car-escena">
          {topicos.map((t, i) => {
            const d = distanciaAnillo(i, actual, largo);
            const estado = d === 0 ? "activa" : d === -1 ? "antes" : d === 1 ? "despues" : "fuera";
            return (
              <article
                key={t.titulo}
                className="sai-car-tarjeta"
                data-estado={estado}
                aria-hidden={estado !== "activa" || undefined}
              >
                <TarjetaTema
                  topico={t}
                  materia={materia}
                  pct={dominioDe(t)}
                  reactivos={reactivosDe(t)}
                  asesino={esAsesino(t)}
                  viva={estado === "activa"}
                  onPracticar={onPracticar}
                />
              </article>
            );
          })}
        </div>

        {/* La cuenta y los mandos, al pie. En el original la posición vivía
            dentro de la tarjeta, encima de la foto; aquí la tarjeta ya está
            llena de datos del tema y meterle además su número la carga. */}
        <div className="sai-car-mandos">
          <button type="button" className="sai-car-mando" onClick={() => mover(-1)} aria-label="Tema anterior">
            <Galon vuelta />
          </button>
          <span className="sai-car-cuenta">
            {actual + 1} de {largo}
          </span>
          <button type="button" className="sai-car-mando" onClick={() => mover(1)} aria-label="Tema siguiente">
            <Galon />
          </button>
        </div>
      </div>

      {/* La región viva anuncia el cambio sin repetir la tarjeta entera: para
          quien no la ve, lo que cambió es qué tema está seleccionado. */}
      <p className="sai-car-aviso" aria-live="polite">
        {tema.titulo}. {pct == null ? "Sin practicar" : `${pct} % de dominio`}.
        {reactivos != null && ` ${reactivos} reactivos.`}
        {asesino && " Tema asesino, pesa uno punto seis."}
      </p>
    </div>
  );
}

/** La cara de la tarjeta. Datos del tema, no una foto. */
function TarjetaTema({
  topico, materia, pct, reactivos, asesino, viva, onPracticar,
}: {
  topico: Topico;
  materia: Materia;
  pct: number | null;
  reactivos: number | null;
  asesino: boolean;
  viva: boolean;
  onPracticar: (t: Topico, modo: ModoPractica) => void;
}) {
  const p = PARCIALES[topico.parcial];
  const vacio = reactivos === 0;

  return (
    <div className="sai-car-cara">
      <div className="sai-car-cinta">
        <span className="sai-eyebrow">
          {p.numero}<sup>{p.ordinal}</sup> parcial
        </span>
        {asesino && <span className="sai-car-asesino">asesino ×1.6</span>}
      </div>

      <h3 className="sai-car-titulo">{topico.titulo}</h3>
      <p className="sai-car-sub">{topico.sub}</p>

      <div className="sai-car-cifras">
        <span className="sai-car-cifra">
          <span className="sai-car-num">{pct == null ? "—" : pct}</span>
          <span className="sai-car-uni">{pct == null ? "" : "%"}</span>
          <span className="sai-car-pie">{pct == null ? "sin practicar" : "de dominio"}</span>
        </span>
        <span className="sai-car-cifra">
          <span className="sai-car-num">{reactivos ?? "—"}</span>
          <span className="sai-car-pie">reactivos</span>
        </span>
      </div>

      {/* Los botones solo existen en la tarjeta viva: las de atrás están
          giradas y a media opacidad, y un botón ahí es un blanco que se puede
          tocar sin querer. */}
      <div className="sai-car-acciones">
        {vacio ? (
          <p className="sai-car-vacio">Este tema todavía no tiene reactivos.</p>
        ) : materia === "lab" ? (
          <button
            type="button"
            className="sai-car-boton"
            tabIndex={viva ? 0 : -1}
            onClick={() => onPracticar(topico, "opcion")}
          >
            Resolver los casos
          </button>
        ) : (
          <>
            <button
              type="button"
              className="sai-car-boton"
              tabIndex={viva ? 0 : -1}
              onClick={() => onPracticar(topico, "escribir")}
            >
              Escribir el fármaco
            </button>
            <button
              type="button"
              className="sai-car-boton sai-car-boton-sobrio"
              tabIndex={viva ? 0 : -1}
              onClick={() => onPracticar(topico, "opcion")}
            >
              Opción múltiple
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Galon({ vuelta }: { vuelta?: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round"
         style={vuelta ? { transform: "rotate(180deg)" } : undefined}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/**
 * La hoja del carrusel.
 *
 * Sin comillas invertidas en el contenido: esto es una plantilla literal y una
 * comilla invertida la cerraría a media hoja. La convención son las angulares.
 */
const HOJA = `
/* ══ EL ARMAZÓN ══════════════════════════════════════════════════════════ */
.sai-car {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  border-radius: var(--sai-radio-card);
  overflow: hidden;
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  font-family: var(--sai-tipo-familia);
}

/* ══ LA RUEDA ════════════════════════════════════════════════════════════
   El verde oscuro de la banda del pie de Zuno, no el azul del original. Es el
   color que la plantilla ya usa para el bloque que manda. */
.sai-car-rueda {
  position: relative;
  overflow: hidden;
  background: var(--sai-color-banda);
  min-height: 420px;
  padding: var(--sai-espacio-5);
}

/* Los velos van del propio verde a transparente: es lo que hace que la rueda
   parezca un ciclo sin final en vez de una lista recortada. */
.sai-car-velo {
  position: absolute;
  left: 0;
  right: 0;
  height: var(--sai-espacio-8);
  pointer-events: none;
  z-index: 2;
}
.sai-car-velo-arriba { top: 0; background: linear-gradient(to bottom, var(--sai-color-banda), transparent); }
.sai-car-velo-abajo  { bottom: 0; background: linear-gradient(to top, var(--sai-color-banda), transparent); }

.sai-car-pista {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center start;
  padding-inline: var(--sai-espacio-5);
}

/* ── La ficha ───────────────────────────────────────────────────────────── */
.sai-car-ficha {
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  gap: var(--sai-espacio-2);
  max-width: 100%;
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-4);
  border-radius: 999px;
  /* 40 % y no 24: sobre la banda, el filo al 24 daba 2.12:1 y el mínimo de
     un objeto gráfico es 3. Al 40 son 3.47. */
  border: 1px solid color-mix(in srgb, var(--sai-color-sobre-banda) 40%, transparent);
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  color: color-mix(in srgb, var(--sai-color-sobre-banda) 70%, transparent);
  -webkit-tap-highlight-color: transparent;
  /* La posición en la rueda la manda el componente en «--sai-car-d», que es
     la distancia en pasos hasta la ficha activa. */
  transform: translateY(calc(var(--sai-car-d, 0) * var(--sai-car-paso, 60px)));
  opacity: var(--sai-car-op, 1);
  transition:
    transform var(--sai-tiempo-profundidad) var(--sai-curva),
    opacity var(--sai-tiempo-profundidad) var(--sai-curva),
    background var(--sai-tiempo-hover) var(--sai-curva),
    border-color var(--sai-tiempo-hover) var(--sai-curva),
    color var(--sai-tiempo-hover) var(--sai-curva);
}
.sai-car-ficha[data-fuera="si"] { pointer-events: none; }
.sai-car-ficha-texto {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* El punto: apagado es un aro, encendido es sólido. */
.sai-car-punto {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px currentColor;
  transition: background var(--sai-tiempo-hover) var(--sai-curva);
}

/* LA ACTIVA VA EN LIMA, y por eso su texto es la tinta oscura de la
   plantilla: la lima da 1.25:1 contra blanco, así que solo puede rellenar y
   solo aguanta texto oscuro encima. Medido: 10.96:1. */
.sai-car-ficha[data-activa="si"] {
  background: var(--sai-degradado-accion);
  border-color: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
  z-index: 3;
}
.sai-car-ficha[data-activa="si"] .sai-car-punto { background: currentColor; }

@media (hover: hover) and (pointer: fine) {
  .sai-car-ficha:not([data-activa="si"]):hover {
    border-color: color-mix(in srgb, var(--sai-color-sobre-banda) 64%, transparent);
    color: var(--sai-color-sobre-banda);
  }
}

/* ══ LA BARAJA ═══════════════════════════════════════════════════════════ */
.sai-car-baraja {
  display: grid;
  grid-template-rows: 1fr auto;
  gap: var(--sai-espacio-4);
  padding: var(--sai-espacio-5);
  background: var(--sai-color-papel);
}

.sai-car-escena {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 360px;
}

/* Las tres posiciones del original, con los mismos números: la activa al
   frente, la anterior y la siguiente a 100 px, al 85 % y giradas tres grados.
   Lo que cambia es el motor —una transición, no un muelle— y con él se va el
   rebote. A cambio, «prefers-reduced-motion» lo apaga entero con una regla. */
.sai-car-tarjeta {
  grid-area: 1 / 1;
  width: min(420px, 100%);
  box-sizing: border-box;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-superficie);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  transition:
    transform var(--sai-tiempo-profundidad) var(--sai-curva),
    opacity var(--sai-tiempo-profundidad) var(--sai-curva);
}
.sai-car-tarjeta[data-estado="activa"]  { transform: none; opacity: 1; z-index: 20; box-shadow: 0 0 0 1px var(--sai-color-filo), var(--sai-sombra-3); }
.sai-car-tarjeta[data-estado="antes"]   { transform: translateX(-100px) scale(.85) rotate(-3deg); opacity: .4; z-index: 10; pointer-events: none; }
.sai-car-tarjeta[data-estado="despues"] { transform: translateX(100px) scale(.85) rotate(3deg);  opacity: .4; z-index: 10; pointer-events: none; }
.sai-car-tarjeta[data-estado="fuera"]   { transform: scale(.7); opacity: 0; z-index: 0; pointer-events: none; }

/* ── La cara ────────────────────────────────────────────────────────────── */
.sai-car-cara { padding: var(--sai-espacio-5); }
.sai-car-cinta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sai-espacio-2);
  margin-bottom: var(--sai-espacio-4);
}
/* El énfasis del asesino es TIPOGRÁFICO y no cromático: terracota es color de
   estado y vive en el acuse de respuesta. Un tema que pesa x1.6 es una
   prioridad, no un error del alumno. */
.sai-car-asesino {
  font-size: var(--sai-tipo-cuerpo-s);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}

.sai-car-titulo {
  margin: 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
  color: var(--sai-color-tinta);
  text-wrap: balance;
}
.sai-car-sub {
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

.sai-car-cifras {
  display: flex;
  gap: var(--sai-espacio-6);
  margin: var(--sai-espacio-5) 0;
  padding: var(--sai-espacio-4) 0;
  border-block: 1px solid var(--sai-color-filo);
}
.sai-car-cifra { display: flex; align-items: baseline; gap: 4px; flex-wrap: wrap; }
.sai-car-num {
  font-size: var(--sai-tipo-dato);
  font-weight: 300;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-car-uni { font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }
.sai-car-pie {
  flex-basis: 100%;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

.sai-car-acciones { display: flex; flex-wrap: wrap; gap: var(--sai-espacio-2); }
.sai-car-vacio {
  margin: 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}

/* El botón que avanza es LIMA con tinta oscura, como toda la app. El sobrio
   es blanco con filo. */
.sai-car-boton {
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-4);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
  transition: transform var(--sai-tiempo-presion) var(--sai-curva);
}
.sai-car-boton-sobrio {
  background: var(--sai-color-superficie);
  color: var(--sai-color-tinta);
  box-shadow: inset 0 0 0 1px var(--sai-color-borde);
}
@media (hover: hover) and (pointer: fine) {
  .sai-car-boton:hover { transform: translateY(-1px); }
}
.sai-car-boton:active { transform: translateY(0) scale(.995); }

/* ── Los mandos ─────────────────────────────────────────────────────────── */
.sai-car-mandos {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sai-espacio-3);
}
.sai-car-mando {
  display: grid;
  place-items: center;
  width: var(--sai-espacio-tactil);
  height: var(--sai-espacio-tactil);
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  color: var(--sai-color-texto-medio);
  transition: background var(--sai-tiempo-hover) var(--sai-curva), color var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-car-mando:hover { background: var(--sai-color-superficie); color: var(--sai-color-tinta); }
}
.sai-car-cuenta {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

/* La región viva no se ve, pero tiene que existir en el árbol para que el
   lector de pantalla la vigile: por eso se recorta y no se apaga. */
.sai-car-aviso {
  position: absolute;
  width: 1px; height: 1px;
  margin: -1px; padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ── Estrecho ───────────────────────────────────────────────────────────── */
/* Bajo 860 la rueda y la baraja no caben lado a lado sin dejar la tarjeta en
   240 px. Se apilan, y la rueda pasa a una tira horizontal: en vertical
   ocuparía media pantalla del teléfono para elegir. */
@media (max-width: 860px) {
  .sai-car { grid-template-columns: 1fr; }
  .sai-car-rueda { min-height: 0; padding: var(--sai-espacio-3); }
  .sai-car-pista {
    position: static;
    display: flex;
    gap: var(--sai-espacio-2);
    overflow-x: auto;
    padding: 0;
    scrollbar-width: none;
  }
  .sai-car-pista::-webkit-scrollbar { display: none; }
  /* En la tira las fichas no se desplazan: la posición la lleva el scroll. */
  .sai-car-ficha { transform: none; opacity: 1; flex: none; }
  .sai-car-ficha[data-fuera="si"] { pointer-events: auto; }
  .sai-car-velo { display: none; }
  .sai-car-escena { min-height: 0; }
  .sai-car-tarjeta[data-estado="antes"],
  .sai-car-tarjeta[data-estado="despues"],
  .sai-car-tarjeta[data-estado="fuera"] { opacity: 0; transform: scale(.9); }
}

@media (prefers-reduced-motion: reduce) {
  .sai-car-ficha,
  .sai-car-tarjeta,
  .sai-car-boton,
  .sai-car-mando { transition: none; }
  .sai-car-tarjeta[data-estado="antes"],
  .sai-car-tarjeta[data-estado="despues"] { transform: none; opacity: 0; }
  .sai-car-boton:active { transform: none; }
}
`;
