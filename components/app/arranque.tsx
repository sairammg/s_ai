"use client";

import * as React from "react";
import { guardarMeta } from "@/lib/agenda";
import { marcarGuiaVista } from "@/components/app/guia";
import type { Materia } from "@/lib/temario";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL ARRANQUE — tres preguntas, una por pantalla
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── Qué sustituye, y por qué no es una pantalla más ───────────────────────
 *
 * Antes un alumno nuevo veía DOS pantallas seguidas —la bienvenida animada y
 * la guía de cuatro pasos— y llegaba al temario sin que la app supiera nada de
 * él. Dos minutos de lectura y cero configuración.
 *
 * Esto ocupa ese sitio y hace lo contrario: pregunta. Los mismos segundos, pero
 * al final la app ya sabe qué materia abrir, si hace falta explicarle nada y
 * cuánto piensa practicar al día.
 *
 * ── La regla que decide qué se pregunta ───────────────────────────────────
 *
 * CADA PREGUNTA TIENE QUE CAMBIAR ALGO REAL. Una que no cambia nada no es
 * configuración, es una encuesta — y una encuesta se contesta una vez y nadie
 * vuelve. Las tres que quedaron:
 *
 *   materia   ->  con cuál abre la app
 *   la guía   ->  se muestra o se marca vista y no vuelve a salir
 *   la meta   ->  el objetivo diario, que alimenta la racha y el panel
 *
 * Se quedaron fuera varias que sonaban bien y no cambiaban nada: «¿en qué
 * semestre vas?», «¿para qué parcial estudias?». La app no hace nada distinto
 * con esas respuestas, así que preguntarlas es cobrarle tiempo al alumno a
 * cambio de nada.
 *
 * ── Por qué una pregunta por pantalla ─────────────────────────────────────
 *
 * El encargo era «lo más limpia posible, no saturada». Tres preguntas juntas
 * caben, pero obligan a leerlas todas antes de contestar la primera. De una en
 * una, cada pantalla tiene una sola cosa que decidir y el aire hace el resto.
 */

const CLAVE = "sai_arranque_hecho";

/** ¿Toca preguntarle? Solo la primera vez, y nunca en el servidor. */
export function arranquePendiente(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(CLAVE) !== "1";
  } catch {
    // Modo privado: se prefiere NO preguntar antes que preguntar en cada
    // carga. Un cuestionario que reaparece es peor que uno que no salió.
    return false;
  }
}

function marcarHecho() {
  try {
    localStorage.setItem(CLAVE, "1");
  } catch {
    /* ídem */
  }
}

type Opcion = { valor: string; titulo: string; pie: string };

const PREGUNTAS: { clave: string; pregunta: string; opciones: Opcion[] }[] = [
  {
    clave: "materia",
    pregunta: "¿Qué quieres repasar primero?",
    opciones: [
      { valor: "teoria", titulo: "Farmacología", pie: "Los tres parciales de teoría, con casos clínicos." },
      { valor: "lab", titulo: "Laboratorio", pie: "Cálculo farmacéutico: diluciones, dosis, conversiones." },
    ],
  },
  {
    clave: "guia",
    pregunta: "¿Ya conoces la app?",
    opciones: [
      { valor: "no", titulo: "Enséñame", pie: "Cuatro pantallas y qué hace cada una. Treinta segundos." },
      { valor: "si", titulo: "Ya la conozco", pie: "Vamos directo al temario." },
    ],
  },
  {
    clave: "meta",
    pregunta: "¿Cuántos reactivos al día?",
    opciones: [
      { valor: "5", titulo: "5", pie: "Para no romper la racha en un día ocupado." },
      { valor: "10", titulo: "10", pie: "El ritmo que sostiene la mayoría." },
      { valor: "20", titulo: "20", pie: "Vas contra el reloj y lo sabes." },
    ],
  },
];

export function Arranque({
  onListo,
}: {
  /** Devuelve lo elegido: la materia con la que abrir y si hay que mostrar la guía. */
  onListo: (r: { materia: Materia; verGuia: boolean }) => void;
}) {
  const [paso, setPaso] = React.useState(0);
  const [resp, setResp] = React.useState<Record<string, string>>({});

  const p = PREGUNTAS[paso];

  function elegir(valor: string) {
    const nuevas = { ...resp, [p.clave]: valor };
    setResp(nuevas);

    if (paso < PREGUNTAS.length - 1) {
      setPaso(paso + 1);
      return;
    }

    // Última: se guarda todo y se sale. Se escribe AQUÍ y no en cada paso
    // porque quien abandone a media pregunta no debe quedarse con media
    // configuración aplicada.
    const meta = Number(nuevas.meta);
    if (Number.isFinite(meta) && meta > 0) guardarMeta(meta);

    const verGuia = nuevas.guia === "no";
    // Si dijo que ya la conoce, la guía se marca vista de verdad: si solo se
    // saltara ahora, volvería a salir en la siguiente carga.
    if (!verGuia) marcarGuiaVista();

    marcarHecho();
    onListo({ materia: (nuevas.materia as Materia) ?? "teoria", verGuia });
  }

  return (
    <div className="sai-arranque">

      {/* Los puntos: cuántas preguntas faltan. Tres puntos dicen «esto se
          acaba enseguida» mejor que cualquier frase, y ocupan nada. */}
      <div className="sai-arranque-puntos" aria-hidden>
        {PREGUNTAS.map((_, i) => (
          <span key={i} data-puesto={i <= paso ? "si" : undefined} />
        ))}
      </div>

      {/* `key` en la pregunta: al cambiar de paso el bloque se remonta y la
          entrada vuelve a correr. Sin él, React reutiliza los nodos y el texto
          cambia de golpe, sin transición. */}
      <div className="sai-arranque-caja" key={p.clave}>
        <h1 className="sai-arranque-pregunta">{p.pregunta}</h1>

        <div className="sai-arranque-opciones" role="group" aria-label={p.pregunta}>
          {p.opciones.map((o) => (
            <button
              key={o.valor}
              type="button"
              className="sai-arranque-opcion sai-tocable"
              onClick={() => elegir(o.valor)}
            >
              <span className="sai-arranque-titulo">{o.titulo}</span>
              <span className="sai-arranque-pie">{o.pie}</span>
            </button>
          ))}
        </div>

        {paso > 0 && (
          <button
            type="button"
            className="sai-arranque-atras sai-tocable"
            onClick={() => setPaso(paso - 1)}
          >
            Atrás
          </button>
        )}
      </div>
    </div>
  );
}

