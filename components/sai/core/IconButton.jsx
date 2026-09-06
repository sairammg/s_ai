import React from 'react';
import { Icon } from './Icon.jsx';

/**
 * Botón circular de un solo glifo.
 *
 * Fase 2: los estilos bajaron a `app/estilos/componentes/boton-icono.css`. El
 * hover vivía en estado de React —así que no existía en un teléfono y se
 * quedaba pegado tras un toque— y dos de sus colores estaban escritos a mano
 * (#25292B y #D6DBDE), fuera de todo token y por tanto invisibles para el
 * modo nocturno.
 *
 * `label` sigue siendo obligatorio de hecho: un botón con solo un icono y sin
 * nombre accesible es un botón sin nombre para quien usa lector de pantalla.
 */
const GLIFO = { 56: 26, 44: 20, 40: 20, 38: 19, 34: 18 };

export function IconButton({ name, size = 40, variant = 'secundaria', label, className = '', style, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-variante={variant}
      className={`sai-boton-icono ${className}`.trim()}
      /* El tamaño es un valor dinámico, así que entra como variable CSS y no
         como declaración literal: es la única excepción que el sistema admite. */
      style={{ "--sai-tamano": `${size}px`, ...style }}
      {...rest}
    >
      <Icon name={name} size={GLIFO[size] ?? Math.round(size * 0.48)} color="currentColor" />
    </button>
  );
}
