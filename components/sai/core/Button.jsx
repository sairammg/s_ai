import React from 'react';

/**
 * Píldora. Una acción principal por pantalla.
 * El botón nombra la acción: «Comprobar respuesta», nunca «Continuar».
 *
 * ── QUÉ CAMBIÓ EN LA FASE 2 ───────────────────────────────────────────────
 * Los estilos bajaron a `app/estilos/componentes/boton.css`. Antes vivían aquí
 * en `style={{}}`, con el hover y el press en estado de React. Eso significaba
 * que en un teléfono —donde no existe `mouseenter`— el hover no se disparaba
 * nunca y, tras un toque, el estado se quedaba encendido. Ahora lo resuelve
 * `@media (hover: hover)`, sin una línea de JavaScript y sin dos `useState`
 * por botón.
 *
 * La API no se movió: mismas props, mismos nombres, mismo `.d.ts`. Las 50
 * llamadas repartidas por la app siguen funcionando sin tocarlas.
 *
 * `primaria` pasa a ser la LIMA. Antes era tinta y la lima se conseguía con
 * `className="sai-accion"`, que existía solo para poder alcanzar con
 * `!important` unos colores escritos en línea. Al bajar los estilos, esa clase
 * y sus dos `!important` sobran.
 *
 * ── QUÉ AÑADIÓ LA MIGRACIÓN DE /entrar ────────────────────────────────────
 * Dos props, las dos apagadas por omisión, que vienen del botón que montaba el
 * login y que al borrarlo se habrían perdido:
 *
 *   · `ancho="completo"` — un botón que llena su columna. El login apila seis,
 *     y hasta ahora la única forma de conseguirlo era una utilidad de Tailwind.
 *   · `revelar` — el relevo de etiqueta: la de reposo se desliza y sale, y una
 *     copia con flecha entra desde la derecha.
 */
export function Button({
  variant = 'primaria',
  size = 'grande',
  ancho = 'auto',
  revelar = false,
  disabled = false,
  className = '',
  children,
  ...rest
}) {
  /* El relevo necesita la etiqueta DOS VECES en el documento, así que se
     resuelve aquí y no en CSS: `::after` con `content` solo sabe leer un
     atributo, nunca el contenido real, y se rompería con cualquier etiqueta
     que no sea texto plano. Por eso mismo la condición es explícita — un botón
     con un icono dentro se queda sin efecto en vez de partirse. */
  const conRelevo = revelar && !disabled && typeof children === 'string';
  return (
    <button
      type="button"
      disabled={disabled}
      data-variante={variant}
      data-tamano={size}
      data-ancho={ancho}
      data-relevo={conRelevo ? 'si' : undefined}
      className={`sai-boton ${className}`.trim()}
      {...rest}
    >
      {conRelevo ? (
        <>
          <span className="sai-boton-quieta">{children}</span>
          <span className="sai-boton-entra" aria-hidden="true">
            {children}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2"
                 strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
