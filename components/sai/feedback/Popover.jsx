import React from 'react';

// Nivel 3, radio 22, entra en .96 desde la esquina de su disparador.
// Se cierra con Esc, al hacer clic fuera y al hacer scroll. No oscurece ni bloquea.
export function Popover({ title, action, onAction, children, width = 330, style, ...rest }) {
  return (
    <div style={{
      borderRadius: 'var(--sai-radio-tile)', background: 'var(--sai-color-papel)',
      boxShadow: '0 0 0 1px var(--sai-color-filo),0 24px 60px -20px rgba(14,17,19,.12)',
      padding: '22px 24px', maxWidth: width, fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      {title ? <div style={{ fontSize: 15, fontWeight: 500, letterSpacing: '-.016em' }}>{title}</div> : null}
      <div style={{ marginTop: title ? 8 : 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--sai-color-apagado)' }}>{children}</div>
      {action ? <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--sai-color-filo-fila)' }}>
        <button onClick={onAction} style={{ border: 0, background: 'transparent', padding: 0, font: 'inherit', fontSize: 13, color: 'var(--sai-color-senal-600)', cursor: 'pointer' }}>{action}</button>
      </div> : null}
    </div>
  );
}
