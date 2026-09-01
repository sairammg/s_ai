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
 */
export function Button({
  variant = 'primaria',
  size = 'grande',
  disabled = false,
  className = '',
  children,
  ...rest
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      data-variante={variant}
      data-tamano={size}
      className={`sai-boton ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
