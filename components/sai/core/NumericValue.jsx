import React from 'react';

// Dos decimales sin excepción, cifras tabulares, la unidad a 3px en peso de cuerpo y apagada.
// Coma para los miles, punto para los decimales: convención mexicana, sin excepción por locale.
function formatea(v, decimals) {
  if (typeof v !== 'number') return v;
  return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function NumericValue({ value, unit, size = 34, inferred = false, outOfRange = false, absent = false, pending = false, decimals = 2, style, ...rest }) {
  if (absent || pending) {
    return <span style={{ color: 'var(--sai-color-apagado-claro)', fontSize: size, fontFamily: 'var(--sai-tipo-familia)', ...style }} {...rest}>{pending ? '···' : '—'}</span>;
  }
  const color = inferred ? 'var(--sai-color-lavanda-900)' : outOfRange ? 'var(--sai-color-terracota-900)' : 'inherit';
  return (
    <span style={{
      fontFamily: 'var(--sai-tipo-familia)', fontSize: size,
      fontWeight: size >= 26 ? 'var(--sai-tipo-peso-dato)' : 'var(--sai-tipo-peso-cuerpo)',
      letterSpacing: size >= 26 ? 'var(--sai-tipo-interletra-dato)' : 'var(--sai-tipo-interletra-cuerpo)',
      fontVariantNumeric: 'tabular-nums lining-nums', color, ...style
    }} {...rest}>
      {inferred ? '≈ ' : ''}{formatea(value, decimals)}
      {unit ? <span style={{ fontSize: Math.max(11.5, Math.round(size * 0.44)), fontWeight: 400, color: 'var(--sai-color-apagado)', marginLeft: 'var(--sai-tipo-unidad-separacion)' }}>{unit}</span> : null}
    </span>
  );
}
