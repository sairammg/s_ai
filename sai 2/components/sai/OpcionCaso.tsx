'use client'
import type { ReactNode } from 'react'

export type EstadoOpcion = 'inactiva' | 'elegida' | 'correcta' | 'fallada'

export function OpcionCaso({ letra, estado = 'inactiva', veredicto, onClick, children }: {
  letra: string
  estado?: EstadoOpcion
  veredicto?: string
  onClick?: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="sai-opcion"
      data-estado={estado === 'inactiva' ? undefined : estado}
      onClick={onClick}
      aria-pressed={estado === 'elegida'}
    >
      <span className="sai-opcion__letra">{letra}</span>
      <span>{children}</span>
      {veredicto && (
        <span
          className="sai-opcion__veredicto"
          style={{ color: estado === 'correcta' ? 'var(--sai-exito-texto)' : 'var(--sai-error)' }}
        >
          {veredicto}
        </span>
      )}
    </button>
  )
}
