'use client'
/* Armazón: barra lateral oscura + barra superior clara + panel blanco.
   Envuelve cualquier pantalla; el contenido va como children. */
import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Esfera } from './Tarjeta'

export interface ItemNav { href: string; etiqueta: string; icono: ReactNode; cuenta?: number }

export function MarcoApp({ nav, rotulos = {}, barraSuperior, pie, children }: {
  nav: ItemNav[]
  rotulos?: Record<number, string>      // índice → rótulo de grupo
  barraSuperior?: ReactNode
  pie?: ReactNode
  children: ReactNode
}) {
  const ruta = usePathname()
  return (
    <div className="sai-app">
      <aside className="sai-lateral">
        <span className="sai-lateral__marca"><Esfera tamano={22} />s_ai</span>
        <nav className="sai-lateral__nav">
          {nav.map((it, i) => (
            <div key={it.href}>
              {rotulos[i] && <div className="sai-lateral__rotulo">{rotulos[i]}</div>}
              <Link href={it.href} legacyBehavior passHref>
                <button aria-current={ruta === it.href ? 'page' : undefined}>
                  {it.icono}{it.etiqueta}
                  {typeof it.cuenta === 'number' && <span className="sai-lateral__cuenta">{it.cuenta}</span>}
                </button>
              </Link>
            </div>
          ))}
        </nav>
        {pie && <div className="sai-lateral__pie">{pie}</div>}
      </aside>

      <main className="sai-principal">
        {barraSuperior && <div className="sai-barra">{barraSuperior}</div>}
        <div className="sai-panel">{children}</div>
      </main>
    </div>
  )
}
