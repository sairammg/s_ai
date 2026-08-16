import React from 'react';

// El símbolo de marca: un recipiente visto de frente con líquido a nivel y menisco
// cóncavo. No es un icono. Se conserva de V2 sin un solo cambio.
// El menisco se dibuja ondulado a partir de 40px y plano por debajo.
const CLEAN = {
  0: null,
  25: 'M6.66 27.7C10.2 30.3 29.8 30.3 33.34 27.7A15.4 15.4 0 0 1 6.66 27.7Z',
  50: 'M4.6 20C8.6 22.9 31.4 22.9 35.4 20A15.4 15.4 0 1 1 4.6 20Z',
  65: 'M5.30 15.4C9.0 17.9 31.0 17.9 34.70 15.4A15.4 15.4 0 1 1 5.30 15.4Z',
  75: 'M6.66 12.3C10.2 14.9 29.8 14.9 33.34 12.3A15.4 15.4 0 1 1 6.66 12.3Z',
  100: 'M14.81 5.5C16.6 7.6 23.4 7.6 25.19 5.5A15.4 15.4 0 1 1 14.81 5.5Z'
};
const WAVE = {
  0: null,
  25: 'M6.66 27.7C14.13 31.10 17.87 31.00 20 29.60C23.20 28.10 28.00 29.10 33.34 27.70A15.4 15.4 0 0 1 6.66 27.7Z',
  50: 'M4.6 20C13.22 23.40 17.54 23.30 20 21.90C23.70 20.40 29.24 21.40 35.4 20A15.4 15.4 0 1 1 4.6 20Z',
  65: 'M5.30 15.4C13.53 18.80 17.65 18.70 20 17.30C23.53 15.80 28.82 16.80 34.70 15.4A15.4 15.4 0 1 1 5.30 15.4Z',
  75: 'M6.66 12.3C14.13 15.70 17.87 15.60 20 14.20C23.20 12.70 28.00 13.70 33.34 12.3A15.4 15.4 0 1 1 6.66 12.3Z',
  100: 'M14.81 5.5C17.72 7.10 19.17 7.00 20 6.40C21.25 5.70 23.11 6.20 25.19 5.5A15.4 15.4 0 1 1 14.81 5.5Z'
};

// El anillo pesa 6.5% del diámetro en grande; en chico necesita más trazo para sobrevivir.
function ringWidth(size) {
  if (size <= 18) return 3.4;
  if (size <= 24) return 3;
  if (size <= 32) return 2.8;
  if (size <= 60) return 2.4;
  if (size <= 90) return 1.8;
  return 1.6;
}

export function LevelSymbol({ level = 65, size = 40, wave, strokeWidth, title, style, ...rest }) {
  const useWave = wave === undefined ? size >= 40 : wave;
  const d = (useWave ? WAVE : CLEAN)[level];
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} fill="none"
      role={title ? 'img' : 'presentation'} aria-hidden={title ? undefined : true}
      style={{ display: 'block', color: 'currentColor', flexShrink: 0, ...style }} {...rest}>
      {title ? <title>{title}</title> : null}
      <circle cx="20" cy="20" r="15.4" fill="none" stroke="currentColor" strokeWidth={strokeWidth ?? ringWidth(size)} />
      {d ? <path d={d} fill="currentColor" /> : null}
    </svg>
  );
}
