import React from 'react';
import { Atmosphere } from './Atmosphere.jsx';

// Radio 26, filo de 1px y como mucho una atmósfera en la mitad superior.
// Un solo nivel de contenedor por card.
const NIVELES = {
  0: 'var(--sai-sombra-0)',
  1: '0 0 0 1px var(--sai-color-filo),0 2px 12px rgba(14,17,19,.03)',
  2: '0 0 0 1px var(--sai-color-filo),0 8px 28px -12px rgba(14,17,19,.06)',
  3: '0 0 0 1px var(--sai-color-filo),0 24px 60px -24px rgba(14,17,19,.10)',
  4: '0 0 0 1px var(--sai-color-filo),0 40px 96px -30px rgba(14,17,19,.22)'
};

export function Card({ level = 0, atmosphere, tone = 'papel', padding = 28, children, style, ...rest }) {
  const fondos = { papel: 'var(--sai-color-papel)', alta: 'var(--sai-color-superficie-alta)', tinta: 'var(--sai-color-tinta)' };
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', borderRadius: 'var(--sai-radio-card)',
      background: fondos[tone] ?? fondos.papel,
      color: tone === 'tinta' ? 'var(--sai-color-papel)' : 'var(--sai-color-tinta)',
      boxShadow: NIVELES[level], padding, boxSizing: 'border-box', ...style
    }} {...rest}>
      {atmosphere ? <Atmosphere name={atmosphere} scale="card" /> : null}
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}
