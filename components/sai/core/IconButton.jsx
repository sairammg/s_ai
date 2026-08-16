import React from 'react';
import { Icon } from './Icon.jsx';

// Siempre circular: 56px con glifo de 26, 40px con glifo de 20.
const GLIFO = { 56: 26, 40: 20, 38: 19, 44: 20, 34: 18 };

export function IconButton({ name, size = 40, variant = 'secundaria', label, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const skins = {
    primaria: { background: hover ? '#25292B' : 'var(--sai-color-tinta)', color: 'var(--sai-color-papel)', boxShadow: 'none' },
    secundaria: { background: 'var(--sai-color-papel)', color: 'var(--sai-color-texto-medio)', boxShadow: `0 0 0 1px ${hover ? '#D6DBDE' : 'var(--sai-color-borde)'}` },
    relleno: { background: 'var(--sai-color-relleno)', color: 'var(--sai-color-texto-medio)', boxShadow: 'none' }
  };
  const s = skins[variant];
  return (
    <button aria-label={label} onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPress(false); }}
      onMouseDown={() => setPress(true)} onMouseUp={() => setPress(false)}
      style={{ border: 0, width: size, height: size, borderRadius: 'var(--sai-radio-pildora)', cursor: 'pointer',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0,
        transition: 'background var(--sai-tiempo-hover) var(--sai-curva), box-shadow var(--sai-tiempo-hover) var(--sai-curva), transform var(--sai-tiempo-presion) var(--sai-curva)',
        transform: press ? 'scale(.98)' : 'none', ...s, ...style }} {...rest}>
      <Icon name={name} size={GLIFO[size] ?? Math.round(size * 0.48)} color="currentColor" />
    </button>
  );
}
