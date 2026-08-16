import React from 'react';

// Identidad · magnitud · magnitud derivada · estado. Siempre en ese orden.
// Sin reglas verticales, sin zebra. La fila se separa con un filo y 18px verticales.
export function Table({ columns = [], rows = [], sortKey, dense = false, selectable = false, selected = [], onSelect, style, ...rest }) {
  const grid = (selectable ? '28px ' : '') + columns.map((c) => c.width ?? '1fr').join(' ');
  const pad = dense ? 14 : 18;
  return (
    <div style={{ fontFamily: 'var(--sai-tipo-familia)', ...style }} {...rest}>
      <div style={{
        display: 'grid', gridTemplateColumns: grid, gap: '0 24px', paddingBottom: 14,
        borderBottom: '1px solid var(--sai-color-borde)',
        fontSize: 'var(--sai-tipo-eyebrow)', letterSpacing: 'var(--sai-tipo-interletra-eyebrow)',
        textTransform: 'uppercase', color: 'var(--sai-color-apagado-claro)'
      }}>
        {selectable ? <div /> : null}
        {columns.map((c) => (
          <div key={c.key} style={{ textAlign: c.align ?? 'left', color: sortKey === c.key ? 'var(--sai-color-tinta)' : undefined,
            display: 'flex', justifyContent: c.align === 'right' ? 'flex-end' : 'flex-start', alignItems: 'center', gap: 6 }}>
            {c.label}{sortKey === c.key ? <span style={{ fontSize: 12 }}>↓</span> : null}
          </div>
        ))}
      </div>
      {rows.map((r, i) => {
        const on = selected.includes(r.id ?? i);
        return (
          <div key={r.id ?? i} onClick={() => selectable && onSelect && onSelect(r.id ?? i)} style={{
            display: 'grid', gridTemplateColumns: grid, gap: '0 24px', padding: `${pad}px 0`,
            borderBottom: i === rows.length - 1 ? 'none' : '1px solid var(--sai-color-filo-fila)',
            fontSize: 14.5, alignItems: 'center', background: on ? '#F2F5FB' : 'transparent',
            cursor: selectable ? 'pointer' : 'default'
          }}>
            {selectable ? <div><span style={{ width: 18, height: 18, borderRadius: 'var(--sai-radio-xs)', display: 'block',
              background: on ? 'var(--sai-color-tinta)' : 'var(--sai-color-papel)',
              boxShadow: on ? 'none' : 'inset 0 0 0 1px var(--sai-color-borde)' }} /></div> : null}
            {columns.map((c) => (
              <div key={c.key} style={{ textAlign: c.align ?? 'left', fontVariantNumeric: c.align === 'right' ? 'tabular-nums lining-nums' : undefined }}>{r[c.key]}</div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
