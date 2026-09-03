import React from 'react';

// La marca de fuente es un superíndice en azul clínico, nunca un icono.
// La nota va al pie del bloque, no en un popover: la fuente se lee sin interactuar.
// Si no hay fuente citable, no hay superíndice — y entonces el dato es inferido.
export function SourceCite({ n = 1, source, children, style, ...rest }) {
  return (
    <div style={{ fontFamily: 'var(--sai-fuente)', ...style }} {...rest}>
      <div style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--sai-tinta-2)' }}>
        {children}<sup style={{ fontSize: 11, color: 'var(--sai-color-azul-600)', marginLeft: 2 }}>{n}</sup>
      </div>
      <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--sai-filete)', display: 'flex', gap: 12, alignItems: 'baseline', fontSize: 12.5 }}>
        <span style={{ color: 'var(--sai-color-azul-600)', fontVariantNumeric: 'tabular-nums' }}>{n}</span>
        <span style={{ color: 'var(--sai-tinta-3)', lineHeight: 1.55 }}>{source}</span>
      </div>
    </div>
  );
}
