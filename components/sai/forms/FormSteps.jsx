import React from 'react';
import { Icon } from '../core/Icon.jsx';

// Tres pasos como máximo, con el paso dicho en palabras. Más de tres es otra cosa:
// una tarea con estado propio, no un formulario.
export function FormSteps({ steps = [], current = 0, style, ...rest }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...style }} {...rest}>
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          {i > 0 ? <div style={{ flex: 1, height: 1, background: 'var(--sai-color-borde)' }} /> : null}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{
              width: 26, height: 26, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12.5, fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--sai-tipo-familia)',
              background: i <= current ? 'var(--sai-color-tinta)' : '#F1F3F4',
              color: i <= current ? 'var(--sai-color-papel)' : 'var(--sai-color-apagado-claro)'
            }}>{i < current ? <Icon name="correcto" size={13} color="currentColor" /> : i + 1}</span>
            <span style={{ fontFamily: 'var(--sai-tipo-familia)', fontSize: 13.5, color: i === current ? 'var(--sai-color-tinta)' : i < current ? 'var(--sai-color-apagado)' : 'var(--sai-color-apagado-claro)' }}>{s}</span>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}
