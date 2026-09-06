import React from 'react';

/**
 * Distintivos: esto SÍ reporta estado.
 *
 * Teñidos al 050 de su familia con el texto en el 900. Nada de acento sólido:
 * un relleno saturado grita más que el contenido que está calificando.
 *
 * EL COLOR NUNCA ES EL ÚNICO PORTADOR — el punto va siempre con su palabra.
 *
 * Fase 2: los estilos bajaron a `app/estilos/componentes/distintivo.css`. El
 * tamaño era 12.5 px, decimal y por debajo del suelo de legibilidad; ahora es
 * 12 justo. Los tonos siguen apuntando a las mismas familias, que ahora se
 * llaman por su oficio (`verificado`, `inferido`, `atencion`) en vez de por su
 * color.
 */
export function Badge({ tone = 'activo', dot = true, plain = false, className = '', children, ...rest }) {
  return (
    <span
      data-tono={tone}
      data-plano={plain ? 'si' : undefined}
      className={`sai-distintivo ${className}`.trim()}
      {...rest}
    >
      {dot || plain ? <span className="sai-distintivo-punto" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
