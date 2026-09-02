import React from 'react';

/**
 * Una hoja por pantalla. El título nombra lo que va a pasar y los botones
 * también: «Borrar mi avance», nunca «Aceptar». El foco entra en la acción
 * segura.
 *
 * Fase 2: estilos a `componentes/hoja-tabla.css`. El velo iba en
 * `rgba(14,17,19,.22)` y la sombra en un `rgba` propio, los dos escritos a
 * mano: en nocturno el velo se quedaba clarísimo sobre un fondo ya oscuro y no
 * velaba nada. Ahora salen de `--sai-color-velo` y `sombra-3`.
 *
 * Y en el teléfono los botones del pie se apilan a lo ancho. Dos acciones lado
 * a lado en 350 px acaban midiendo 160 cada una, y la de la izquierda —que
 * suele ser la de salir— se toca sin querer.
 */
export function Modal({ title, children, footer, width, backdrop = true, className = '', style, ...rest }) {
  const caja = (
    <div
      role="dialog"
      aria-modal="true"
      className={`sai-hoja ${backdrop ? '' : className}`.trim()}
      style={{
        ...(width ? { '--sai-hoja-ancho': `${width}px` } : null),
        ...(backdrop ? null : style),
      }}
      {...(backdrop ? null : rest)}
    >
      {title ? <div className="sai-hoja-titulo">{title}</div> : null}
      <div className="sai-hoja-cuerpo">{children}</div>
      {footer ? <div className="sai-hoja-pie">{footer}</div> : null}
    </div>
  );

  if (!backdrop) return caja;

  return (
    <div className={`sai-hoja-velo ${className}`.trim()} style={style} {...rest}>
      {caja}
    </div>
  );
}
