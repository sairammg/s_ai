import React from 'react';

// Pista de 3px. El relleno es un degradado de dos paradas: el único lugar donde
// un degradado carga dato. Las pistas vacías quedan planas.
export function ProgressBar({ value = 0, label, valueLabel, height = 3, style, ...rest }) {
  return (
    <div style={{ fontFamily: 'var(--sai-tipo-familia)', ...style }} {...rest}>
      {(label || valueLabel) ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 9 }}>
          <span style={{ minWidth: 0, marginRight: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
          <span style={{ color: value > 0 ? 'var(--sai-color-apagado)' : 'var(--sai-color-apagado-claro)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', flex: 'none' }}>{valueLabel}</span>
        </div>
      ) : null}
      <div role="progressbar" aria-valuenow={value} style={{ height, borderRadius: 999, background: 'var(--sai-color-filo)', overflow: 'hidden' }}>
        {value > 0 ? <div style={{ width: value + '%', height: '100%', borderRadius: 999, background: 'linear-gradient(90deg,var(--sai-color-azul-300),var(--sai-color-azul-600))' }} /> : null}
      </div>
    </div>
  );
}
