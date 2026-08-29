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
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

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

const HOJA = `
.sai-arranque {
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 44px;
  padding: 44px 20px;
  box-sizing: border-box;
  background: var(--sai-color-superficie);
}

/* ── Los puntos ─────────────────────────────────────────────────────────── */
.sai-arranque-puntos { display: flex; gap: 8px; }
.sai-arranque-puntos span {
  width: 6px; height: 6px; border-radius: 999px;
  background: var(--sai-color-filo);
  transition: background var(--sai-tiempo-entrada) var(--sai-curva);
}
.sai-arranque-puntos span[data-puesto="si"] { background: var(--sai-color-tinta); }

/* ── La caja ────────────────────────────────────────────────────────────── */
.sai-arranque-caja { width: 100%; max-width: 620px; text-align: center; }
@media (prefers-reduced-motion: no-preference) {
  .sai-arranque-caja { animation: sai-arranque-entra var(--sai-tiempo-entrada) var(--sai-curva) both; }
}
@keyframes sai-arranque-entra {
  from { opacity: 0; transform: translateY(8px) }
  to   { opacity: 1; transform: none }
}

.sai-arranque-pregunta {
  margin: 0 0 44px;
  font-family: var(--sai-tipo-familia);
  font-size: clamp(30px, 5vw, 44px);
  /* Peso 500 e interlínea NEGATIVA, como el resto de titulares: el renglón
     mide menos que la letra y la frase se lee como un bloque. */
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
  color: var(--sai-color-tinta);
  text-wrap: balance;
}

/* ── Las opciones ───────────────────────────────────────────────────────── */
/* Auto-ajuste y no un número fijo de columnas: hay preguntas de dos opciones y
   una de tres, y con «repeat(2, …)» la de tres partía en dos filas desiguales. */
.sai-arranque-opciones {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: 12px;
}
.sai-arranque-opcion {
  display: flex;
  flex-direction: column;
  gap: 8px;
  /* Alto mínimo generoso: son la única cosa que hay que tocar en la pantalla,
     y el encargo era que no se viera saturada. */
  min-height: 132px;
  padding: 24px 20px;
  border: 0;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-papel);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  cursor: pointer;
  text-align: left;
  font-family: var(--sai-tipo-familia);
  transition:
    transform var(--sai-tiempo-hover) var(--sai-curva),
    box-shadow var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-arranque-opcion:hover {
    transform: translateY(-2px);
    box-shadow: 0 0 0 2px var(--sai-color-azul-600), var(--sai-sombra-2);
  }
}
.sai-arranque-opcion:active { transform: translateY(0) scale(.995); }

.sai-arranque-titulo {
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}
.sai-arranque-pie {
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

.sai-arranque-atras {
  margin-top: 32px;
  min-height: 44px;
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
@media (hover: hover) and (pointer: fine) {
  .sai-arranque-atras:hover { color: var(--sai-color-tinta); }
}

@media (prefers-reduced-motion: reduce) {
  .sai-arranque-caja, .sai-arranque-opcion, .sai-arranque-puntos span { animation: none; transition: none; }
  .sai-arranque-opcion:hover, .sai-arranque-opcion:active { transform: none; }
}
`;
