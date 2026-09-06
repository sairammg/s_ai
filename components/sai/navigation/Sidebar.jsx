import React from 'react';

// 260px, escritorio desde 1120. Un solo nivel: la lateral no anida.
// Sin línea divisoria — la separa el aire y su relleno, igual que una card.
export function Sidebar({ label, items = [], value, footer, onChange, style, ...rest }) {
  return (
    <nav style={{
      width: 'var(--sai-ancho-panel)', borderRadius: 'var(--sai-r-lg)',
      background: 'var(--sai-crema)', boxShadow: 'var(--sai-filete-dentro)',
      padding: '22px 18px', boxSizing: 'border-box', fontFamily: 'var(--sai-fuente)', ...style
    }} {...rest}>
      {label ? <div style={{ fontSize: 'var(--sai-txt-xs)', letterSpacing: 'var(--sai-track-normal)', textTransform: 'uppercase', color: 'var(--sai-tinta-3)', padding: '0 10px 14px' }}>{label}</div> : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((it) => (
          <div key={it.id ?? it.label} onClick={() => !it.disabled && onChange && onChange(it.id ?? it.label)} style={{
            padding: '11px 14px', borderRadius: 'var(--sai-r-md)', fontSize: 14, display: 'flex', alignItems: 'center',
            background: (it.id ?? it.label) === value ? '#F2F5FB' : 'transparent',
            color: 'var(--sai-tinta-2)', opacity: it.disabled ? 0.38 : 1,
            cursor: it.disabled ? 'default' : 'pointer'
          }}>
            {it.label}
            {it.meta ? <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--sai-tinta-3)', fontVariantNumeric: 'tabular-nums' }}>{it.meta}</span> : null}
          </div>
        ))}
      </div>
      {footer ? <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--sai-filete-fuerte)', paddingLeft: 14, fontSize: 12.5, color: 'var(--sai-tinta-3)', fontVariantNumeric: 'tabular-nums' }}>{footer}</div> : null}
    </nav>
  );
}
