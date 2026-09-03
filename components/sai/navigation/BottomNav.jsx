import React from 'react';

// 56px, solo móvil, cuatro destinos fijos — nunca tres ni cinco.
// El activo se marca con tinta y una raya de 2px, no con un icono relleno.
// Es el único elemento fijo del producto en móvil.
export function BottomNav({ items = [], value, onChange, style, ...rest }) {
  return (
    <nav style={{
      height: 'var(--sai-espacio-barra-inferior)', borderRadius: 'var(--sai-r-lg)',
      background: 'var(--sai-lienzo)', boxShadow: 'var(--sai-filete-dentro)',
      display: 'flex', alignItems: 'center', fontFamily: 'var(--sai-fuente)', ...style
    }} {...rest}>
      {items.map((it) => (
        <div key={it} onClick={() => onChange && onChange(it)} style={{
          flex: 1, textAlign: 'center', fontSize: 11.5, cursor: 'pointer',
          color: it === value ? 'var(--sai-tinta)' : 'var(--sai-tinta-3-claro)'
        }}>
          {it}
          {it === value ? <div style={{ width: 16, height: 2, background: 'var(--sai-tinta)', borderRadius: 2, margin: '6px auto 0' }} /> : null}
        </div>
      ))}
    </nav>
  );
}
