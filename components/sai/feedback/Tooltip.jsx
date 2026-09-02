import React from 'react';

// Tinta al 92%, radio 8, 400ms de espera. Máximo seis palabras.
// Nunca contiene información que no esté en otra parte.
export function Tooltip({ side = 'right', children, style, ...rest }) {
  const flecha = { left: { left: -4, top: '50%', transform: 'translateY(-50%) rotate(45deg)' }, right: { right: -4, top: '50%', transform: 'translateY(-50%) rotate(45deg)' },
    top: { top: -4, left: '50%', transform: 'translateX(-50%) rotate(45deg)' }, bottom: { bottom: -4, left: '50%', transform: 'translateX(-50%) rotate(45deg)' } }[side];
  return (
    <span role="tooltip" style={{
      position: 'relative', display: 'inline-block', padding: '8px 12px', borderRadius: 'var(--sai-radio-campo)',
      background: 'rgba(14,17,19,.92)', color: 'var(--sai-color-papel)',
      fontFamily: 'var(--sai-tipo-familia)', fontSize: 12.5, letterSpacing: '-.008em', ...style
    }} {...rest}>
      {children}
      <span style={{ position: 'absolute', width: 8, height: 8, background: 'rgba(14,17,19,.92)', ...flecha }} />
    </span>
  );
}
