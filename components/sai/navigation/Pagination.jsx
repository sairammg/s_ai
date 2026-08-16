import React from 'react';

// Conteo primero, controles después. Tres números visibles como máximo.
// Es para secuencias con orden, como los problemas de un bloque; en listas largas, carga progresiva.
export function Pagination({ page = 1, total = 1, onChange, style, ...rest }) {
  const nums = [page - 1, page, page + 1].filter((n) => n >= 1 && n <= total);
  const circ = (activo) => ({
    width: 40, height: 40, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 14, fontVariantNumeric: 'tabular-nums', cursor: 'pointer',
    background: activo ? 'var(--sai-color-tinta)' : 'var(--sai-color-relleno)',
    color: activo ? 'var(--sai-color-papel)' : 'var(--sai-color-texto-medio)'
  });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--sai-tipo-familia)', ...style }} {...rest}>
      <div style={{ fontSize: 13, color: 'var(--sai-color-apagado)', fontVariantNumeric: 'tabular-nums', marginRight: 8 }}>{page} de {total}</div>
      <div onClick={() => page > 1 && onChange && onChange(page - 1)} style={circ(false)}>
        <span style={{ width: 8, height: 8, borderLeft: '1.6px solid var(--sai-color-apagado-claro)', borderBottom: '1.6px solid var(--sai-color-apagado-claro)', transform: 'rotate(45deg)', marginLeft: 3 }} />
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {nums.map((n) => <div key={n} onClick={() => onChange && onChange(n)} style={circ(n === page)}>{n}</div>)}
      </div>
      <div onClick={() => page < total && onChange && onChange(page + 1)} style={{ ...circ(true) }}>
        <span style={{ width: 8, height: 8, borderRight: '1.6px solid var(--sai-color-papel)', borderTop: '1.6px solid var(--sai-color-papel)', transform: 'rotate(45deg)', marginRight: 3 }} />
      </div>
    </div>
  );
}
