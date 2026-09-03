'use client'
/* Reloj, frase del minuto y mini calendario.
   La frase no es aleatoria: el índice sale de la hora, así no se
   repite dos veces seguidas y avanza de forma predecible. */
import { useEffect, useMemo, useState } from 'react'

const FRASES = [
  'Once minutos hoy valen más que tres horas el domingo.',
  'Lo que fallas es justo la parte que sí está aprendiendo.',
  'No releas la nota: intenta responder primero, aunque falles.',
  'El dato que recuerdas con esfuerzo es el que se queda.',
  'Estudiar poco y seguido le gana a estudiar mucho y tarde.',
  'Si te salió automático, eso ya no era repaso.',
  'Un caso bien entendido vale más que veinte leídos.',
  'La racha no es adorno: es la única variable que controlas.',
  'Pregunta lo que no te cuadre ahora, no en el examen.',
  'Cerrar una duda hoy te ahorra media hora en noviembre.',
  'El examen mide primeros intentos, no relecturas.',
  'Nadie llega sabiéndolo: llegan habiéndolo repetido.',
]
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado']
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']

export function FranjaSuperior({ diasConSesion = [] }: { diasConSesion?: number[] }) {
  const [ahora, setAhora] = useState<Date | null>(null)
  const [saliendo, setSaliendo] = useState(false)
  const [frase, setFrase] = useState(FRASES[0])
  const [mes, setMes] = useState<{ y: number; m: number } | null>(null)

  useEffect(() => {
    const t = new Date()
    setAhora(t)
    setMes({ y: t.getFullYear(), m: t.getMonth() })
    const id = setInterval(() => setAhora(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const minuto = ahora ? ahora.getHours() * 60 + ahora.getMinutes() : 0
  useEffect(() => {
    if (!ahora) return
    const siguiente = FRASES[minuto % FRASES.length]
    if (siguiente === frase) return
    setSaliendo(true)
    const id = setTimeout(() => { setFrase(siguiente); setSaliendo(false) }, 500)
    return () => clearTimeout(id)
  }, [minuto]) // eslint-disable-line react-hooks/exhaustive-deps

  const dias = useMemo(() => {
    if (!mes || !ahora) return []
    const primero = new Date(mes.y, mes.m, 1)
    const inicio = (primero.getDay() + 6) % 7          // semana de lunes a domingo
    const total = new Date(mes.y, mes.m + 1, 0).getDate()
    const esEsteMes = mes.y === ahora.getFullYear() && mes.m === ahora.getMonth()
    const celdas: { d: number | null; hoy: boolean; sesion: boolean }[] = []
    for (let i = 0; i < inicio; i++) celdas.push({ d: null, hoy: false, sesion: false })
    for (let d = 1; d <= total; d++)
      celdas.push({ d, hoy: esEsteMes && d === ahora.getDate(), sesion: diasConSesion.includes(d) })
    return celdas
  }, [mes, ahora, diasConSesion])

  if (!ahora || !mes) return <div className="sai-franja" aria-hidden style={{ minHeight: 148 }} />

  const hh = String(ahora.getHours()).padStart(2, '0')
  const mm = String(ahora.getMinutes()).padStart(2, '0')
  const ss = String(ahora.getSeconds()).padStart(2, '0')

  return (
    <div className="sai-franja">
      <div>
        <div className="sai-reloj__hora">{hh}:{mm}<small>{ss}</small></div>
        <div className="sai-reloj__fecha">
          {DIAS[ahora.getDay()]} {ahora.getDate()} de {MESES[ahora.getMonth()]}
        </div>
      </div>

      <div>
        <div className="sai-frase__rotulo"><i />Para este minuto</div>
        <p className="sai-frase__texto" data-saliendo={saliendo}>{frase}</p>
      </div>

      <div className="sai-cal">
        <div className="sai-cal__cabeza">
          <span className="sai-cal__mes">{MESES[mes.m]} {mes.y}</span>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 2 }}>
            <button className="sai-icono-boton" style={{ width: 24, height: 24 }} aria-label="Mes anterior"
              onClick={() => setMes(v => v && (v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 }))}>‹</button>
            <button className="sai-icono-boton" style={{ width: 24, height: 24 }} aria-label="Mes siguiente"
              onClick={() => setMes(v => v && (v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 }))}>›</button>
          </span>
        </div>
        <div className="sai-cal__rejilla">
          {['L','M','M','J','V','S','D'].map((d, i) => <span key={i} className="dia-semana">{d}</span>)}
          {dias.map((c, i) => (
            <span key={i} className={[c.d === null && 'fuera', c.hoy && 'hoy', c.sesion && 'con-sesion'].filter(Boolean).join(' ')}>
              {c.d ?? '·'}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
