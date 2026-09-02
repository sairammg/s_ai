import React from 'react';

/**
 * Ancho completo, persiste hasta resolverse. Para lo que afecta a toda la
 * sesión. Sin borde y sin icono de alerta. NUNCA HAY DOS: si hay dos avisos
 * compitiendo, ninguno es urgente.
 *
 * Fase 2: estilos a `componentes/estados.css`. El tono «info» tenía el fondo
 * `#F2F5FB` escrito a mano —el mismo hexadecimal que el `CLAUDE.md` señalaba
 * en `Sidebar.jsx` como «un bloque blanco ilegible en nocturno»—. Ahora es el
 * 050 de `senal`. Y su acción era un botón de 13.5 px sin área táctil: ahora
 * llega a los 44.
 */
export function Banner({ tone = 'info', action, onAction, attached = false, className = '', children, ...rest }) {
  return (
    <div
      role="status"
      data-tono={tone}
      data-pegado={attached ? 'si' : undefined}
      className={`sai-aviso ${className}`.trim()}
      {...rest}
    >
      <span className="sai-aviso-punto" aria-hidden="true" />
      <div className="sai-aviso-texto">{children}</div>
      {action ? (
        <button type="button" className="sai-aviso-accion" onClick={onAction}>{action}</button>
      ) : null}
    </div>
  );
}
