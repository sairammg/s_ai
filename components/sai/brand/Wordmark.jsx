import React from 'react';
import { LevelSymbol } from './LevelSymbol.jsx';

/**
 * s + símbolo + ai + espacio + lab. El símbolo ocupa el punto de «s.ai»: no acompaña
 * al nombre, es parte de él. La geometría es relativa al em para escalar de un font-size.
 */
export function Wordmark({ size = 31, level = 65, style, ...rest }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'baseline',
      fontFamily: 'var(--sai-tipo-familia)', fontSize: size, fontWeight: 400,
      letterSpacing: '-.038em', lineHeight: 1, whiteSpace: 'nowrap', color: 'currentColor', ...style
    }} {...rest}>
      s
      <span style={{ width: '.42em', height: '.42em', position: 'relative', top: '-.045em', margin: '0 .085em', flexShrink: 0 }}>
        <LevelSymbol level={level} size={Math.round(size * 0.42)} wave={size * 0.42 >= 40}
          strokeWidth={size >= 60 ? 2.4 : size >= 28 ? 2.8 : 3.4} style={{ width: '100%', height: '100%' }} />
      </span>
      ai
      <span style={{ width: '.26em', display: 'inline-block' }} />
      <b style={{ fontWeight: 500 }}>lab</b>
    </span>
  );
}
