import React from 'react';

// 22px, radio 8, varias a la vez. El estado parcial es una raya, no una palomita gris.
// La etiqueta completa es zona de clic; el objetivo táctil mide 44 aunque la caja mida 22.
export function Checkbox({ checked = false, indeterminate = false, disabled = false, size = 22, label, count, onChange, style, ...rest }) {
  const on = checked || indeterminate;
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.38 : 1, minHeight: size >= 22 ? 44 : 32, ...style }}
      onClick={() => !disabled && onChange && onChange(!checked)} {...rest}>
      <span style={{
        width: size, height: size, borderRadius: 'var(--sai-radio-xs)', flex: 'none', boxSizing: 'border-box',
        background: on ? 'var(--sai-color-tinta)' : 'var(--sai-color-relleno)',
        boxShadow: on ? 'none' : 'inset 0 0 0 1px var(--sai-color-borde)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {indeterminate ? <span style={{ width: size * 0.45, height: 2, background: 'var(--sai-color-papel)', borderRadius: 2 }} />
          : checked ? <span style={{ width: size * 0.41, height: size * 0.23, borderLeft: '2px solid var(--sai-color-papel)', borderBottom: '2px solid var(--sai-color-papel)', transform: 'rotate(-45deg) translate(1px,-1px)' }} /> : null}
      </span>
      <span style={{ fontFamily: 'var(--sai-tipo-familia)', fontSize: 14, color: 'var(--sai-color-tinta)', display: 'flex', width: '100%', alignItems: 'center' }}>
        {label}
        {count != null ? <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--sai-color-apagado-claro)', fontVariantNumeric: 'tabular-nums' }}>{count}</span> : null}
      </span>
    </label>
  );
}
