import React from 'react';

/**
 * Una cifra del sistema.
 *
 * Cifras tabulares siempre: sin ellas un número que pasa de 9 a 10 mueve todo
 * lo que tiene al lado. Coma para los miles, punto para los decimales —
 * convención mexicana, sin excepción por locale.
 *
 * Fase 2: estilos a `componentes/estados.css`. El defecto que se arregla es la
 * UNIDAD: se calculaba como `Math.max(11.5, size * 0.44)`, o sea que su suelo
 * era 11.5 px — por debajo del mínimo del sistema y encima decimal. Ahora es
 * `max(12px, 0.44em)`: escala con la cifra pero nunca baja del suelo.
 */
function formatea(v, decimals) {
  if (typeof v !== 'number') return v;
  return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function NumericValue({
  value, unit, size = 34,
  inferred = false, outOfRange = false, absent = false, pending = false,
  decimals = 2, className = '', style, ...rest
}) {
  /* El tamaño es un valor dinámico del sitio que la usa: variable CSS. */
  const medida = { '--sai-cifra-tamano': `${size}px`, ...style };

  if (absent || pending) {
    return (
      <span data-estado="ausente" className={`sai-cifra ${className}`.trim()} style={medida} {...rest}>
        {pending ? '···' : '—'}
      </span>
    );
  }

  return (
    <span
      data-estado={inferred ? 'inferido' : outOfRange ? 'fuera' : undefined}
      data-chica={size < 26 ? 'si' : undefined}
      className={`sai-cifra ${className}`.trim()}
      style={medida}
      {...rest}
    >
      {inferred ? '≈ ' : ''}{formatea(value, decimals)}
      {unit ? <span className="sai-cifra-unidad">{unit}</span> : null}
    </span>
  );
}
