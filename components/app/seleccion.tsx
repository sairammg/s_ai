"use client";

import * as React from "react";

/**
 * Selección · UNA fila, una geometría, en toda la app.
 *
 * ── QUÉ HABÍA ANTES ────────────────────────────────────────────────────────
 * Cinco controles distintos para el mismo trabajo —escoger algo de una lista—
 * y ninguno se parecía al de al lado:
 *
 *   responder (opcion.tsx)     letra gris suelta · alto 44 · relleno 14/16
 *                              seleccionada = filo + sombra interior
 *   alta (perfil-ia.tsx)       círculo o cuadro azul · alto 56 · relleno 12/20
 *                              seleccionada = filo azul
 *   segmentado (controles.tsx) sin marca · píldora 12 · relleno papel
 *   temario                    sin marca · radio 16 · relleno papel
 *   acentos (apariencia.tsx)   punto · círculo de 44
 *
 * Tres marcas distintas, dos alturas, cuatro radios y TRES mecanismos para
 * decir «esta es la que elegiste». Un alumno que pasa del alta a responder
 * cambia de idioma sin cambiar de app.
 *
 * ── LA REGLA ───────────────────────────────────────────────────────────────
 * La marca dice la CARDINALIDAD y nada más. Lo demás no varía nunca:
 *
 *   una de varias   marca redonda        (lo que un radio ha sido siempre)
 *   varias a la vez marca cuadrada       (lo que una casilla ha sido siempre)
 *   un reactivo     marca cuadrada CON LETRA — porque la explicación de abajo
 *                   dice «la B», y esa letra tiene que estar donde el ojo ya
 *                   la busca, no flotando al lado
 *
 * La letra no es una excepción a la geometría: es lo que va DENTRO de la misma
 * marca de 22px que ocupa el círculo. Misma caja, mismo sitio, mismo hueco.
 * Eso es lo que hace que las dos pantallas se sientan la misma app.
 *
 * ── UN SOLO MECANISMO PARA «ELEGIDA» ───────────────────────────────────────
 * La marca se llena del color de señal y el filo de la fila toma ese color.
 * Se acabaron las sombras interiores en una pantalla y los rellenos de fondo
 * en otra. El fondo de la fila SIEMPRE es papel: la regla 3 del CLAUDE.md dice
 * que el color va en filos y trazos, y la única superficie que se tiñe en todo
 * el sistema es el relleno del botón principal.
 *
 * Contrastes medidos, papel sobre el color de señal lleno:
 *   día    azul 5.86 · menta 5.88 · terracota 5.88
 *   noche  azul 8.13 · menta 8.29 · terracota 6.61
 * La letra apagada sobre papel da 6.99 de día y 6.47 de noche.
 * Ninguno baja de AA.
 */

/* ── Señales ─────────────────────────────────────────────────────────────── */

/**
 * Qué significa el color, no cómo se ve.
 *
 * `elegida` es azul porque en v3.6 azul es «señal». `correcta` es menta
 * —«verificado, en rango»— y `fallada` es terracota —«atención, nunca rojo»—.
 * Quien escriba una pantalla nueva pide el SIGNIFICADO y el color sale solo;
 * así nadie tiene que acordarse de qué familia tocaba.
 */
export type Senal = "elegida" | "correcta" | "fallada" | "ninguna";

const COLOR: Record<Exclude<Senal, "ninguna">, string> = {
  elegida: "var(--sai-color-azul-600)",
  correcta: "var(--sai-color-menta-600)",
  fallada: "var(--sai-color-terracota-600)",
};

/* ── Medidas ─────────────────────────────────────────────────────────────── */

/**
 * Las medidas de la fila. Todas salen de las escalas del sistema.
 *
 * El alto es 56 y no 44: 44 es el MÍNIMO táctil, no una medida de diseño, y
 * estas filas llevan dos líneas de texto la mitad de las veces. Las de
 * responder estaban en 44 y las del alta en 56 — se unifican hacia arriba,
 * porque bajar apretaría el enunciado de un reactivo.
 */
const ALTO = 56;
const RELLENO = "12px 20px";
const MARCA = 22;

/* ── La marca ────────────────────────────────────────────────────────────── */

export type FormaMarca = "una" | "varias" | "letra";

function Marca({
  forma,
  letra,
  senal,
}: {
  forma: FormaMarca;
  letra?: string;
  senal: Senal;
}) {
  const encendida = senal !== "ninguna";
  const color = encendida ? COLOR[senal as Exclude<Senal, "ninguna">] : undefined;

  return (
    <span
      aria-hidden
      className="sai-sel-marca"
      style={{
        flex: "0 0 auto",
        display: "grid",
        placeItems: "center",
        width: MARCA,
        height: MARCA,
        // Redonda si es una sola; cuadrada si son varias o si lleva letra.
        // La letra necesita el cuadro: dentro de un círculo de 22 una «B» con
        // su acento queda apretada contra la curva.
        borderRadius: forma === "una" ? 999 : "var(--sai-radio-xs)",
        border: `1.5px solid ${encendida ? color : "var(--sai-color-borde)"}`,
        background: encendida ? color : "transparent",
        // La pista hereda este color: llena, el dibujo va en papel; apagada, el
        // dibujo tiene que ser visible sobre papel o no se vería nada.
        color: encendida ? "var(--sai-color-papel)" : "var(--sai-color-apagado)",
        fontSize: 11,
        fontWeight: "var(--sai-tipo-peso-titulo)" as unknown as number,
        lineHeight: 1,
        fontVariantNumeric: "var(--sai-tipo-cifras)",
        transition:
          "border-color var(--sai-tiempo-hover) var(--sai-curva), background var(--sai-tiempo-hover) var(--sai-curva), color var(--sai-tiempo-hover) var(--sai-curva)",
      }}
    >
      {forma === "letra" ? (
        letra
      ) : forma === "varias" ? (
        <svg
          className="sai-sel-pista"
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 12.5l5.5 5.5L20 6" />
        </svg>
      ) : (
        <span
          className="sai-sel-pista"
          style={{ width: 8, height: 8, borderRadius: 999, background: "currentColor" }}
        />
      )}
    </span>
  );
}

/* ── La fila ─────────────────────────────────────────────────────────────── */

export type FilaProps = {
  titulo: React.ReactNode;
  detalle?: React.ReactNode;
  forma: FormaMarca;
  /** Solo cuando `forma` es «letra». */
  letra?: string;
  senal?: Senal;
  /** Marca ARIA: qué está activo para el lector, aunque la señal sea otra. */
  activa?: boolean;
  desactivada?: boolean;
  onClick?: () => void;
  /** Lo que va al final de la fila: una etiqueta, un dato. */
  cola?: React.ReactNode;
};

export function Fila({
  titulo,
  detalle,
  forma,
  letra,
  senal = "ninguna",
  activa,
  desactivada,
  onClick,
  cola,
}: FilaProps) {
  const encendida = senal !== "ninguna";
  const color = encendida ? COLOR[senal as Exclude<Senal, "ninguna">] : undefined;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desactivada}
      className="sai-sel-fila"
      /* El feedback de respuesta cuelga de este atributo: al cambiar de
         «ninguna» a «correcta» o «fallada», la regla de la marca es nueva y la
         animación arranca sola. Sin JavaScript de por medio, que es lo que la
         hace NO bloqueante — el alumno puede seguir al siguiente reactivo
         mientras el latido todavía corre. */
      data-senal={senal !== "ninguna" ? senal : undefined}
      role={forma === "varias" ? undefined : "radio"}
      aria-checked={forma === "varias" ? undefined : !!activa}
      aria-pressed={forma === "varias" ? !!activa : undefined}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
        textAlign: "left",
        cursor: desactivada ? "default" : "pointer",
        padding: RELLENO,
        minHeight: ALTO,
        borderRadius: "var(--sai-radio-fila)",
        // El fondo SIEMPRE es papel. El color vive en el filo y en la marca.
        background: "var(--sai-color-papel)",
        border: `1px solid ${encendida ? color : "var(--sai-color-filo)"}`,
        fontFamily: "var(--sai-tipo-familia)",
        transition:
          "border-color var(--sai-tiempo-hover) var(--sai-curva), transform var(--sai-tiempo-presion) var(--sai-curva)",
      }}
    >
      <Marca forma={forma} letra={letra} senal={senal} />

      <span style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: "block",
            fontSize: "var(--sai-tipo-cuerpo)",
            lineHeight: 1.4,
            color: "var(--sai-color-tinta)",
          }}
        >
          {titulo}
        </span>
        {detalle && (
          <span
            style={{
              display: "block",
              marginTop: 4,
              fontSize: "var(--sai-tipo-cuerpo-s)",
              lineHeight: 1.4,
              color: "var(--sai-color-apagado)",
            }}
          >
            {detalle}
          </span>
        )}
      </span>

      {cola && <span style={{ flex: "none" }}>{cola}</span>}
    </button>
  );
}

/* ── El grupo ────────────────────────────────────────────────────────────── */

/**
 * El envoltorio del grupo.
 *
 * Existe por accesibilidad, no por estilo: un `role="radio"` suelto, fuera de
 * su `radiogroup`, es ARIA inválido — el lector no sabría que las opciones se
 * excluyen entre sí. Estaba puesto a mano en unas pantallas y olvidado en
 * otras. Aquí no se puede olvidar.
 */
export function Grupo({
  etiqueta,
  varias,
  children,
  style,
}: {
  etiqueta: string;
  varias?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    /*
     * El aire entre filas lo pone el GRUPO, no cada fila.
     *
     * Cada fila traía su propio `marginBottom: 8`, que es el error clásico: el
     * espacio entre dos hermanas no le pertenece a ninguna de las dos, le
     * pertenece a quien las junta. Con margen propio, la última fila deja 8px
     * colgando contra el borde de la card, y quien quiera una lista más
     * apretada tiene que pelearse con el componente.
     */
    <div
      role={varias ? "group" : "radiogroup"}
      aria-label={etiqueta}
      style={{ display: "grid", gap: 8, ...style }}
    >
      {children}
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />
    </div>
  );
}

/**
 * Los estados que no caben en el atributo de estilo.
 *
 * El hover enseña la pista a media tinta: es un ensayo de lo que va a pasar al
 * tocar, y por eso la pista se dibuja SIEMPRE —aunque esté apagada— en vez de
 * montarse y desmontarse en cada movimiento del ratón.
 *
 * Va por __html y no como hijo de texto: React escapa los hijos de texto en el
 * servidor y no en el cliente, y eso rompe la hidratación en silencio. La
 * explicación larga está en «boton-vivo.tsx».
 */
const HOJA = `
.sai-sel-pista { opacity: 0; transition: opacity var(--sai-tiempo-hover) var(--sai-curva); }
.sai-sel-fila[aria-checked=true] .sai-sel-pista,
.sai-sel-fila[aria-pressed=true] .sai-sel-pista { opacity: 1; }

@media (hover: hover) and (pointer: fine) {
  .sai-sel-fila:hover:not(:disabled) { border-color: var(--sai-color-borde); }
  .sai-sel-fila:hover:not(:disabled) .sai-sel-marca { border-color: var(--sai-color-apagado); }
  .sai-sel-fila:hover:not(:disabled) .sai-sel-pista { opacity: .45; }
  .sai-sel-fila[aria-checked=true]:hover .sai-sel-pista,
  .sai-sel-fila[aria-pressed=true]:hover .sai-sel-pista { opacity: 1; }
}

/* En táctil no hay cursor: la respuesta al dedo es la presión. */
.sai-sel-fila:active:not(:disabled) { transform: scale(.995); }

@media (prefers-reduced-motion: reduce) {
  .sai-sel-fila, .sai-sel-marca, .sai-sel-pista { transition: none; }
  .sai-sel-fila:active:not(:disabled) { transform: none; }
}
`;
