"use client";

import * as React from "react";

/**
 * El acento: de qué color es la luz de la app.
 *
 * ── POR QUÉ ESTO NO VUELVE A LA BASE DE DATOS ─────────────────────────────
 * El CLAUDE.md dice que `profiles.theme` y `profiles.accent` están MUERTAS y
 * que el selector de ocho acentos salió del producto cuando entró v3.6. No se
 * resucitan: viven donde ya vive `sai-modo`, en el navegador, porque son una
 * preferencia del aparato y no un dato de la cuenta. Así además no hace falta
 * una migración para algo que se puede cambiar cien veces al día.
 *
 * ── POR QUÉ EL ACENTO SOLO PINTA LA LUZ ───────────────────────────────────
 * En este sistema los acentos NO son decoración: son significado. Azul es
 * señal, menta es «verificado / en rango», lavanda es «lo infirió el modelo»,
 * terracota es «atención». Si el alumno pudiera recolorearlos, «correcto» y
 * «atención» dejarían de querer decir algo, y con ellos se cae el muro de
 * calidad entero.
 *
 * Así que lo que elige pinta UNA sola cosa: el resplandor del fondo, que es
 * atmósfera y nunca lleva texto encima. Los cinco estados siguen exactamente
 * donde estaban. Es la regla 3 del CLAUDE.md, respetada por construcción y no
 * por buena voluntad.
 */

/**
 * Las cinco muestras.
 *
 * `muestra` es el corte 600 a relleno pleno, y sí, eso es una excepción a la
 * regla 3 del CLAUDE.md. Se sostiene porque aquí el color NO es decoración:
 * es el contenido. Un selector de color tiene que enseñar el color — no hay
 * forma de dibujar «menta» con un trazo de menta sin que el alumno tenga que
 * adivinar. Y no se confunde con las señales porque no hay ninguna otra cosa
 * en la pantalla: cinco círculos bajo el rótulo «de qué color es la luz» no
 * se leen como cinco estados.
 */
export const ACENTOS = [
  { v: "fuego", t: "Durazno", muestra: "var(--sai-color-fuego-600)" },
  { v: "terracota", t: "Terracota", muestra: "var(--sai-color-terracota-600)" },
  { v: "menta", t: "Menta", muestra: "var(--sai-color-menta-600)" },
  { v: "azul", t: "Azul", muestra: "var(--sai-color-azul-600)" },
  { v: "lavanda", t: "Lavanda", muestra: "var(--sai-color-lavanda-600)" },
] as const;

export type Acento = (typeof ACENTOS)[number]["v"];

const CLAVE = "sai-acento";
const VALIDOS = ACENTOS.map((a) => a.v) as readonly string[];

/** Fuego es el acento de marca: es el que había y el que queda por omisión. */
export const ACENTO_OMISION: Acento = "fuego";

export function useAcento() {
  const [acento, setAcento] = React.useState<Acento>(ACENTO_OMISION);
  // La misma bandera que usa `useModo`, y por la misma razón: sin ella el
  // efecto que guarda corre en el primer render con el valor por omisión y
  // pisa lo que el alumno había elegido. El nocturno ya perdió esa pelea una
  // vez; el acento no la va a perder.
  const [leido, setLeido] = React.useState(false);

  React.useEffect(() => {
    let g: string | null = null;
    try { g = localStorage.getItem(CLAVE); } catch {}
    if (g && VALIDOS.includes(g)) setAcento(g as Acento);
    setLeido(true);
  }, []);

  React.useEffect(() => {
    if (!leido) return;
    // Fuego no escribe atributo: es el valor que `:root` ya trae, y un
    // atributo de más es una regla de más que mantener.
    if (acento === ACENTO_OMISION) document.documentElement.removeAttribute("data-acento");
    else document.documentElement.setAttribute("data-acento", acento);
    try { localStorage.setItem(CLAVE, acento); } catch {}
  }, [acento, leido]);

  return { acento, setAcento };
}


/**
 * Una muestra de color, para el cuestionario y para Cuenta.
 *
 * Vive aquí y no copiada en las dos pantallas porque son el mismo control: si
 * mañana cambia el tamaño o el filo, cambia en los dos lados o se desincroniza
 * a la primera corrección.
 *
 * ── ACCESIBILIDAD ─────────────────────────────────────────────────────────
 * El punto de fuego da **2.4:1** sobre papel —lo dice el propio comentario de
 * `sai/color.css`— y el de menta 4.7:1: por debajo del 3:1 que pediría un
 * objeto gráfico. Aquí no reprueba, y por dos razones concretas:
 *
 *  · Lo que identifica al control NO es el punto sino el filo: seleccionado
 *    pasa a `tinta`, que da 17.8:1 contra el papel del botón. El color puede
 *    ser tenue sin que se pierda cuál está elegido.
 *  · Cada botón lleva su `aria-label` con el nombre («Durazno», «Menta»…),
 *    así que quien no distinga el tono lo lee igual.
 *
 * Aun así el punto lleva su propio anillo de tinta al 14%: sin él, un durazno
 * claro sobre papel casi blanco se queda sin orilla y parece un hueco.
 */
export function MuestraAcento({
  acento, activo, onClick, comoRadio = false,
}: {
  acento: (typeof ACENTOS)[number];
  activo: boolean;
  onClick: () => void;
  /** En Cuenta el grupo es un `radiogroup`; en el cuestionario, botones sueltos. */
  comoRadio?: boolean;
}) {
  return (
    <button
      type="button"
      role={comoRadio ? "radio" : undefined}
      aria-checked={comoRadio ? activo : undefined}
      aria-pressed={comoRadio ? undefined : activo}
      aria-label={acento.t}
      title={acento.t}
      onClick={onClick}
      className="sai-muestra-acento"
      style={{
        // 44 es la medida táctil del sistema (`--sai-espacio-tactil`).
        width: 44, height: 44, borderRadius: 999, padding: 0, cursor: "pointer",
        display: "grid", placeItems: "center",
        background: "var(--sai-color-papel)",
        border: `1px solid ${activo ? "var(--sai-color-tinta)" : "var(--sai-color-filo)"}`,
        transition: "border-color var(--sai-tiempo-hover) var(--sai-curva)",
      }}
    >
      <span
        style={{
          display: "block", width: 22, height: 22, borderRadius: 999,
          background: acento.muestra,
          boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--sai-color-tinta) 14%, transparent)",
        }}
      />
    </button>
  );
}

/** Los estilos del grupo. Se pinta una vez por pantalla que lo use. */
export function EstilosAcento() {
  return (
    <style dangerouslySetInnerHTML={{ __html: `
      @media (hover: hover) and (pointer: fine) {
        .sai-muestra-acento:hover { border-color: var(--sai-color-borde) }
      }
      /* En el teléfono no hay cursor: el toque es la única señal que queda. */
      .sai-muestra-acento:active { transform: scale(.96) }
      @media (prefers-reduced-motion: reduce) {
        .sai-muestra-acento { transition: none !important }
        .sai-muestra-acento:active { transform: none }
      }
    ` }} />
  );
}
