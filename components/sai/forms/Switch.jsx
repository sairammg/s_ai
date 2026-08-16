import React from 'react';

// 52 × 32. Aplica de inmediato: el interruptor no tiene botón de guardar.
export function Switch({ checked = false, disabled = false, label, note, onChange, style, ...rest }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.38 : 1, minHeight: 44, ...style }} {...rest}>
      <span onClick={() => !disabled && onChange && onChange(!checked)} style={{
        width: 52, height: 32, borderRadius: 999, padding: 3, flex: 'none', boxSizing: 'border-box',
        background: checked ? 'var(--sai-color-tinta)' : 'var(--sai-color-borde)',
        display: 'flex', justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background var(--sai-tiempo-hover) var(--sai-curva)'
      }}>
        <span style={{ width: 26, height: 26, borderRadius: 999, background: 'var(--sai-color-papel)' }} />
      </span>
      <span style={{ fontFamily: 'var(--sai-tipo-familia)', fontSize: 14, color: 'var(--sai-color-tinta)' }}>
        {label}{note ? <span style={{ color: 'var(--sai-color-apagado)' }}> · {note}</span> : null}
      </span>
    </label>
  );
}
