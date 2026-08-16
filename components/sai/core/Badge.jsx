import React from 'react';

// Distintivos. Teñidos al 5–8% de alfa, texto en el paso 900. Nada de píldoras de acento sólido.
// El color nunca es el único portador: el punto va siempre con su palabra.
const TONOS = {
  activo:     { bg: 'var(--sai-color-azul-050)',      fg: 'var(--sai-color-azul-900)',      punto: 'var(--sai-color-azul-600)' },
  verificado: { bg: 'var(--sai-color-menta-050)',     fg: 'var(--sai-color-menta-900)',     punto: 'var(--sai-color-menta-600)' },
  inferido:   { bg: 'var(--sai-color-lavanda-050)',   fg: 'var(--sai-color-lavanda-900)',   punto: 'var(--sai-color-lavanda-600)' },
  revision:   { bg: 'var(--sai-color-superficie)',    fg: 'var(--sai-color-apagado)',       punto: 'var(--sai-color-apagado-claro)' },
  fuera:      { bg: 'var(--sai-color-terracota-100)', fg: 'var(--sai-color-terracota-900)', punto: 'var(--sai-color-terracota-600)' }
};

export function Badge({ tone = 'activo', dot = true, plain = false, children, style, ...rest }) {
  const t = TONOS[tone] ?? TONOS.activo;
  if (plain) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--sai-tipo-familia)', fontSize: 13.5, color: 'var(--sai-color-texto-medio)', ...style }} {...rest}>
        <span style={{ width: 7, height: 7, borderRadius: 999, background: t.punto, flex: 'none' }} />{children}
      </span>
    );
  }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 12px',
      borderRadius: 'var(--sai-radio-pildora)', background: t.bg, color: t.fg,
      fontFamily: 'var(--sai-tipo-familia)', fontSize: 12.5, ...style
    }} {...rest}>
      {dot ? <span style={{ width: 7, height: 7, borderRadius: 999, background: t.punto, flex: 'none' }} /> : null}
      {children}
    </span>
  );
}
