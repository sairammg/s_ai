import React from 'react';

// Dos formas, un solo uso por pantalla: píldora para cambiar de zona,
// subrayado de 2px para filtrar dentro de una. Máximo cinco.
export function Tabs({ items = [], value, onChange, variant = 'pildora', style, ...rest }) {
  if (variant === 'subrayado') {
    return (
      <div style={{ display: 'flex', gap: 28, borderBottom: '1px solid var(--sai-color-borde)', fontFamily: 'var(--sai-tipo-familia)', ...style }} {...rest}>
        {items.map((it) => (
          <div key={it} onClick={() => onChange && onChange(it)} style={{
            paddingBottom: 12, fontSize: 14, cursor: 'pointer',
            color: it === value ? 'var(--sai-color-tinta)' : 'var(--sai-color-apagado)',
            boxShadow: it === value ? 'inset 0 -2px 0 var(--sai-color-tinta)' : 'none'
          }}>{it}</div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: 'inline-flex', padding: 4, borderRadius: 'var(--sai-radio-pildora)', background: 'var(--sai-color-relleno)', gap: 4, fontFamily: 'var(--sai-tipo-familia)', ...style }} {...rest}>
      {items.map((it) => (
        <div key={it} onClick={() => onChange && onChange(it)} style={{
          padding: '0 18px', height: 38, display: 'flex', alignItems: 'center', borderRadius: 'var(--sai-radio-pildora)',
          fontSize: 14, cursor: 'pointer',
          background: it === value ? 'var(--sai-color-papel)' : 'transparent',
          boxShadow: it === value ? '0 1px 3px rgba(14,17,19,.06)' : 'none',
          color: it === value ? 'var(--sai-color-tinta)' : 'var(--sai-color-apagado)',
          transition: 'background var(--sai-tiempo-hover) var(--sai-curva)'
        }}>{it}</div>
      ))}
    </div>
  );
}
