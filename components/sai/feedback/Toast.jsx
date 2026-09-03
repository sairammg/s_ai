import React from 'react';

// Abajo al centro, 4s, uno a la vez. Confirma algo que ya pasó y que no bloquea.
// Nunca dos encimados: el segundo reemplaza al primero.
const PUNTOS = { ok: 'var(--sai-color-menta-600)', aviso: 'var(--sai-color-terracota-600)', neutro: 'var(--sai-tinta-3-claro)' };

export function Toast({ tone = 'ok', action, onAction, children, style, ...rest }) {
  return (
    <div role="status" style={{
      borderRadius: 'var(--sai-r-lg)', background: 'var(--sai-lienzo)',
      boxShadow: '0 0 0 1px var(--sai-filete),0 24px 60px -20px rgba(14,17,19,.14)',
      padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, maxWidth: 420,
      fontFamily: 'var(--sai-fuente)', ...style
    }} {...rest}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: PUNTOS[tone], flex: 'none' }} />
      <div style={{ fontSize: 14, color: 'var(--sai-tinta-2)' }}>{children}</div>
      {action ? <button onClick={onAction} style={{ marginLeft: 'auto', border: 0, background: 'transparent', padding: 0, font: 'inherit', fontSize: 13.5, color: 'var(--sai-color-azul-600)', cursor: 'pointer' }}>{action}</button> : null}
    </div>
  );
}
