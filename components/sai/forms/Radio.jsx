import React from 'react';

// 22px, círculo, una sola. Dos o tres opciones cortas van en radio; cuatro o más, en desplegable.
export function Radio({ checked = false, focused = false, disabled = false, label, note, onChange, style, ...rest }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.38 : 1, minHeight: 44, ...style }}
      onClick={() => !disabled && onChange && onChange(true)} {...rest}>
      <span style={{
        width: 22, height: 22, borderRadius: 999, flex: 'none', boxSizing: 'border-box',
        background: checked ? 'var(--sai-color-tinta)' : 'var(--sai-color-relleno)',
        boxShadow: checked ? 'none' : focused ? 'inset 0 0 0 1px #B7C9EE,0 0 0 4px rgba(46,95,208,.09)' : 'inset 0 0 0 1px var(--sai-color-borde)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {checked ? <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--sai-color-papel)' }} /> : null}
      </span>
      <span style={{ fontFamily: 'var(--sai-tipo-familia)', fontSize: 14.5, color: 'var(--sai-color-tinta)' }}>
        {label}{note ? <span style={{ color: 'var(--sai-color-apagado)' }}> · {note}</span> : null}
      </span>
    </label>
  );
}
