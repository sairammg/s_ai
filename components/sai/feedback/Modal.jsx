import React from 'react';

// Nivel 4, uno por pantalla. Fondo de tinta al 22%, sin desenfoque.
// El título nombra lo que va a pasar y los botones también. El foco entra en la acción segura.
export function Modal({ title, children, footer, width = 460, backdrop = true, style, ...rest }) {
  const caja = (
    <div role="dialog" aria-modal="true" style={{
      borderRadius: 'var(--sai-radio-card)', background: 'var(--sai-color-papel)',
      boxShadow: '0 0 0 1px var(--sai-color-filo),0 40px 96px -30px rgba(14,17,19,.22)',
      padding: '28px 30px', width: '100%', maxWidth: width, boxSizing: 'border-box',
      fontFamily: 'var(--sai-tipo-familia)', ...(backdrop ? null : style)
    }} {...(backdrop ? null : rest)}>
      {title ? <div style={{ fontSize: 18, fontWeight: 500, letterSpacing: '-.02em' }}>{title}</div> : null}
      <div style={{ marginTop: 10, fontSize: 14, lineHeight: 1.55, color: 'var(--sai-color-apagado)' }}>{children}</div>
      {footer ? <div style={{ marginTop: 22, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>{footer}</div> : null}
    </div>
  );
  if (!backdrop) return caja;
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(14,17,19,.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box', ...style }} {...rest}>{caja}</div>
  );
}
