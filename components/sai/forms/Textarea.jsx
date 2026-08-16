import React from 'react';

// Campo largo: etiqueta, ayuda y error. El campo conserva lo escrito y el foco vuelve
// al final del texto cuando se recupera de una falla.
export function Textarea({ label, value = '', error, help, rows = 3, onChange, style, ...rest }) {
  const [foco, setFoco] = React.useState(false);
  return (
    <div style={style}>
      {label ? <div style={{ fontSize: 'var(--sai-tipo-eyebrow)', letterSpacing: 'var(--sai-tipo-interletra-eyebrow)', textTransform: 'uppercase', color: 'var(--sai-color-apagado-claro)', marginBottom: 10 }}>{label}</div> : null}
      <div style={{
        borderRadius: 'var(--sai-radio-campo)', padding: '18px 22px', minHeight: 88,
        background: foco || error ? 'var(--sai-color-papel)' : 'var(--sai-color-relleno)',
        boxShadow: error ? '0 0 0 1px #E8CDBE' : foco ? 'var(--sai-sombra-foco)' : 'none',
        transition: 'box-shadow var(--sai-tiempo-hover) var(--sai-curva)'
      }}>
        <textarea value={value} rows={rows} onChange={onChange} readOnly={!onChange} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
          style={{ border: 0, background: 'transparent', outline: 'none', resize: 'none', width: '100%', display: 'block', padding: 0,
            fontFamily: 'var(--sai-tipo-familia)', fontSize: 15, lineHeight: 1.55, color: 'var(--sai-color-texto-medio)' }} {...rest} />
      </div>
      {error ? <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'baseline' }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--sai-color-terracota-900)', flex: 'none', transform: 'translateY(-1px)' }} />
        <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--sai-color-terracota-900)' }}>{error}</div>
      </div> : help ? <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--sai-color-apagado)' }}>{help}</div> : null}
    </div>
  );
}
