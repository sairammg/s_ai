import React from 'react';

// 56px, solo móvil, cuatro destinos fijos — nunca tres ni cinco.
// El activo se marca con tinta y una raya de 2px, no con un icono relleno.
// Es el único elemento fijo del producto en móvil.
export function BottomNav({ items = [], value, onChange, style, ...rest }) {
  return (
    <nav style={{
      height: 'var(--sai-espacio-barra-inferior)', borderRadius: 'var(--sai-radio-tile)',
      background: 'var(--sai-color-papel)', boxShadow: 'var(--sai-sombra-0)',
      display: 'flex', alignItems: 'center', fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      {items.map((it) => (
        <div key={it} onClick={() => onChange && onChange(it)} style={{
          flex: 1, textAlign: 'center', fontSize: 11.5, cursor: 'pointer',
          color: it === value ? 'var(--sai-color-tinta)' : 'var(--sai-color-apagado-claro)'
        }}>
          {it}
          {it === value ? <div style={{ width: 16, height: 2, background: 'var(--sai-color-tinta)', borderRadius: 2, margin: '6px auto 0' }} /> : null}
        </div>
      ))}
    </nav>
  );
}
