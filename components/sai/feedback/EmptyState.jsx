import React from 'react';

/**
 * El estado vacío. Una frase que describe el estado, otra que dice por dónde
 * seguir, y UNA sola acción. Prohibido en «vacío con filtros»: ahí sí hay
 * datos, están filtrados, y decir «no hay nada» sería mentir.
 *
 * ── POR QUÉ EL ORBE Y NO EL SÍMBOLO DE NIVEL ──────────────────────────────
 *
 * Llevaba `LevelSymbol` a nivel 0 —el recipiente vacío—, que era la
 * ilustración del sistema anterior. El catálogo de pantallas dibuja sus vacíos
 * con el ORBE, y el 404 y los vacíos de Progreso, Diagnóstico y Notas ya iban
 * con él. Quedaban DOS ilustraciones distintas para el mismo estado según qué
 * pantalla te lo enseñara.
 *
 * `level` sigue en la firma y ya no hace nada: lo pasan siete llamadas y
 * quitarlo obligaría a tocarlas todas para no cambiar nada. Se irá cuando
 * alguna de ellas se toque por otro motivo.
 */
export function EmptyState({
  title = 'Tu recipiente está vacío.',
  description,
  action,
  level = 0,          // eslint-disable-line no-unused-vars
  symbol = true,
  className = '',
  ...rest
}) {
  return (
    <div className={`empty ${className}`.trim()} {...rest}>
      {symbol ? <span className="orb" aria-hidden /> : null}
      <h2 className="h-xl">{title}</h2>
      {description ? <p className="mute">{description}</p> : null}
      {action}
    </div>
  );
}
