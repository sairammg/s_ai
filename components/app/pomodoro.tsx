"use client";

import * as React from "react";

/**
 * El pomodoro de la barra de estudio.
 *
 * ── Por qué el estado es una FECHA y no un contador ────────────────────────
 *
 * La forma obvia es guardar los segundos que faltan y restarle uno cada
 * segundo. Está mal por dos razones y las dos le pasan a un alumno real:
 *
 * 1. `setInterval` no garantiza un segundo. Si la pestaña pasa a segundo plano
 *    —y pasa, porque el alumno se va a leer el PDF— el navegador la estrangula
 *    a un tic por minuto. Un contador que resta uno por tic pierde minutos
 *    enteros y el pomodoro dura hora y media.
 * 2. Si recarga, se va todo.
 *
 * Aquí se guarda el INSTANTE en que termina. El intervalo solo pregunta qué
 * hora es y resta; puede dispararse cuando quiera y el número siempre está
 * bien. Y como el instante vive en `localStorage`, recargar no lo pierde.
 *
 * ── Por qué no pinta la hora en el primer render ───────────────────────────
 *
 * Leer `localStorage` o `Date` mientras se renderiza hace que el servidor y el
 * navegador pinten cosas distintas y React reemplace el árbol. Es el mismo
 * cuidado que ya tenía `reloj.tsx`: se monta en reposo y se corrige en el
 * efecto.
 */

const FOCO_MIN = 25;
const DESCANSO_MIN = 5;
const CLAVE = "sai_pomodoro";

type Fase = "foco" | "descanso";
type Guardado = { fin: number; fase: Fase };

function leerGuardado(): Guardado | null {
  try {
    const c = localStorage.getItem(CLAVE);
    if (!c) return null;
    const g = JSON.parse(c) as Guardado;
    // Un fin en el pasado es basura de una sesión vieja: si el alumno cerró la
    // laptop el martes, el jueves no le debe un pomodoro terminado.
    return typeof g?.fin === "number" && g.fin > Date.now() ? g : null;
  } catch {
    return null;
  }
}

function olvidar() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* modo privado: el pomodoro sigue corriendo, solo no sobrevive a un refresco */
  }
}

function mmss(ms: number) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function Pomodoro() {
  const [fin, setFin] = React.useState<number | null>(null);
  const [fase, setFase] = React.useState<Fase>("foco");
  const [ahora, setAhora] = React.useState(0);
  const [montado, setMontado] = React.useState(false);

  React.useEffect(() => {
    const g = leerGuardado();
    if (g) {
      setFin(g.fin);
      setFase(g.fase);
    }
    setAhora(Date.now());
    setMontado(true);
  }, []);

  // El intervalo solo corre cuando hay algo que contar. Uno permanente
  // despierta al navegador cada segundo para no cambiar nada.
  React.useEffect(() => {
    if (fin == null) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [fin]);

  const restante = fin == null ? 0 : fin - ahora;
  const corriendo = fin != null && restante > 0;

  // El cambio de fase va en un efecto y no en el render: cambiar estado
  // mientras se renderiza es lo que produce el bucle infinito clásico.
  React.useEffect(() => {
    if (fin == null || restante > 0) return;
    setFase((f) => (f === "foco" ? "descanso" : "foco"));
    setFin(null);
    olvidar();
  }, [fin, restante]);

  const minutos = fase === "foco" ? FOCO_MIN : DESCANSO_MIN;

  function arrancar() {
    const f = Date.now() + minutos * 60_000;
    setFin(f);
    setAhora(Date.now());
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ fin: f, fase }));
    } catch {
      /* ídem */
    }
  }

  function detener() {
    setFin(null);
    setFase("foco");
    olvidar();
  }

  return (
    // Misma estructura que los otros tramos de la barra —rótulo arriba, fila
    // de valor abajo— para que los cuatro rótulos compartan renglón.
    <>
      <div className="sai-eyebrow" style={{ textAlign: "right" }}>
        pomodoro · {fase}
      </div>
      <div className="sai-barra-valor" style={{ justifyContent: "flex-end" }}>
        {/* UN SOLO CONTROL, y no un marcador más un botón.
            Empezó siendo dos cosas —«25:00» al lado de «Iniciar»— y en un
            teléfono de 360 px la barra entera no cabía por catorce píxeles. La
            salida fácil era encoger el botón a 36, y es justo lo que hice
            primero: un objetivo táctil por debajo del mínimo de 44 que respeta
            toda la app, con un comentario mío afirmando que `.sai-tocable` lo
            compensaba. NO lo compensa — solo define transiciones y estados del
            cursor. Lo fui a leer porque el linter me lo marcó.
            El botón que arranca el cronómetro ES el cronómetro: se toca para
            empezar, se toca para detener, y mientras corre muestra lo que
            queda. Una cosa en vez de dos: 44 px de alto y sobra ancho. */}
        <button
          type="button"
          className="sai-tocable"
          onClick={corriendo ? detener : arrancar}
          aria-label={
            corriendo
              ? `Detener el pomodoro. Quedan ${mmss(restante)}`
              : `Iniciar ${fase} de ${minutos} minutos`
          }
          style={{
            minHeight: 44,
            // El ancho fijo evita que la barra dé un tirón al pasar de
            // «Iniciar» a «24:59»: las dos etiquetas caben en 96.
            minWidth: 96,
            padding: "0 20px",
            border: 0,
            borderRadius: "var(--sai-radio-pildora)",
            cursor: "pointer",
            fontFamily: "var(--sai-tipo-familia)",
            fontSize: "var(--sai-tipo-cuerpo-s)",
            fontVariantNumeric: "tabular-nums",
            // Detener no es la acción que avanza, así que sale de la tinta
            // plena y se calla — la misma regla que el resto de la app.
            // En reposo lleva el degradado del acento, igual que el resto de
            // acciones que avanzan. Corriendo se apaga a relleno: detener no
            // es la acción que avanza, y un botón que grita mientras el
            // cronómetro corre compite con lo que el alumno está estudiando.
            background: corriendo ? "var(--sai-color-relleno)" : "var(--sai-color-accion-relleno)",
            color: corriendo ? "var(--sai-color-texto-medio)" : "var(--sai-color-accion-texto)",
            transition: "background var(--sai-tiempo-hover) var(--sai-curva)",
          }}
        >
          {montado && corriendo ? mmss(restante) : "Iniciar"}
        </button>
      </div>
    </>
  );
}
