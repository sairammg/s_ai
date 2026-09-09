"use client";

import * as React from "react";
import { Button } from "@/components/sai";
import { guardarMeta } from "@/lib/agenda";
import { marcarGuiaVista } from "@/components/app/guia";
import type { Materia } from "@/lib/temario";
import { MINUTOS_DIAGNOSTICO } from "@/lib/plan";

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
 * ── LO QUE CAMBIÓ DESPUÉS, Y POR QUÉ ENTRAN DOS MÁS ───────────────────────
 *
 * El catálogo trae un alta de tres pantallas (05, 06, 07) que pregunta escuela,
 * año y para qué se usa. Dos de esas tres son literalmente las que este archivo
 * rechazó arriba, y la regla sigue en pie. Pero dos cosas cambiaron:
 *
 *   EL AÑO ya cambia algo: la cabecera de Perfil lo enseña —«Cuarto año»— y
 *   estaba vacía justamente porque no había dónde guardarlo. Ahora entra.
 *
 *   EL DIAGNÓSTICO existe. La pantalla 07 promete «sales con tus temas
 *   ordenados por urgencia y el plan de la semana ya armado», y hasta esta
 *   semana eso era mentira: no había diagnóstico cronometrado ni plan. Ahora
 *   las dos cosas son ciertas, así que ofrecerlo al final es la pregunta que
 *   más cambia de todas.
 *
 * SIGUEN FUERA la escuela —hay un solo temario, el de la UANL, así que la
 * respuesta no puede cambiar nada— y «¿para qué lo usas?», porque no hay
 * contenido de ENARM que ofrecer distinto. Sus columnas existen en la base y
 * nadie las escribe; el día que haya dos temarios, la pregunta se gana su
 * sitio sola.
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

/** Marca el arranque como hecho EN ESTE APARATO. Lo llama `aplicacion.tsx`
 *  cuando el servidor dice que el alumno ya se dio de alta en otro: así el
 *  atajo local queda al día y la próxima carga ni siquiera pregunta. */
export function marcarArranqueHecho() { marcarHecho(); }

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
    clave: "anio",
    pregunta: "¿En qué año vas?",
    /* Los SEIS sueltos y no agrupados en rangos, aunque tres tarjetas se leyeran
       más rápido: el año se enseña luego bajo tu nombre en Perfil, y guardar
       «3.º y 4.º» obligaría a elegir uno de los dos para pintarlo. Enseñarle a
       alguien de cuarto que va en tercero es peor que una tarjeta de más. */
    opciones: [
      { valor: "1", titulo: "Primer año", pie: "" },
      { valor: "2", titulo: "Segundo año", pie: "" },
      { valor: "3", titulo: "Tercer año", pie: "" },
      { valor: "4", titulo: "Cuarto año", pie: "" },
      { valor: "5", titulo: "Quinto año", pie: "" },
      { valor: "internado", titulo: "Internado", pie: "" },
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
  {
    /* La 07 del catálogo, con sus cifras de verdad. Va la ÚLTIMA porque es la
       única que abre otra pantalla: preguntarla antes dejaría el resto del
       cuestionario a medias detrás del diagnóstico. */
    clave: "diagnostico",
    pregunta: "¿Hacemos el diagnóstico?",
    opciones: [
      {
        valor: "si",
        titulo: `Sí, ${MINUTOS_DIAGNOSTICO} minutos`,
        pie: "Sales con tus temas ordenados por urgencia y el plan de la semana armado.",
      },
      { valor: "no", titulo: "Ahora no", pie: "Puedes hacerlo cuando quieras desde Diagnóstico." },
    ],
  },
];

export function Arranque({
  onListo,
}: {
  /** Lo elegido: con qué materia abrir, si toca la guía y si quiere el diagnóstico. */
  onListo: (r: { materia: Materia; verGuia: boolean; verDiagnostico: boolean }) => void;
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

    /* El año y el sello del alta van a la CUENTA, no al navegador: el año es
       quién eres y tiene que seguirte al celular. Se manda sin esperar —si
       falla, el alta no se repite y el año se puede poner en Perfil—. */
    void fetch("/api/perfil", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ anio: nuevas.anio, alta: true }),
    }).catch(() => {});

    marcarHecho();
    onListo({
      materia: (nuevas.materia as Materia) ?? "teoria",
      verGuia,
      verDiagnostico: nuevas.diagnostico === "si",
    });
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
        {/* El título de la pantalla es `.h-xl`; el peso medio y la interlínea
            del momento display van en `.sai-arranque-pregunta`, con su porqué. */}
        <h1 className="h-xl sai-arranque-pregunta">{p.pregunta}</h1>

        <div className="sai-arranque-opciones" data-corta={p.opciones.every((o) => !o.pie) ? "si" : undefined}>
          {p.opciones.map((o) => (
            <button
              key={o.valor}
              type="button"
              className="sai-arranque-opcion sai-tocable"
              onClick={() => elegir(o.valor)}
            >
              {/* Título de tarjeta: `.h-md` (regla 11). */}
              <span className="h-md sai-arranque-titulo">{o.titulo}</span>
              {/* Sin pie no se pinta la línea: un hueco vacío bajo el título
                  deja las tarjetas del año más altas de lo que necesitan. */}
              {o.pie && <span className="sai-arranque-pie">{o.pie}</span>}
            </button>
          ))}
        </div>

        {/* La salida es el botón de texto del sistema, no uno a medida. */}
        {paso > 0 && (
          <Button
            variant="texto"
            size="medio"
            className="sai-boton-quieto sai-arranque-atras"
            onClick={() => setPaso(paso - 1)}
          >
            Atrás
          </Button>
        )}
      </div>
    </div>
  );
}

