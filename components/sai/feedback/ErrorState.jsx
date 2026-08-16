import React from 'react';

// Tres partes, en orden: qué pasó, qué estoy haciendo yo, qué puedes hacer tú.
// Si la tercera no existe, se omite en vez de inventarse. Sin rojo, sin código como mensaje.
export function ErrorState({ title, description, action, code, tone = 'neutro', style, ...rest }) {
  const fondo = tone === 'aviso' ? 'var(--sai-color-terracota-050)' : 'var(--sai-color-superficie-alta)';
  return (
    <div style={{
      borderRadius: 'var(--sai-radio-card)', background: fondo,
      boxShadow: tone === 'aviso' ? 'none' : '0 0 0 1px var(--sai-color-filo)',
      padding: '36px 32px', textAlign: 'center', fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: '-.02em', color: tone === 'aviso' ? 'var(--sai-color-terracota-tinta)' : 'var(--sai-color-tinta)' }}>{title}</div>
      {description ? <div style={{ marginTop: 10, fontSize: 14, lineHeight: 1.55, color: tone === 'aviso' ? 'var(--sai-color-terracota-900)' : 'var(--sai-color-apagado)', maxWidth: '36ch', marginInline: 'auto' }}>{description}</div> : null}
      {action ? <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center' }}>{action}</div> : null}
      {code ? <div style={{ marginTop: 18, fontSize: 11, color: 'var(--sai-color-apagado-claro)', fontFamily: 'var(--sai-tipo-familia-mono)' }}>{code}</div> : null}
    </div>
  );
}
