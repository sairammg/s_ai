import React from 'react';

/**
 * Bloques estáticos: sin brillo, sin pulso, sin animación.
 *
 * El esqueleto tiene la forma y el ancho de lo que va a llegar, para que nada
 * salte al aparecer. Y no se mueve a propósito: un esqueleto animado llama más
 * la atención que el contenido que está tapando.
 *
 * Fase 2: estilos a `componentes/estados.css`. El tono oscuro usaba `#F1F3F4`
 * escrito a mano —invisible para el nocturno—, y ya no hacía falta: la pista
 * es `relleno`, que se invierte sola.
 */
export function Skeleton({ lines = [70, 90, 44], height, radius, gap, tone, className = '', style, ...rest }) {
  return (
    <div aria-hidden="true" className={`sai-esqueleto ${className}`.trim()} style={style} {...rest}>
      {lines.map((ancho, i) => (
        <div
          key={i}
          className="sai-esqueleto-linea"
          /* Ancho y alto son el dato —el esqueleto imita lo que va a llegar—,
             así que entran como variables CSS. */
          style={{ '--sai-esqueleto-ancho': ancho, ...(height ? { '--sai-esqueleto-alto': `${height}px` } : null) }}
        />
      ))}
    </div>
  );
}
