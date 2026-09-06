import React from 'react';

/**
 * Campo largo. Conserva lo escrito y el foco vuelve al final del texto cuando
 * se recupera de una falla.
 *
 * Fase 2: estilos a `componentes/campo.css`. Mismos tres arreglos que
 * `TextField`: el foco pasa a `:focus-within`, el anillo de error deja de ser
 * el `#E8CDBE` escrito a mano y el texto sube de 15 a 16.
 */
export function Textarea({ label, value = '', error, help, rows = 3, onChange, className = '', style, ...rest }) {
  const id = React.useId();
  return (
    <div className={`sai-campo-bloque ${className}`.trim()} style={style}>
      {label ? <label className="sai-campo-rotulo" htmlFor={id}>{label}</label> : null}

      <div className="sai-campo-caja" data-largo="si" data-error={error ? 'si' : undefined}>
        <textarea
          id={id}
          value={value}
          rows={rows}
          onChange={onChange}
          readOnly={!onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || help ? `${id}-nota` : undefined}
          {...rest}
        />
      </div>

      {error ? (
        <div id={`${id}-nota`} className="sai-campo-error">{error}</div>
      ) : help ? (
        <div id={`${id}-nota`} className="sai-campo-ayuda">{help}</div>
      ) : null}
    </div>
  );
}
