import React from 'react';

// Solo con tres niveles o más. El último tramo es tinta y no es un enlace.
export function Breadcrumb({ items = [], style, ...rest }) {
  return (
    <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontFamily: 'var(--sai-tipo-familia)', fontSize: 13.5, ...style }} {...rest}>
      {items.map((it, i) => (
        <React.Fragment key={it}>
          {i > 0 ? <span style={{ color: '#C6CCCF' }}>/</span> : null}
          <span style={{ color: i === items.length - 1 ? 'var(--sai-color-tinta)' : 'var(--sai-color-senal-600)', cursor: i === items.length - 1 ? 'default' : 'pointer' }}>{it}</span>
        </React.Fragment>
      ))}
    </nav>
  );
}
