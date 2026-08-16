import React from 'react';

// Ancho completo, persiste hasta resolverse. Para lo que afecta a toda la sesión.
// Fondo teñido al 5–8%, texto en el paso 900, sin borde y sin icono de alerta. Nunca hay dos.
const TONOS = {
  aviso:  { bg: 'var(--sai-color-terracota-050)', fg: 'var(--sai-color-terracota-tinta)', punto: 'var(--sai-color-terracota-600)', accion: 'var(--sai-color-terracota-900)' },
  info:   { bg: '#F2F5FB', fg: 'var(--sai-color-azul-900)', punto: 'var(--sai-color-azul-600)', accion: 'var(--sai-color-azul-600)' },
  neutro: { bg: 'var(--sai-color-superficie)', fg: 'var(--sai-color-texto-medio)', punto: 'var(--sai-color-apagado-claro)', accion: 'var(--sai-color-apagado)' }
};

export function Banner({ tone = 'info', action, onAction, attached = false, children, style, ...rest }) {
  const t = TONOS[tone];
  return (
    <div role="status" style={{
      borderRadius: attached ? '0 0 var(--sai-radio-tile) var(--sai-radio-tile)' : 'var(--sai-radio-tile)',
      background: t.bg, padding: '18px 26px', display: 'flex', alignItems: 'center', gap: 16,
      fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      <span style={{ width: 7, height: 7, borderRadius: 999, background: t.punto, flex: 'none' }} />
      <div style={{ fontSize: 14.5, color: t.fg }}>{children}</div>
      {action ? <button onClick={onAction} style={{ marginLeft: 'auto', border: 0, background: 'transparent', padding: 0, font: 'inherit', fontSize: 13.5, color: t.accion, cursor: 'pointer' }}>{action}</button> : null}
    </div>
  );
}
