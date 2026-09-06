'use client';
import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Píldora de acción. Una principal por pantalla.
 * El botón nombra la acción: «Comprobar respuesta», nunca «Continuar».
 *
 * ── LO QUE TRAJO LA DIRECCIÓN NUEVA ───────────────────────────────────────
 * Dos cosas, y las dos del paquete de Sairam:
 *
 *   · EL HOVER CON MOTION. Es lo único que el `MIGRACION.md` pedía conservar
 *     explícitamente del sistema anterior: sube un píxel al pasar el cursor y
 *     se hunde al pulsar, con un muelle. Va con `whileHover`/`whileTap` de
 *     `motion/react` y NO con estado de React — que es como estaba antes de la
 *     Fase 2 y por lo que en un teléfono el hover se quedaba encendido tras un
 *     toque. `useReducedMotion` lo apaga entero.
 *
 *   · EL REFLEJO ESPECULAR que sigue al puntero. El componente solo escribe
 *     dos variables CSS con la posición relativa del cursor; el degradado lo
 *     pinta `boton.css`. Así no compite con motion, que mueve el botón entero.
 *
 * El API no se movió: mismas props, mismos nombres, mismo `.d.ts`. Las
 * cincuenta llamadas repartidas por la app siguen funcionando sin tocarlas.
 */
export function Button({
  variant = 'primaria',
  size = 'grande',
  ancho = 'auto',
  revelar = false,
  disabled = false,
  className = '',
  onPointerMove,
  children,
  ...rest
}) {
  const quieto = useReducedMotion();

  /* El reflejo necesita saber dónde está el cursor DENTRO del botón, y eso no
     se puede expresar en CSS: se escribe en el propio elemento para que la
     regla de `::before` lo lea. */
  function seguirPuntero(e) {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`);
    onPointerMove?.(e);
  }

  /* El relevo necesita la etiqueta DOS VECES en el documento, así que se
     resuelve aquí y no en CSS: `::after` con `content` solo sabe leer un
     atributo, nunca el contenido real, y se rompería con cualquier etiqueta
     que no sea texto plano. Por eso la condición es explícita — un botón con
     un icono dentro se queda sin efecto en vez de partirse. */
  const conRelevo = revelar && !disabled && typeof children === 'string';

  return (
    <motion.button
      type="button"
      disabled={disabled}
      data-variante={variant}
      data-tamano={size}
      data-ancho={ancho}
      data-relevo={conRelevo ? 'si' : undefined}
      className={`sai-boton ${className}`.trim()}
      onPointerMove={seguirPuntero}
      whileHover={quieto || disabled ? undefined : { y: -1 }}
      whileTap={quieto || disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.6 }}
      {...rest}
    >
      {conRelevo ? (
        <>
          <span className="sai-boton-quieta">{children}</span>
          <span className="sai-boton-entra" aria-hidden="true">
            {children}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2"
                 strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </>
      ) : (
        children
      )}
    </motion.button>
  );
}
