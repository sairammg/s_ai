import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'

export interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta?: string
  icono?: ReactNode
  suave?: boolean
  ayuda?: string
}

export const Campo = forwardRef<HTMLInputElement, CampoProps>(function Campo(
  { etiqueta, icono, suave, ayuda, id, className = '', ...props }, ref
) {
  const idc = id ?? props.name
  const input = (
    <input
      ref={ref}
      id={idc}
      className={['sai-campo', suave && 'sai-campo--suave', className].filter(Boolean).join(' ')}
      {...props}
    />
  )
  return (
    <div>
      {etiqueta && <label className="sai-etiqueta" htmlFor={idc}>{etiqueta}</label>}
      {icono ? <div className="sai-campo-icono">{icono}{input}</div> : input}
      {ayuda && <p style={{ marginTop: 7, fontSize: 'var(--sai-txt-xs)', color: 'var(--sai-tinta-3)' }}>{ayuda}</p>}
    </div>
  )
})
