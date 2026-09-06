import React from 'react';

// Solo cuando el valor exacto no importa. Nunca para una concentración ni una dosis: eso se escribe.
// Siempre muestra su valor en texto, y el valor es la fuente de verdad.
export function Slider({ value = 3, min = 1, max = 4, label, valueLabel, ticks = true, onChange, style, ...rest }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ padding: '18px 4px 0', ...style }} {...rest}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--sai-tinta-3)', marginBottom: 14, fontFamily: 'var(--sai-fuente)' }}>
        <span>{label}</span>
        <span style={{ color: 'var(--sai-tinta)', fontVariantNumeric: 'tabular-nums' }}>{valueLabel}</span>
      </div>
      <div onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onChange && onChange(Math.round(min + ((e.clientX - r.left) / r.width) * (max - min))); }}
        style={{ position: 'relative', height: 6, borderRadius: 999, background: 'var(--sai-filete-fuerte)', cursor: 'pointer' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct + '%', borderRadius: 999, background: 'var(--sai-tinta)' }} />
        <div style={{ position: 'absolute', left: pct + '%', top: '50%', width: 26, height: 26, margin: '-13px 0 0 -13px', borderRadius: 999, background: 'var(--sai-lienzo)', boxShadow: '0 0 0 1px var(--sai-filete-fuerte),0 4px 12px rgba(14,17,19,.08)' }} />
      </div>
      {ticks ? <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 11.5, color: 'var(--sai-tinta-3-claro)', fontVariantNumeric: 'tabular-nums' }}>
        {Array.from({ length: max - min + 1 }, (_, i) => <span key={i}>{min + i}</span>)}
      </div> : null}
    </div>
  );
}
