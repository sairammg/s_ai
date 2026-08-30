"use client";

import * as React from "react";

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

const PARADAS: Parada[] = [
  {
    donde: ['[aria-label="Temario"]'],
    titulo: "Temario",
    texto:
      "Aquí empieza todo: los temas del parcial, con cuánto llevas dominado de cada uno. Eliges uno y practicas.",
  },
  {
    donde: ['[aria-label="Práctica"]'],
    titulo: "Práctica",
    texto:
      "Los reactivos. Escribes el fármaco de una viñeta o eliges entre incisos; en Lab son casos de cálculo.",
  },
  {
    donde: ['[aria-label="Tutor"]'],
    titulo: "Tutor",
    texto:
      "Cuando algo no cuadra, se lo preguntas. Tiene delante la explicación del banco, así que reformula en vez de inventar.",
  },
  {
    donde: ['[aria-label="Flashcards"]'],
    titulo: "Flashcards",
    texto:
      "Mazos por tema para repasar de memoria. Cuentan para tu racha, no para tu dominio: eso lo decide lo que resuelves.",
  },
  {
    donde: ['[aria-label="Calendario"]'],
    titulo: "Calendario",
    texto:
      "Cuánto falta y cómo repartirlo. Puedes apuntar tus entregas y tus días libres.",
  },
  {
    donde: ['[aria-label="Progreso"]'],
    titulo: "Progreso",
    texto:
      "Tu dominio real y qué temas traes débiles. Los que más pesan en el examen cuentan ×1.6.",
  },
  {
    donde: [".sai-barra-juego button", ".sai-barra-boton"],
    titulo: "Farmadle",
    texto:
      "El juego del día. Se abre una pista, escribes el fármaco; si no atinas, se abre la siguiente.",
  },
  {
    donde: ['[aria-label="Cuenta y ajustes"]'],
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
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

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
          <div className="sai-tour-cuenta">
            Paso {i + 1} de {paradas.length}
          </div>
          <h2 className="sai-tour-titulo">{parada.titulo}</h2>
          <p className="sai-tour-texto">{parada.texto}</p>

          <div className="sai-tour-botones">
            <button type="button" className="sai-tour-saltar" onClick={terminar}>
              {ultimo ? "Cerrar" : "Saltar"}
            </button>
            <button type="button" className="sai-tour-seguir" onClick={avanzar}>
              {ultimo ? "Listo" : "Siguiente"}
            </button>
          </div>

          {ultimo && onVerDetalle && (
            <button
              type="button"
              className="sai-tour-detalle"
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

const HOJA = `
.sai-tour {
  position: fixed;
  inset: 0;
  z-index: 60;
  font-family: var(--sai-tipo-familia);
}

/* La capa que bloquea. Va SEPARADA del foco porque el foco lleva una sombra de
   9999px y, si capturara toques, el recorrido entero sería un botón. */
.sai-tour-tapa { position: absolute; inset: 0; }

/* EL AGUJERO. Un rectángulo transparente con una sombra enorme alrededor: lo
   que se ve iluminado es el control de verdad, no una copia suya. */
.sai-tour-foco {
  position: fixed;
  border-radius: 16px;
  box-shadow: 0 0 0 9999px rgba(6, 12, 11, .66);
  outline: 2px solid var(--sai-degradado-accion);
  outline-offset: 2px;
  pointer-events: none;
  /*
   * SIN TRANSICIÓN, Y NO POR GUSTO.
   *
   * La tenía sobre «top/left/width/height» y el foco se quedaba clavado en el
   * paso anterior. Medido: estilo en línea «top: 162px», valor computado
   * «top: 6px» — el del paso de antes. La tarjeta, que no llevaba transición,
   * sí se colocaba bien, y eso es lo que señaló a la culpable.
   *
   * Aparte del fallo, animar esas cuatro propiedades obliga al navegador a
   * recalcular el maquetado en cada cuadro, y aquí encima de una sombra de
   * 9999 px. Un foco que salta de un control al siguiente es lo que hace este
   * patrón en todas partes: lo que tiene que quedar claro es DÓNDE está, no
   * cómo llegó.
   */
}

.sai-tour-tarjeta {
  position: fixed;
  background: var(--sai-color-papel);
  border-radius: var(--sai-radio-card);
  box-shadow: var(--sai-sombra-3);
  padding: var(--sai-espacio-4);
  box-sizing: border-box;
  outline: none;
}

.sai-tour-cuenta {
  font-size: var(--sai-tipo-eyebrow);
  letter-spacing: .08em;
  text-transform: uppercase;
  color: var(--sai-color-apagado-claro);
  font-variant-numeric: tabular-nums;
}
.sai-tour-titulo {
  margin: 6px 0 0;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}
.sai-tour-texto {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-texto-medio);
}

.sai-tour-botones {
  margin-top: var(--sai-espacio-4);
  display: flex;
  align-items: center;
  gap: var(--sai-espacio-3);
}
.sai-tour-saltar {
  border: 0;
  background: none;
  padding: 0;
  font-family: inherit;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
/* La lima solo rellena —contra blanco da 1.25:1— y encima va la tinta oscura
   del sistema, medida a 10.96:1. */
.sai-tour-seguir {
  margin-left: auto;
  min-height: 40px;
  padding: 0 var(--sai-espacio-4);
  border: 0;
  border-radius: var(--sai-radio-pildora);
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
  font-family: inherit;
  font-size: var(--sai-tipo-cuerpo);
  cursor: pointer;
}
.sai-tour-detalle {
  margin-top: var(--sai-espacio-3);
  width: 100%;
  min-height: 40px;
  border: 1px solid var(--sai-color-borde);
  border-radius: var(--sai-radio-pildora);
  background: transparent;
  color: var(--sai-color-tinta);
  font-family: inherit;
  font-size: var(--sai-tipo-cuerpo-s);
  cursor: pointer;
}

/* El foco de teclado se ve, que aquí se navega con Enter y las flechas. */
.sai-tour-seguir:focus-visible,
.sai-tour-saltar:focus-visible,
.sai-tour-detalle:focus-visible { outline: none; box-shadow: var(--sai-sombra-foco); }
`;
