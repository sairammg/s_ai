import React from 'react';

// Sin botón de buscar. El conteo vive dentro del campo y se actualiza a 180ms;
// si queda en cero, el vacío se dice debajo, no dentro.
export function SearchField({ value = '', placeholder = 'Buscar', count, onChange, height = 52, style, ...rest }) {
  return (
    <div style={{
      height, borderRadius: 'var(--sai-radio-campo)', background: 'var(--sai-color-relleno)',
      display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', ...style
    }}>
      <span aria-hidden="true" style={{ width: 15, height: 15, borderRadius: 999, boxShadow: 'inset 0 0 0 1.5px var(--sai-color-apagado-claro)', position: 'relative', flex: 'none' }}>
        <span style={{ position: 'absolute', right: -5, bottom: -4, width: 7, height: 1.5, background: 'var(--sai-color-apagado-claro)', borderRadius: 2, transform: 'rotate(45deg)' }} />
      </span>
      <input value={value} placeholder={placeholder} onChange={onChange} readOnly={!onChange}
        style={{ border: 0, background: 'transparent', outline: 'none', width: '100%', minWidth: 0, padding: 0,
          fontFamily: 'var(--sai-tipo-familia)', fontSize: 15, color: 'var(--sai-color-texto-medio)' }} {...rest} />
      {count != null ? <span style={{ marginLeft: 'auto', paddingLeft: 12, fontSize: 12.5, color: 'var(--sai-color-apagado)', fontVariantNumeric: 'tabular-nums', flex: 'none' }}>{count}</span> : null}
    </div>
  );
}
