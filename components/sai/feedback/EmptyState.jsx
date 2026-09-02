import React from 'react';
import { LevelSymbol } from '../brand/LevelSymbol.jsx';

/**
 * El símbolo a nivel 0 es la ilustración — nunca arte de stock.
 *
 * Una frase que describe el estado, otra que dice por dónde seguir, y UNA sola
 * acción. Prohibido en «vacío con filtros»: ahí sí hay datos, están filtrados,
 * y decir «no hay nada» sería mentir.
 *
 * Fase 2: estilos a `componentes/estados.css`. La descripción iba a 14.5 px,
 * decimal y fuera de escala; ahora es `cuerpo`, 16.
 */
export function EmptyState({
  title = 'Tu recipiente está vacío.',
  description,
  action,
  level = 0,
  symbol = true,
  className = '',
  ...rest
}) {
  return (
    <div className={`sai-vacio ${className}`.trim()} {...rest}>
      {symbol ? <LevelSymbol level={level} size={64} title={`recipiente al ${level} de 100`} /> : null}
      <div>
        <div className="sai-vacio-titulo">{title}</div>
        {description ? <div className="sai-vacio-cuerpo">{description}</div> : null}
      </div>
      {action}
    </div>
  );
}
