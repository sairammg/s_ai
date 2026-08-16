import React from 'react';
import { Icon } from '../core/Icon.jsx';

// Nombra el error o nombra lo que estuvo bien. Nunca «incorrecto», nunca un signo de admiración.
// La pista nunca contiene la operación.
const TONOS = {
  correcto: { bg: 'var(--sai-color-menta-050)', fg: '#123B31', sub: 'var(--sai-color-menta-900)', icono: 'correcto', color: 'var(--sai-color-menta-900)' },
  revisar:  { bg: 'var(--sai-color-terracota-100)', fg: 'var(--sai-color-terracota-tinta)', sub: 'var(--sai-color-terracota-900)', icono: 'revisar', color: 'var(--sai-color-terracota-900)' },
  sistema:  { bg: 'var(--sai-color-relleno)', fg: 'var(--sai-color-texto-medio)', sub: 'var(--sai-color-apagado)', icono: 'diagnostico', color: 'var(--sai-color-apagado)' }
};

export function FeedbackState({ tone = 'correcto', hint, children, style, ...rest }) {
  const t = TONOS[tone];
  return (
    <div style={{
      borderRadius: 'var(--sai-radio-tile)', background: t.bg, padding: '24px 26px',
      display: 'flex', gap: 14, fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      <div style={{ marginTop: 2, flex: 'none' }}><Icon name={t.icono} size={18} color={t.color} /></div>
      <div>
        <div style={{ fontSize: 15.5, lineHeight: 1.5, color: t.fg }}>{children}</div>
        {hint ? <div style={{ marginTop: 8, fontSize: 13.5, color: t.sub }}>{hint}</div> : null}
      </div>
    </div>
  );
}
