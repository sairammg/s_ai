"use client";

import * as React from "react";
import { claveDia } from "@/lib/agenda";
import { leerDias, cargarProgreso, AVISO_PROGRESO } from "@/lib/progreso";

/**
 * LA FRANJA · reloj, frase del minuto y mini calendario.
 * Portada de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * Vive dentro del inicio del Tutor y desaparece en cuanto hay conversación:
 * `.stage.chatting .strip { display: none }`. Es lo que sustituye al panel
 * lateral de 320 px que la app tenía antes — la misma información, pero solo
 * mientras no estorba.
 *
 * Los puntos verdes del calendario NO son de ejemplo: salen de `leerDias()`,
 * el registro de días con práctica que ya guardaba la app.
 */

/* Las doce del prototipo, literales. El índice sale del minuto del día, así
   que la frase cambia sola cada minuto, no se repite dos veces seguidas y
   avanza de forma predecible — no es aleatoria. */
const FRASES = [
  "Once minutos hoy valen más que tres horas el domingo.",
  "Lo que fallas es justo la parte que sí está aprendiendo.",
  "No releas la nota: intenta responder primero, aunque falles.",
  "El dato que recuerdas con esfuerzo es el que se queda.",
  "Estudiar poco y seguido le gana a estudiar mucho y tarde.",
  "Si te salió automático, eso ya no era repaso.",
  "Un caso bien entendido vale más que veinte leídos.",
  "La racha no es adorno: es la única variable que controlas.",
  "Pregunta lo que no te cuadre ahora, no en el examen.",
  "Cerrar una duda hoy te ahorra media hora en noviembre.",
  "El examen mide primeros intentos, no relecturas.",
  "Nadie llega sabiéndolo: llegan habiéndolo repetido.",
];

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
               "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function Franja() {
  /* `null` hasta que monta en el cliente: pintar la hora en el servidor da un
     desajuste de hidratación garantizado, porque el reloj del servidor y el
     del alumno nunca marcan el mismo segundo. */
  const [ahora, setAhora] = React.useState<Date | null>(null);
  const [mes, setMes] = React.useState<{ y: number; m: number } | null>(null);
  const [saliendo, setSaliendo] = React.useState(false);
  const [frase, setFrase] = React.useState(FRASES[0]);
  const [dias, setDias] = React.useState<Record<string, { intentos: number }>>({});

  React.useEffect(() => {
    const t = new Date();
    setAhora(t);
    setMes({ y: t.getFullYear(), m: t.getMonth() });
    const id = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  React.useEffect(() => {
    cargarProgreso().then(() => setDias(leerDias())).catch(() => setDias(leerDias()));
    const alCambiar = () => setDias(leerDias());
    window.addEventListener(AVISO_PROGRESO, alCambiar);
    return () => window.removeEventListener(AVISO_PROGRESO, alCambiar);
  }, []);

  const minuto = ahora ? ahora.getHours() * 60 + ahora.getMinutes() : 0;
  React.useEffect(() => {
    if (!ahora) return;
    const siguiente = FRASES[minuto % FRASES.length];
    if (siguiente === frase) return;
    // Sale primero, entra después: el cambio se lee, no aparece de golpe.
    setSaliendo(true);
    const id = setTimeout(() => { setFrase(siguiente); setSaliendo(false); }, 500);
    return () => clearTimeout(id);
  }, [minuto]); // eslint-disable-line react-hooks/exhaustive-deps

  const celdas = React.useMemo(() => {
    if (!mes || !ahora) return [];
    const primero = new Date(mes.y, mes.m, 1);
    const inicio = (primero.getDay() + 6) % 7;          // semana de lunes a domingo
    const total = new Date(mes.y, mes.m + 1, 0).getDate();
    const hoy = claveDia(ahora);
    const out: { d: number | null; hoy: boolean; hecho: boolean }[] = [];
    for (let i = 0; i < inicio; i++) out.push({ d: null, hoy: false, hecho: false });
    for (let d = 1; d <= total; d++) {
      const clave = claveDia(new Date(mes.y, mes.m, d));
      out.push({ d, hoy: clave === hoy, hecho: (dias[clave]?.intentos ?? 0) > 0 });
    }
    return out;
  }, [mes, ahora, dias]);

  /* Hueco de la misma altura mientras no hay hora: sin él la franja aparece de
     golpe y empuja los mosaicos hacia abajo al hidratar. */
  if (!ahora || !mes) return <div className="strip franja-hueco" aria-hidden />;

  const hh = String(ahora.getHours()).padStart(2, "0");
  const mm = String(ahora.getMinutes()).padStart(2, "0");
  const ss = String(ahora.getSeconds()).padStart(2, "0");

  return (
    <div className="strip">
      <div className="clock">
        {/* La hora se lee de un vistazo; los segundos no hacen falta que un
            lector de pantalla los cante cada segundo. */}
        <div className="t">{hh}:{mm}<small aria-hidden>{ss}</small></div>
        <div className="d">
          {DIAS[ahora.getDay()]} {ahora.getDate()} de {MESES[ahora.getMonth()]}
        </div>
      </div>

      <div className="phrase">
        <div className="k"><i aria-hidden />Para este minuto</div>
        <p className={`q${saliendo ? " out" : ""}`}>{frase}</p>
      </div>

      <div className="cal">
        <div className="cal-head">
          <span className="m">{MESES[mes.m]} {mes.y}</span>
          <span className="nav-b">
            <button type="button" aria-label="Mes anterior"
              onClick={() => setMes((v) => v && (v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 }))}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 6-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label="Mes siguiente"
              onClick={() => setMes((v) => v && (v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 }))}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </span>
        </div>
        <div className="cal-grid">
          {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
            <span key={`wd${i}`} className="wd">{d}</span>
          ))}
          {celdas.map((c, i) => (
            <span key={i} className={[c.d === null && "off", c.hoy && "today", c.hecho && "did"]
              .filter(Boolean).join(" ")}>
              {c.d ?? "·"}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
