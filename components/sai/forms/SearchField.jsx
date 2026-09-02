import React from 'react';

/**
 * Buscador. Sin botón de buscar: el resultado se filtra mientras se escribe.
 *
 * El conteo vive DENTRO del campo. Si queda en cero, el vacío se dice debajo y
 * no aquí — un «0» dentro del campo se lee como parte de lo que escribiste.
 *
 * Fase 2: estilos a `componentes/campo.css`. La lupa estaba dibujada con dos
 * `<span>` y una sombra interior —un círculo y un palito girado 45°— porque no
 * había forma de meter un SVG sin tocar el paquete. Ahora es un SVG de verdad,
 * que además hereda `currentColor` y sigue al modo nocturno.
 */
export function SearchField({
  value = '', placeholder = 'Buscar', count, onChange, height, className = '', style, ...rest
}) {
  return (
    <div
      className={`sai-campo-caja ${className}`.trim()}
      style={height ? { '--sai-campo-alto': `${height}px`, ...style } : style}
    >
      <span className="sai-campo-lupa" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
          <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 14l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        readOnly={!onChange}
        {...rest}
      />
      {count != null ? <span className="sai-campo-cuenta">{count}</span> : null}
    </div>
  );
}
