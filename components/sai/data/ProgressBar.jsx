import React from 'react';

/**
 * La barra de dominio.
 *
 * Fase 2: los estilos bajaron a `app/estilos/componentes/barra-progreso.css`.
 * Tres cosas cambiaron con ellos:
 *
 *  · El color pasa de `azul` a `verificado`. Una barra de dominio no es una
 *    señal ni un enlace: es la medida comprobada contra el banco, que es lo
 *    que promete el pie de la app. Bajo el re-skin de ZUNO este azul se
 *    pintaba verde; al deshacerlo volvió a ser azul solo, sin que nadie lo
 *    decidiera.
 *  · Se va el degradado. Iba de `azul-300` a `azul-600`, dos cortes de la
 *    misma familia: no cargaba ningún dato. Lo que carga el dato es el ancho.
 *  · El rótulo era 13.5 px, decimal y fuera de escala. Ahora es `cuerpo-s`.
 */
export function ProgressBar({ value = 0, label, valueLabel, height, className = '', style, ...rest }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`sai-barra-progreso ${className}`.trim()} style={style} {...rest}>
      {(label || valueLabel) && (
        <div className="sai-barra-progreso-cabecera">
          <span className="sai-barra-progreso-nombre">{label}</span>
          <span className="sai-barra-progreso-valor">{valueLabel}</span>
        </div>
      )}
      <div
        className="sai-barra-progreso-pista"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || undefined}
        /* Alto y avance son valores dinámicos: entran como variables CSS,
           nunca como declaraciones literales. */
        style={height ? { '--sai-alto-barra': `${height}px` } : undefined}
      >
        {pct > 0 && (
          <div className="sai-barra-progreso-relleno" style={{ '--sai-avance': pct }} />
        )}
      </div>
    </div>
  );
}
