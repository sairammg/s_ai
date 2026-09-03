import React from 'react';

// Tres niveles, nunca un porcentaje: «87% de confianza» se lee como medición y es inventado.
// Tres barras y una palabra. La confianza baja obliga a decir qué falta.
const NIVELES = { alta: 3, media: 2, baja: 1 };
const RAZONES = { alta: 'Cálculo del motor con fuente', media: 'Inferencia con datos completos', baja: 'Faltan datos de entrada' };

export function ConfidenceMeter({ level = 'alta', reason, inline = false, style, ...rest }) {
  const n = NIVELES[level] ?? 3;
  const barras = (
    <div style={{ display: 'flex', gap: 3 }}>
      {[0, 1, 2].map((i) => <span key={i} style={{ width: 16, height: 4, borderRadius: 999, background: i < n ? 'var(--sai-color-azul-600)' : 'var(--sai-filete-fuerte)' }} />)}
    </div>
  );
  if (inline) return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontFamily: 'var(--sai-fuente)', fontSize: 13, ...style }} {...rest}>{barras}{level}</span>;
  return (
    <div style={{
      borderRadius: 'var(--sai-r-lg)', background: 'var(--sai-lienzo)', boxShadow: 'var(--sai-filete-dentro)',
      padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 16, fontFamily: 'var(--sai-fuente)', ...style
    }} {...rest}>
      {barras}
      <div style={{ fontSize: 14, textTransform: 'capitalize' }}>{level}</div>
      <div style={{ marginLeft: 'auto', fontSize: 12.5, color: 'var(--sai-tinta-3)' }}>{reason ?? RAZONES[level]}</div>
    </div>
  );
}
