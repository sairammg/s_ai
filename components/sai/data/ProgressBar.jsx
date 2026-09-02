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
 *
 * `nombre` da el nombre accesible cuando la etiqueta visible vive fuera del
 * componente — es el caso de Progreso, donde el tema se escribe en su propia
 * línea encima de la barra.
 */
export function ProgressBar({ value = 0, label, nombre, valueLabel, height, className = '', style, ...rest }) {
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
        /*
         * EL NOMBRE ACCESIBLE ES OBLIGATORIO, Y AQUÍ NO SIEMPRE HAY `label`.
         *
         * axe lo cazó: 13 barras en Progreso sin nombre — «ARIA progressbar
         * nodes must have an accessible name», gravedad seria. La pantalla
         * pinta el nombre del tema en su propia línea, encima de la barra,
         * así que no le pasaba `label` para no repetirlo en pantalla. El
         * resultado es que un lector de pantalla anunciaba trece barras de
         * progreso sin decir de qué.
         *
         * `nombre` existe para eso: da el nombre accesible sin dibujar nada.
         * Es la diferencia entre no repetir una etiqueta y no ponerla.
         */
        aria-label={label || nombre || undefined}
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
