import React from 'react';
import { Icon } from './Icon.jsx';

/**
 * Los chips FILTRAN, no reportan estado. Lo que reporta estado es `Badge`.
 *
 * ── QUÉ CAMBIÓ EN LA FASE 2 ───────────────────────────────────────────────
 * Los estilos bajaron a `app/estilos/componentes/chip.css`, y de paso:
 *
 *  · El tamaño era 13.5 px. Un decimal fuera de escala, y era el origen de los
 *    «13.5 px» que se veían medidos en el DOM. Ahora usa `cuerpo-s`, 14.
 *  · Era un `<span>` con `onClick`. Sin `tabindex`, sin `role`, sin respuesta
 *    a Enter y sin anillo de foco: quien navegaba con teclado no podía filtrar.
 *    Ahora, si es interactivo, se dibuja como `<button>` de verdad; si no,
 *    sigue siendo un `<span>` para no meter un botón donde no hay acción.
 *  · `onClick` ya está en el contrato. El `.d.ts` no lo declaraba aunque el
 *    componente lo propagara, que es justo lo que obligaba a componer encima.
 */
export function Chip({
  active = false,
  disabled = false,
  multiple = false,
  onRemove,
  onClick,
  className = '',
  children,
  ...rest
}) {
  const interactivo = Boolean(onClick) && !disabled;
  const Elemento = interactivo ? 'button' : 'span';

  return (
    <Elemento
      {...(interactivo ? { type: 'button', onClick, 'aria-pressed': active } : {})}
      data-puesto={active ? 'si' : undefined}
      data-multiple={multiple ? 'si' : undefined}
      data-apagado={disabled ? 'si' : undefined}
      className={`sai-chip ${className}`.trim()}
      {...rest}
    >
      {children}
      {multiple && active ? <Icon name="correcto" size={15} color="currentColor" /> : null}
      {onRemove ? (
        <button type="button" className="sai-chip-quitar" aria-label="Quitar" onClick={onRemove}>
          ✕
        </button>
      ) : null}
    </Elemento>
  );
}
