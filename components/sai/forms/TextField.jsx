import React from 'react';

// Campo de texto de una línea. Mismo recuadro de 28 y mismo relleno que el de respuesta;
// la ayuda va debajo y siempre está visible.
export function TextField({ label, help, error, value = '', placeholder, height = 52, optional = false, onChange, style, ...rest }) {
  const [foco, setFoco] = React.useState(false);
  return (
    <div style={style}>
      {label ? <div style={{ fontSize: 'var(--sai-tipo-eyebrow)', letterSpacing: 'var(--sai-tipo-interletra-eyebrow)', textTransform: 'uppercase', color: 'var(--sai-color-apagado-claro)', marginBottom: 10 }}>
        {label}{optional ? <span style={{ textTransform: 'none', letterSpacing: 0, marginLeft: 6 }}>· opcional</span> : null}
      </div> : null}
      <div style={{
        height, borderRadius: 'var(--sai-radio-campo)', display: 'flex', alignItems: 'center', padding: '0 22px',
        background: foco ? 'var(--sai-color-papel)' : 'var(--sai-color-relleno)',
        boxShadow: error ? '0 0 0 1px #E8CDBE' : foco ? 'var(--sai-sombra-foco)' : 'none',
        transition: 'box-shadow var(--sai-tiempo-hover) var(--sai-curva)'
      }}>
        <input value={value} placeholder={placeholder} onChange={onChange} readOnly={!onChange}
          onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
          style={{ border: 0, background: 'transparent', outline: 'none', width: '100%', minWidth: 0, padding: 0,
            fontFamily: 'var(--sai-tipo-familia)', fontSize: 15, letterSpacing: 'var(--sai-tipo-interletra-cuerpo)', color: 'var(--sai-color-texto-medio)' }} {...rest} />
      </div>
      {error ? <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'baseline' }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: 'var(--sai-color-terracota-900)', flex: 'none', transform: 'translateY(-1px)' }} />
        <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--sai-color-terracota-900)' }}>{error}</div>
      </div> : help ? <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--sai-color-apagado)' }}>{help}</div> : null}
    </div>
  );
}
