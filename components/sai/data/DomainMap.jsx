import React from 'react';

// Seis ejes, cuatro anillos en hairline sin relleno ni etiquetas numéricas.
// El polígono es tinta a 1.35 —el mismo trazo de los iconos— con relleno de los tres
// acentos a 38–55% y una luz blanca radial encima. Nunca más de un polígono por mapa.
const PUNTO_COLOR = { motor: '#2E5FD0', inferido: '#6155C4', cerrado: '#2E8A72', sinDatos: '#6B7479' };

export function DomainMap({ axes = [], values = [], kinds = [], size = 500, style, ...rest }) {
  const cx = 260, cy = 250, R = 200;
  const pt = (i, r) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const anillo = (r) => Array.from({ length: 6 }, (_, i) => pt(i, r).join(',')).join(' ');
  const forma = values.map((v, i) => pt(i, (v / 100) * R).join(',')).join(' ');
  // `React.useId` se llamaba dentro de un ternario que comprobaba si existe.
  // Un hook detrás de una condición es un hook que unas veces se ejecuta y
  // otras no, y React los cuenta por orden. El guardia era para React 17; este
  // proyecto va en 18, donde `useId` existe siempre.
  const id = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="-60 6 648 500" style={{ display: 'block', width: '100%', minWidth: 470, ...style }} aria-label="Mapa de dominio por bloque" {...rest}>
      <g fill="none" stroke="var(--sai-color-borde)" strokeWidth="1">
        {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={anillo(R * k)} />)}
        <path d={Array.from({ length: 6 }, (_, i) => `M${cx} ${cy} L${pt(i, R).join(' ')}`).join(' ')} />
      </g>
      <defs>
        <linearGradient id={'relleno' + id} x1="0.12" y1="0" x2="0.88" y2="1">
          <stop offset="0" stopColor="#8CAAE8" stopOpacity=".55" />
          <stop offset=".42" stopColor="#A29AE0" stopOpacity=".42" />
          <stop offset="1" stopColor="#84C3B0" stopOpacity=".38" />
        </linearGradient>
        <radialGradient id={'luz' + id} cx=".38" cy=".28" r=".8">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".7" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <polygon points={forma} fill={`url(#relleno${id})`} />
      <polygon points={forma} fill={`url(#luz${id})`} />
      <polygon points={forma} fill="none" stroke="var(--sai-color-tinta)" strokeWidth="1.35" strokeLinejoin="round" />
      <g stroke="var(--sai-color-papel)" strokeWidth="2">
        {values.map((v, i) => {
          const [x, y] = pt(i, (v / 100) * R);
          return <circle key={i} cx={x} cy={y} r="5.5" fill={PUNTO_COLOR[kinds[i] ?? 'motor']} />;
        })}
      </g>
      <g fill="var(--sai-color-apagado)" fontFamily="var(--sai-tipo-familia)" fontSize="15" fontWeight="500" letterSpacing="1.6">
        {axes.map((a, i) => {
          // Coordenadas literales de la fuente: siempre fuera del anillo exterior
          // y a un mínimo de 16px del vértice.
          const POS = [
            { x: cx, y: 30, anchor: 'middle' },
            { x: 449, y: 142, anchor: 'start' },
            { x: 449, y: 362, anchor: 'start' },
            { x: cx, y: 486, anchor: 'middle' },
            { x: 71, y: 362, anchor: 'end' },
            { x: 71, y: 142, anchor: 'end' }
          ][i];
          return <text key={a} x={POS.x} y={POS.y} textAnchor={POS.anchor}>{a.toUpperCase()}</text>;
        })}
      </g>
    </svg>
  );
}
