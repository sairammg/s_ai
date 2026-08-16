import React from 'react';

// Píldora de 52. Una acción principal por pantalla, en tinta.
// Al pasar cambia la superficie, nunca el tamaño; al presionar escala a .98 sin cambiar de color.
const ALTOS = { grande: 52, medio: 44, chico: 38 };

export function Button({ variant = 'primaria', size = 'grande', disabled = false, children, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const h = ALTOS[size] ?? 52;
  const base = {
    border: 0, height: h, padding: variant === 'texto' ? '0 6px' : `0 ${size === 'grande' ? 30 : 22}px`,
    borderRadius: 'var(--sai-radio-pildora)',
    fontFamily: 'var(--sai-tipo-familia)',
    fontSize: size === 'grande' ? 15.5 : 14, letterSpacing: '-.014em',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
    cursor: disabled ? 'default' : 'pointer',
    transition: 'background var(--sai-tiempo-hover) var(--sai-curva), box-shadow var(--sai-tiempo-hover) var(--sai-curva), transform var(--sai-tiempo-presion) var(--sai-curva)',
    transform: press && !disabled ? 'scale(.98)' : 'none'
  };
  const skins = {
    primaria: { background: hover && !disabled ? '#25292B' : 'var(--sai-color-tinta)', color: 'var(--sai-color-papel)' },
    secundaria: { background: 'var(--sai-color-papel)', color: 'var(--sai-color-tinta)', boxShadow: `0 0 0 1px ${hover && !disabled ? '#D6DBDE' : 'var(--sai-color-borde)'}` },
    texto: { background: 'transparent', color: hover ? 'var(--sai-color-azul-900)' : 'var(--sai-color-azul-600)' }
  };
  // Seleccionada: orilla en degradado, relleno limpio. La luz vive en la orilla.
  if (variant === 'seleccionada') {
    return (
      <button disabled={disabled} onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPress(false); }}
        onMouseDown={() => setPress(true)} onMouseUp={() => setPress(false)}
        style={{ border: 0, padding: 1, borderRadius: 'var(--sai-radio-pildora)', cursor: disabled ? 'default' : 'pointer',
          background: 'linear-gradient(120deg,var(--sai-color-azul-300),#CFC9F0 45%,var(--sai-color-borde) 88%)',
          transition: 'transform var(--sai-tiempo-presion) var(--sai-curva)',
          transform: press && !disabled ? 'scale(.98)' : 'none', ...style }} {...rest}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: h - 2, padding: '0 30px',
          borderRadius: 'var(--sai-radio-pildora)', background: 'var(--sai-color-papel)', fontFamily: 'var(--sai-tipo-familia)',
          fontSize: 15.5, letterSpacing: '-.014em', color: 'var(--sai-color-tinta)' }}>{children}</span>
      </button>
    );
  }
  const apagado = disabled ? { background: '#F1F3F4', color: 'var(--sai-color-apagado-claro)', boxShadow: 'none' } : null;
  return (
    <button disabled={disabled} onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPress(false); }}
      onMouseDown={() => setPress(true)} onMouseUp={() => setPress(false)}
      style={{ ...base, ...skins[variant], ...apagado, ...style }} {...rest}>{children}</button>
  );
}
