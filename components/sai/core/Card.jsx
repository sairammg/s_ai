import React from 'react';
import { Atmosphere } from './Atmosphere.jsx';

/**
 * La tarjeta. UN SOLO NIVEL DE CONTENEDOR por tarjeta.
 *
 * Fase 2: los estilos bajaron a `app/estilos/componentes/tarjeta.css`.
 *
 *  · Los cinco niveles de sombra bajan a tres. El 1 y el 2 se distinguían en
 *    tres centésimas de alfa, o sea que no se distinguían.
 *  · `tone="tinta"` pinta la BANDA del sistema y no un negro suelto. El negro
 *    casi puro de la cuenta regresiva no pertenecía a ninguna familia —era un
 *    accidente heredado— y en nocturno dejaba un agujero.
 *  · `padding` sigue aceptándose por compatibilidad, pero si no se pasa manda
 *    la hoja, que además lo ajusta en el teléfono. Un padding en línea no se
 *    puede tocar con una consulta de medio: por eso el móvil quedaba apretado.
 */
export function Card({ level = 0, atmosphere, tone = 'papel', padding, className = '', style, children, ...rest }) {
  return (
    <div
      data-nivel={level || undefined}
      data-tono={tone !== 'papel' ? tone : undefined}
      className={`sai-tarjeta ${className}`.trim()}
      style={padding != null ? { padding, ...style } : style}
      {...rest}
    >
      {atmosphere ? <Atmosphere name={atmosphere} scale="card" /> : null}
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}
