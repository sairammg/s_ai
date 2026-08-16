import React from 'react';

// Bloques estáticos de Bruma: sin brillo, sin pulso, sin animación.
// El esqueleto tiene la forma y el ancho de lo que va a llegar, para que nada salte.
export function Skeleton({ lines = [70, 90, 44], height = 13, radius = 8, gap = 12, tone = 'clara', style, ...rest }) {
  const bg = tone === 'clara' ? 'var(--sai-color-relleno)' : '#F1F3F4';
  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap, ...style }} {...rest}>
      {lines.map((w, i) => <div key={i} style={{ height, width: w + '%', borderRadius: radius, background: bg }} />)}
    </div>
  );
}
