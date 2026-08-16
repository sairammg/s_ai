import React from 'react';
import { LevelSymbol } from './LevelSymbol.jsx';

// El símbolo dentro de su resguardo: avatar, app icon, encabezado.
// El favicon (16) es cuadrado con esquinas de 4 — un círculo chico se ve mordido.
const RADIUS = { 16: 4, 28: 7, 30: 9, 32: 10, 44: 11, 46: 13, 56: 15, 72: 18, 92: 23, 96: 24 };

export function IsotypeBadge({ size = 96, level = 65, background = 'var(--sai-color-tinta)', color = 'var(--sai-color-papel)', round = true, style, ...rest }) {
  const radius = round && size >= 24 ? '50%' : (RADIUS[size] ?? Math.round(size * 0.25));
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: size, height: size, borderRadius: radius, background, color, flexShrink: 0, ...style
    }} {...rest}>
      <LevelSymbol level={size < 24 ? 65 : level} size={Math.round(size * 0.5)} wave={size >= 48} />
    </span>
  );
}
