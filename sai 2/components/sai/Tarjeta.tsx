import type { HTMLAttributes, ReactNode } from 'react'

export interface TarjetaProps extends HTMLAttributes<HTMLDivElement> {
  variante?: 'crema' | 'lienzo' | 'acento'
  interactiva?: boolean
  children: ReactNode
}

export function Tarjeta({ variante = 'crema', interactiva, className = '', children, ...props }: TarjetaProps) {
  const clases = [
    'sai-tarjeta',
    variante === 'lienzo' && 'sai-tarjeta--lienzo',
    variante === 'acento' && 'sai-tarjeta--acento',
    interactiva && 'sai-tarjeta--interactiva',
    className,
  ].filter(Boolean).join(' ')
  return <div className={clases} {...props}>{children}</div>
}

export function Pastilla({ tono = 'neutro', children }:
  { tono?: 'neutro' | 'exito' | 'aviso' | 'error'; children: ReactNode }) {
  const c = tono === 'neutro' ? 'sai-pastilla' : `sai-pastilla sai-pastilla--${tono}`
  return <span className={c}>{children}</span>
}

export function Esfera({ tamano = 26 }: { tamano?: number }) {
  return <span className="sai-esfera" style={{ width: tamano, height: tamano }} aria-hidden />
}
