"use client";

import * as React from "react";
import { Button } from "@/components/sai";

/**
 * EL RECORRIDO GUIADO.
 *
 * Sairam lo pidió así: «que introduzcas más fácil a la app, no sé si se pueda ir
 * señalando por pantallas congeladas cada botón». Eso es exactamente esto.
 *
 * ── Por qué, si ya había una guía ──────────────────────────────────────────
 *
 * La había, y sigue: `guia.tsx`, un modal que lo explica todo de una vez. Está
 * bien escrito y no sirve para lo mismo. Un alumno que abre la app por primera
 * vez a las once de la noche no lee seis párrafos; mira la pantalla y no sabe
 * qué es cada icono del riel. La guía RESPONDE preguntas, pero solo si ya
 * sabes cuáles hacer.
 *
 * El recorrido hace lo otro: apaga la pantalla, enciende UN control, y dice qué
 * hace en una frase. Después el siguiente. Cuando termina, el alumno no ha
 * aprendido la app — ha aprendido dónde está cada cosa, que es lo único que
 * hace falta para empezar.
 *
 * Las dos conviven: el recorrido orienta y termina ofreciendo el modal, que
 * explica. Y el modal sigue estando en Cuenta para releerlo.
 *
 * ── El foco no es un dibujo ────────────────────────────────────────────────
 *
 * El agujero se hace con una sombra enorme —`box-shadow: 0 0 0 9999px`— sobre
 * un rectángulo colocado encima del control REAL, medido en cada paso. No es
 * una captura ni una copia: si el botón se mueve, cambia de tamaño o no existe
 * en este ancho, el foco se entera. Por eso los pasos cuyo control no está
 * visible SE SALTAN en vez de señalar un hueco: en el teléfono el riel no
 * existe —manda la barra de abajo— y en escritorio es al revés.
 */

const CLAVE_VISTO = "sai-recorrido-visto";

export function recorridoPendiente(): boolean {
  try {
    return localStorage.getItem(CLAVE_VISTO) !== "1";
  } catch {
    // Sin almacenamiento —modo privado, permisos— es mejor no enseñarlo que
    // enseñarlo en cada carga.
    return false;
  }
}

export function marcarRecorridoVisto() {
  try {
    localStorage.setItem(CLAVE_VISTO, "1");
  } catch {}
}

type Parada = {
  /** Se prueban en orden y gana el primero VISIBLE. El riel y la barra móvil
   *  usan el mismo `aria-label`, así que uno de los dos siempre sobra. */
  donde: string[];
  titulo: string;
  texto: string;
};

/*
 * LAS PARADAS.
 *
 * Las ocho apuntaban a `[aria-label="…"]`, y NINGUNA encontraba su botón.
 * Cuatro porque la zona ya no existe —Temario, Práctica, Flashcards,
 * Calendario—, y las otras cuatro por un motivo peor: el riel dejó de poner
 * `aria-label` cuando pasó de iconos sueltos a etiquetas escritas. Con el
 * texto delante el atributo sobraba, se quitó, y nadie miró quién lo usaba.
 *
 * Comprobado en el código: los botones del riel llevan `title={z}` y un
 * `<span>` con el nombre; `aria-label` no aparece en ninguno. Los de la barra
 * del teléfono, tampoco.
 *
 * El efecto no era un error sino silencio. `buscarVisible` filtra las paradas
 * cuyo elemento no está —para eso se escribió, porque el riel desaparece bajo
 * 900 px—, así que las ocho se caían, `paradas` quedaba vacío y la línea 232
 * hace `if (!abierto || !parada) return null`. El alumno pedía el recorrido y
 * no ocurría nada. Ni tarjeta, ni aviso, ni consola.
 *
 * Ahora el ancla es `data-zona`, puesta en `marco.tsx` sobre el riel Y sobre
 * la barra inferior. No depende de cómo se rotule el botón, y al escribirse
 * desde el mismo `LISTA_ZONAS` que dibuja la navegación, una zona que se borre
 * se lleva su parada por delante en vez de dejarla apuntando al vacío.
 *
 * Los dos selectores por parada son a propósito: el primero es el riel, el
 * segundo la barra del teléfono. `buscarVisible` se queda con el que esté
 * dibujado a ese ancho.
 */
const PARADAS: Parada[] = [
  {
    donde: ['.sai-riel-destino[data-zona="Casos"]', '.sai-movil-destino[data-zona="Casos"]'],
    titulo: "Casos",
    texto:
      "El banco. Casos clínicos con incisos, y al responder viene el desglose: por qué la correcta lo es y por qué cada distractor no.",
  },
  {
    donde: ['.sai-riel-destino[data-zona="Tutor"]', '.sai-movil-destino[data-zona="Tutor"]'],
    titulo: "Tutor",
    texto:
      "Cuando algo no cuadra, se lo preguntas. Tiene delante la explicación del banco, así que reformula en vez de inventar.",
  },
  {
    donde: ['.sai-riel-destino[data-zona="Diagnóstico"]', '.sai-movil-destino[data-zona="Diagnóstico"]'],
    titulo: "Diagnóstico",
    texto:
      "Veinte reactivos cronometrados que miden tus temas. No te dice si acertaste hasta el final: es una medición, no una práctica.",
  },
  {
    donde: ['.sai-riel-destino[data-zona="Plan semanal"]', '.sai-movil-destino[data-zona="Plan semanal"]'],
    titulo: "Plan semanal",
    texto:
      "Qué te toca hoy. Lo arma tu diagnóstico, y lo que fallas vuelve a caer a los dos y a los siete días.",
  },
  {
    donde: ['.sai-riel-destino[data-zona="Lo fallado"]', '.sai-movil-destino[data-zona="Lo fallado"]'],
    titulo: "Lo fallado",
    texto:
      "La cola de lo que no te salió. Se vacía sola: un caso sale de aquí cuando lo vuelves a acertar.",
  },
  {
    donde: ['.sai-riel-destino[data-zona="Progreso"]', '.sai-movil-destino[data-zona="Progreso"]'],
    titulo: "Progreso",
    texto:
      "Tu dominio real y qué temas traes débiles. Los que más pesan en el examen cuentan ×1.6.",
  },
  {
    donde: ['.sai-riel-destino[data-zona="Juegos"]', '.sai-movil-destino[data-zona="Juegos"]'],
    titulo: "Juegos",
    texto:
      "Rondas cortas con tus propios temas. Cuentan para tu dominio igual que todo lo demás.",
  },
  {
    /* `.sai-riel-cuenta` y `.sai-movil-cuenta` NO valen aquí: las dos clases
       existen en el CSS y ninguna está puesta en el marcado. Habría cambiado
       una parada muerta por otra. El botón real del riel es el que dice
       «Ajustes», y en el teléfono el avatar de la barra, que está siempre. */
    donde: ['.sai-riel-destino[data-zona="Cuenta"]', '.avatar[aria-label="Tu cuenta"]'],
    titulo: "Cuenta",
    texto:
      "Tu plan y tu acceso. Aquí se canjea el código que desbloquea el banco completo.",
  },
];

/** El primer elemento de la lista que exista Y se esté dibujando. */
function buscarVisible(selectores: string[]): HTMLElement | null {
  for (const sel of selectores) {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      // `offsetParent` es nulo si el elemento o un antepasado tiene
      // «display: none». Es justo el caso del riel en el teléfono.
      if (el.offsetParent !== null) return el;
    }
  }
  return null;
}

type Marco = { top: number; left: number; ancho: number; alto: number };

export function Recorrido({
  abierto,
  onCerrar,
  onVerDetalle,
}: {
  abierto: boolean;
  onCerrar: () => void;
  /** Al terminar se ofrece la guía escrita, que es la que explica de verdad. */
  onVerDetalle?: () => void;
}) {
  const [i, setI] = React.useState(0);
  const [marco, setMarco] = React.useState<Marco | null>(null);
  const tarjeta = React.useRef<HTMLDivElement>(null);

  /* Las paradas cuyo control existe en ESTE ancho. Se recalcula al abrir y al
     cambiar el tamaño: el riel aparece y desaparece en los 900 px. */
  const [paradas, setParadas] = React.useState<Parada[]>([]);

  React.useEffect(() => {
    if (!abierto) return;
    const recalcular = () => setParadas(PARADAS.filter((p) => buscarVisible(p.donde)));
    recalcular();
    window.addEventListener("resize", recalcular);
    return () => window.removeEventListener("resize", recalcular);
  }, [abierto]);

  React.useEffect(() => {
    if (abierto) setI(0);
  }, [abierto]);

  const parada = paradas[i];

  /* La medida del control, en cada paso y ante cualquier movimiento. Un
     recorrido que dibuja el foco una vez y no vuelve a mirar acaba señalando
     el sitio donde ESTABA el botón. */
  React.useEffect(() => {
    if (!abierto || !parada) return;
    const medir = () => {
      const el = buscarVisible(parada.donde);
      if (!el) return setMarco(null);
      const r = el.getBoundingClientRect();
      setMarco({ top: r.top, left: r.left, ancho: r.width, alto: r.height });
    };
    medir();
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    const t = setInterval(medir, 400);
    return () => {
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
      clearInterval(t);
    };
  }, [abierto, parada]);

  /* Escape sale. Es lo primero que prueba quien ya conoce la app. */
  React.useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") terminar();
      else if (e.key === "ArrowRight" || e.key === "Enter") avanzar();
      else if (e.key === "ArrowLeft") setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  React.useEffect(() => {
    if (abierto) tarjeta.current?.focus();
  }, [abierto, i]);

  function terminar() {
    marcarRecorridoVisto();
    onCerrar();
  }

  function avanzar() {
    if (i + 1 < paradas.length) setI(i + 1);
    else terminar();
  }

  /*
   * SE DIBUJA EN EL «BODY», Y ESO NO ES UN DETALLE DE MONTAJE.
   *
   * `<Recorrido>` se pasa como hijo de `<Marco>`, así que React lo colocaba
   * dentro de `.sai-contenido` — y ahí su `z-index: 60` NO compite contra el
   * riel (25) ni contra el encabezado (20): esos viven en el contexto de
   * apilamiento de arriba, y `.sai-contenido` crea el suyo propio con la
   * animación de cruce entre zonas.
   *
   * El resultado se ve en la captura de Sairam y se reprodujo aquí: la tarjeta
   * parecía cortada por la izquierda —en realidad estaba DEBAJO del riel— y el
   * velo no atenuaba ni la barra de arriba ni los propios botones que el
   * recorrido está señalando. Un foco que no puede pintar por encima de lo que
   * señala no señala nada.
   *
   * Medir no lo cazaba: la tarjeta estaba en x=12, ancho 300, dentro de la
   * ventana. La geometría era correcta y el orden de pintado no. Eso solo lo
   * enseña una captura.
   *
   * La salida no es un portal —eso pedía `@types/react-dom`, una dependencia
   * nueva para mover un div— sino montarlo DONDE CORRESPONDE: fuera de
   * `<Marco>`, hermano suyo y no hijo. Ahí no hay ningún contexto de
   * apilamiento por encima y el `z-index` vuelve a significar lo que dice.
   */
  if (!abierto || !parada) return null;

  const ultimo = i + 1 >= paradas.length;

  /*
   * DÓNDE VA LA TARJETA.
   *
   * Debajo del control si cabe, y encima si no. En el teléfono el riel no
   * existe y los destinos viven en la barra INFERIOR, así que casi siempre
   * toca arriba; en escritorio el riel está a la izquierda y casi siempre
   * cabe debajo. Se decide con la medida, no con el ancho de pantalla: hay
   * controles arriba —Farmadle— y abajo —la barra móvil— en las dos.
   */
  const ANCHO = 300;
  const HUECO = 14;
  const abajo = marco ? marco.top + marco.alto + HUECO : 0;
  const cabeDebajo = marco ? abajo + 190 < window.innerHeight : true;

  const estiloTarjeta: React.CSSProperties = marco
    ? {
        top: cabeDebajo ? abajo : undefined,
        bottom: cabeDebajo ? undefined : window.innerHeight - marco.top + HUECO,
        // Centrada sobre el control, pero sin salirse por ningún lado.
        left: Math.max(
          12,
          Math.min(
            marco.left + marco.ancho / 2 - ANCHO / 2,
            window.innerWidth - ANCHO - 12
          )
        ),
        width: ANCHO,
      }
    : { top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: ANCHO };

  return (
    <>

      <div className="sai-tour" role="dialog" aria-modal="true" aria-label="Recorrido por la app">
        {/* El velo con su agujero. `pointer-events: none` para que el foco no
            capture toques: lo que bloquea es la capa de abajo. */}
        <div className="sai-tour-tapa" onClick={terminar} />
        {marco && (
          <div
            className="sai-tour-foco"
            style={{
              top: marco.top - 6,
              left: marco.left - 6,
              width: marco.ancho + 12,
              height: marco.alto + 12,
            }}
          />
        )}

        <div
          className="sai-tour-tarjeta"
          style={estiloTarjeta}
          ref={tarjeta}
          tabIndex={-1}
          aria-live="polite"
        >
          {/* El contador es el rótulo de la tarjeta y el título es `.h-lg`:
              el mismo vocabulario que el resto de la app (regla 11). */}
          <div className="sai-eyebrow sai-tour-cuenta">
            Paso {i + 1} de {paradas.length}
          </div>
          <h2 className="h-lg sai-tour-titulo">{parada.titulo}</h2>
          <p className="sai-tour-texto">{parada.texto}</p>

          {/* La salida es el botón de texto del sistema; la que avanza, la
              primaria de la familia `.btn`. Eran tres botones a medida con
              su propio alto (40) y su propio foco en sombra. */}
          <div className="sai-tour-botones">
            <Button variant="texto" size="chico" className="sai-boton-quieto" onClick={terminar}>
              {ultimo ? "Cerrar" : "Saltar"}
            </Button>
            <button type="button" className="btn btn-dark sai-tour-seguir" onClick={avanzar}>
              {ultimo ? "Listo" : "Siguiente"}
            </button>
          </div>

          {ultimo && onVerDetalle && (
            <button
              type="button"
              className="btn btn-line btn-bloque sai-tour-detalle"
              onClick={() => {
                marcarRecorridoVisto();
                onCerrar();
                onVerDetalle();
              }}
            >
              Ver la explicación completa
            </button>
          )}
        </div>
      </div>
    </>
  );
}

