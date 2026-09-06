import React from 'react';

/**
 * Para cantidades chicas y discretas: hasta 20 unidades. Arriba de eso, campo
 * numérico.
 *
 * Fase 2: estilos a `componentes/campo.css`. Los dos botones se dibujaban a
 * mano con `<span>` de 12×2 px; ahora son SVG, que heredan `currentColor`. La
 * unidad iba a 13.5 px.
 *
 * Los botones ya medían 44: eso no había que arreglarlo.
 */
export function Stepper({ value = 1, unit, min = 1, max = 20, onChange, className = '', style, ...rest }) {
  const paso = (d) => onChange && onChange(Math.min(max, Math.max(min, value + d)));
  return (
    <div className={`sai-contador ${className}`.trim()} style={style} {...rest}>
      <button
        type="button"
        className="sai-boton-icono"
        data-variante="secundaria"
        aria-label="Restar"
        onClick={() => paso(-1)}
        disabled={value <= min}
        style={{ '--sai-tamano': '44px' }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      <span className="sai-contador-valor">
        {value}{unit ? <span className="sai-contador-unidad">{unit}</span> : null}
      </span>

      <button
        type="button"
        className="sai-boton-icono"
        data-variante="primaria"
        aria-label="Sumar"
        onClick={() => paso(1)}
        disabled={value >= max}
        style={{ '--sai-tamano': '44px' }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2 7h10M7 2v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
