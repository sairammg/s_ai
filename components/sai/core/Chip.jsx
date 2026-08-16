import React from 'react';
import { Icon } from './Icon.jsx';

// Los chips filtran, no reportan estado. El activo es tinta sólida; los demás, relleno gris.
export function Chip({ active = false, disabled = false, multiple = false, onRemove, children, style, ...rest }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 9,
      padding: onRemove ? '7px 12px 7px 14px' : '9px 16px',
      borderRadius: 'var(--sai-radio-pildora)',
      background: active && !multiple ? 'var(--sai-color-tinta)' : 'var(--sai-color-relleno)',
      color: active && !multiple ? 'var(--sai-color-papel)' : 'var(--sai-color-texto-medio)',
      fontFamily: 'var(--sai-tipo-familia)', fontSize: 13.5, letterSpacing: '-.012em',
      opacity: disabled ? 0.38 : 1, cursor: disabled ? 'default' : 'pointer',
      transition: 'background var(--sai-tiempo-hover) var(--sai-curva)', ...style
    }} {...rest}>
      {children}
      {multiple && active ? <Icon name="correcto" size={15} color="var(--sai-color-azul-600)" /> : null}
      {onRemove ? <span onClick={onRemove} style={{ color: 'var(--sai-color-apagado-claro)', cursor: 'pointer' }}>✕</span> : null}
    </span>
  );
}
