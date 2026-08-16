import React from 'react';

// 260px, escritorio desde 1120. Un solo nivel: la lateral no anida.
// Sin línea divisoria — la separa el aire y su relleno, igual que una card.
export function Sidebar({ label, items = [], value, footer, onChange, style, ...rest }) {
  return (
    <nav style={{
      width: 'var(--sai-espacio-lateral)', borderRadius: 'var(--sai-radio-card)',
      background: 'var(--sai-color-superficie-alta)', boxShadow: 'var(--sai-sombra-0)',
      padding: '22px 18px', boxSizing: 'border-box', fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      {label ? <div style={{ fontSize: 'var(--sai-tipo-eyebrow)', letterSpacing: 'var(--sai-tipo-interletra-eyebrow)', textTransform: 'uppercase', color: 'var(--sai-color-apagado-claro)', padding: '0 10px 14px' }}>{label}</div> : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((it) => (
          <div key={it.id ?? it.label} onClick={() => !it.disabled && onChange && onChange(it.id ?? it.label)} style={{
            padding: '11px 14px', borderRadius: 'var(--sai-radio-xs)', fontSize: 14, display: 'flex', alignItems: 'center',
            background: (it.id ?? it.label) === value ? '#F2F5FB' : 'transparent',
            color: 'var(--sai-color-texto-medio)', opacity: it.disabled ? 0.38 : 1,
            cursor: it.disabled ? 'default' : 'pointer'
          }}>
            {it.label}
            {it.meta ? <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--sai-color-apagado-claro)', fontVariantNumeric: 'tabular-nums' }}>{it.meta}</span> : null}
          </div>
        ))}
      </div>
      {footer ? <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--sai-color-borde)', paddingLeft: 14, fontSize: 12.5, color: 'var(--sai-color-apagado)', fontVariantNumeric: 'tabular-nums' }}>{footer}</div> : null}
    </nav>
  );
}
