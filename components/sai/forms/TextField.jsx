import React from 'react';

/**
 * Campo de texto de una línea. La ayuda va debajo y SIEMPRE está visible: una
 * ayuda que solo aparece al fallar llega tarde.
 *
 * Fase 2: estilos a `componentes/campo.css`. Tres cosas cambiaron con ellos:
 *
 *  · El foco deja de vivir en estado de React —un `useState` y dos manejadores
 *    por campo— y pasa a `:focus-within`. Además de sobrar código, el estado
 *    de React no cubría el foco que llega por autocompletado o por script: en
 *    esos casos el anillo no aparecía.
 *  · El anillo de error era `#E8CDBE`, un rosa palo escrito a mano y fuera de
 *    toda familia, que en nocturno se quedaba clarísimo sobre fondo oscuro.
 *  · El texto iba a 15 px y la ayuda a 12.5.
 */
export function TextField({
  label, help, error, value = '', placeholder, height, optional = false,
  onChange, className = '', style, id, ...rest
}) {
  /* El `id` que llegue de fuera MANDA, y tiene que mandar en los tres sitios a
     la vez: el input, el `htmlFor` del rótulo y el `aria-describedby`.
     Antes se generaba siempre uno automático y `{...rest}` pisaba el del input
     por detrás — así que un `<TextField id="correo">` dejaba el rótulo
     apuntando a un elemento que ya no existía: etiqueta huérfana, campo sin
     nombre accesible. Y `/entrar` lo necesita de verdad: lee el valor
     autocompletado con `document.getElementById("correo")`. */
  const auto = React.useId();
  const idAyuda = id ?? auto;
  return (
    <div className={`sai-campo-bloque ${className}`.trim()} style={style}>
      {label ? (
        <label className="sai-campo-rotulo" htmlFor={idAyuda}>
          {label}{optional ? <small>· opcional</small> : null}
        </label>
      ) : null}

      <div
        className="sai-campo-caja"
        data-error={error ? 'si' : undefined}
        style={height ? { '--sai-campo-alto': `${height}px` } : undefined}
      >
        <input
          id={idAyuda}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          readOnly={!onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || help ? `${idAyuda}-nota` : undefined}
          {...rest}
        />
      </div>

      {error ? (
        <div id={`${idAyuda}-nota`} className="sai-campo-error">{error}</div>
      ) : help ? (
        <div id={`${idAyuda}-nota`} className="sai-campo-ayuda">{help}</div>
      ) : null}
    </div>
  );
}
