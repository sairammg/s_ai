'use client'
/* ─────────────────────────────────────────────────────────────
   Boton — ÚNICO componente que conserva el efecto motion anterior.
   El hover con motion se queda; lo nuevo es la forma y el color,
   más el reflejo especular que sigue al puntero (--gx/--gy).
   ───────────────────────────────────────────────────────────── */
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import { forwardRef, type PointerEvent } from 'react'

type Variante = 'primario' | 'linea' | 'fantasma' | 'vidrio'

export interface BotonProps extends Omit<HTMLMotionProps<'button'>, 'ref'> {
  variante?: Variante
  tamano?: 'md' | 'sm'
  bloque?: boolean
}

export const Boton = forwardRef<HTMLButtonElement, BotonProps>(function Boton(
  { variante = 'primario', tamano = 'md', bloque = false, className = '', onPointerMove, children, ...props },
  ref
) {
  const quieto = useReducedMotion()

  function seguirPuntero(e: PointerEvent<HTMLButtonElement>) {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`)
    el.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`)
    onPointerMove?.(e)
  }

  const clases = [
    'sai-boton',
    `sai-boton--${variante}`,
    tamano === 'sm' && 'sai-boton--sm',
    bloque && 'sai-boton--bloque',
    className,
  ].filter(Boolean).join(' ')

  return (
    <motion.button
      ref={ref}
      className={clases}
      onPointerMove={seguirPuntero}
      whileHover={quieto ? undefined : { y: -1 }}
      whileTap={quieto ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.6 }}
      {...props}
    >
      {children}
    </motion.button>
  )
})
