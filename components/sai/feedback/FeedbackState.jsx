import React from 'react';
import { Icon } from '../core/Icon.jsx';

/**
 * Nombra el error o nombra lo que estuvo bien. Nunca «incorrecto», nunca un
 * signo de admiración. La pista nunca contiene la operación.
 *
 * Fase 2: estilos a `componentes/estados.css`. El tono «correcto» pintaba su
 * texto en `#123B31`, escrito a mano y fuera de toda familia, así que en
 * nocturno quedaba un verde oscurísimo sobre fondo oscuro. Ahora usa el 900 de
 * `verificado`, que se invierte solo. Y los tamaños eran 15.5 y 13.5.
 */
const ICONO = { correcto: 'correcto', revisar: 'revisar', sistema: 'diagnostico' };

export function FeedbackState({ tone = 'correcto', hint, className = '', children, ...rest }) {
  return (
    <div data-tono={tone} className={`sai-respuesta ${className}`.trim()} {...rest}>
      <span className="sai-respuesta-icono">
        <Icon name={ICONO[tone] ?? 'correcto'} size={18} color="currentColor" />
      </span>
      <div>
        <div className="sai-respuesta-texto">{children}</div>
        {hint ? <div className="sai-respuesta-pista">{hint}</div> : null}
      </div>
    </div>
  );
}
