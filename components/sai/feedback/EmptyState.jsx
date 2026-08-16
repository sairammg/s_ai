import React from 'react';
import { LevelSymbol } from '../brand/LevelSymbol.jsx';

// El símbolo a nivel 0 es la ilustración — nunca arte de stock.
// Una frase que describe el estado, otra que dice por dónde seguir, y una sola acción.
// Prohibido en «vacío con filtros»: ahí sí hay datos, están filtrados.
export function EmptyState({ title = 'Tu recipiente está vacío.', description, action, level = 0, symbol = true, style, ...rest }) {
  return (
    <div style={{
      padding: '56px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center',
      textAlign: 'center', gap: 22, fontFamily: 'var(--sai-tipo-familia)', ...style
    }} {...rest}>
      {symbol ? <LevelSymbol level={level} size={64} title={`recipiente al ${level} de 100`} /> : null}
      <div>
        <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: '-.02em' }}>{title}</div>
        {description ? <div style={{ marginTop: 10, fontSize: 14.5, lineHeight: 1.55, color: 'var(--sai-color-apagado)', maxWidth: '38ch' }}>{description}</div> : null}
      </div>
      {action}
    </div>
  );
}
