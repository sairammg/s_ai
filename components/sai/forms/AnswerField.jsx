import React from 'react';

// El campo es un recuadro de esquina 28, no píldora: los ángulos se leen, y por eso el
// número se lee como dato y no como etiqueta. Relleno gris sin borde; la unidad fija a la derecha.
const ESTADOS = {
  reposo:    { background: 'var(--sai-color-relleno)', boxShadow: 'none', color: 'var(--sai-color-tinta)' },
  foco:      { background: 'var(--sai-color-papel)', boxShadow: 'var(--sai-sombra-foco)', color: 'var(--sai-color-tinta)' },
  corregido: { background: 'var(--sai-color-terracota-fondo)', boxShadow: 'none', color: 'var(--sai-color-terracota-900)' }
};

export function AnswerField({ label, value = '', unit, note, state = 'reposo', placeholder = '0.00', onChange, style, ...rest }) {
  return (
    <div style={style}>
      {label ? <div style={{ fontSize: 'var(--sai-tipo-eyebrow)', letterSpacing: 'var(--sai-tipo-interletra-eyebrow)', textTransform: 'uppercase', color: 'var(--sai-color-apagado-claro)', marginBottom: 10 }}>{label}</div> : null}
      <div style={{
        height: 60, borderRadius: 'var(--sai-radio-campo)', display: 'flex', alignItems: 'center',
        padding: '0 24px', fontSize: 16, fontVariantNumeric: 'tabular-nums lining-nums',
        fontFamily: 'var(--sai-tipo-familia)',
        transition: 'box-shadow var(--sai-tiempo-hover) var(--sai-curva)', ...ESTADOS[state]
      }}>
        <input value={value} placeholder={placeholder} onChange={onChange} readOnly={!onChange} inputMode="decimal"
          style={{ border: 0, background: 'transparent', outline: 'none', font: 'inherit', color: 'inherit',
            fontVariantNumeric: 'inherit', width: '100%', minWidth: 0, padding: 0 }} {...rest} />
        {unit ? <span style={{ marginLeft: 'auto', paddingLeft: 12, fontSize: 13.5, color: state === 'corregido' ? 'inherit' : 'var(--sai-color-apagado)', flex: 'none' }}>{unit}</span> : null}
      </div>
      {note ? <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'baseline' }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--sai-color-terracota-900)', flex: 'none', transform: 'translateY(-1px)' }} />
        <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--sai-color-terracota-900)' }}>{note}</div>
      </div> : null}
    </div>
  );
}
