import React from 'react';

// Para cantidades chicas y discretas: hasta 20 unidades. Arriba de eso es campo numérico.
// El valor se puede editar a mano; los botones no son el único camino.
export function Stepper({ value = 1, unit, min = 1, max = 20, onChange, style, ...rest }) {
  const paso = (d) => onChange && onChange(Math.min(max, Math.max(min, value + d)));
  return (
    <div style={{ height: 60, borderRadius: 'var(--sai-radio-campo)', background: 'var(--sai-color-relleno)', display: 'flex', alignItems: 'center', padding: '0 8px', maxWidth: 260, ...style }} {...rest}>
      <button aria-label="Restar" onClick={() => paso(-1)} style={{ border: 0, width: 44, height: 44, borderRadius: 999, background: 'var(--sai-color-papel)', boxShadow: '0 0 0 1px var(--sai-color-borde)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <span style={{ width: 12, height: 2, background: 'var(--sai-color-tinta)', borderRadius: 2 }} />
      </button>
      <div style={{ flex: 1, textAlign: 'center', fontFamily: 'var(--sai-tipo-familia)', fontSize: 18, fontVariantNumeric: 'tabular-nums' }}>
        {value}{unit ? <span style={{ fontSize: 13.5, color: 'var(--sai-color-apagado)', marginLeft: 4 }}>{unit}</span> : null}
      </div>
      <button aria-label="Sumar" onClick={() => paso(1)} style={{ border: 0, width: 44, height: 44, borderRadius: 999, background: 'var(--sai-color-tinta)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', cursor: 'pointer' }}>
        <span style={{ width: 12, height: 2, background: 'var(--sai-color-papel)', borderRadius: 2 }} />
        <span style={{ position: 'absolute', width: 2, height: 12, background: 'var(--sai-color-papel)', borderRadius: 2 }} />
      </button>
    </div>
  );
}
