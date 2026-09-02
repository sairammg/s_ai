"use client";

import * as React from "react";
import { Button } from "@/components/sai";
import { Pensando } from "@/components/app/pensando";
import { TituloSeccion } from "@/components/app/titular";

/**
 * El tutor: conversación libre con la IA.
 *
 * El movimiento está copiado de la referencia que pasó Sairam —la app de
 * ChatGPT en iOS— y no es adorno: la respuesta aparece palabra por palabra
 * conforme llega del servidor. Un `await` de veinte segundos con un spinner se
 * siente roto; ver la primera palabra en medio segundo se siente vivo.
 *
 * Las palabras recién llegadas entran con fundido y arrancan en gris, para que
 * el ojo distinga sin esfuerzo lo que ya se puede leer de lo que sigue
 * escribiéndose. Es la parte que hace que se vea como el video.
 */

type Turno = { rol: "alumno" | "tutor"; texto: string };

/** Cuántas palabras del final llevan el degradado de gris a tinta. */
const ESTELA = 3;

/** Lo que separa la respuesta de las sugerencias. No aparece en farmacología. */
export const MARCA = "§§";

/**
 * Un párrafo del tutor, palabra por palabra y con negritas.
 *
 * Las dos cosas a la vez es lo que tiene chiste: el fundido es por palabra,
 * así que no se puede pintar el markdown por encima con un `dangerouslySet`
 * ni parsear el párrafo entero como un bloque. Se parte por formato Y por
 * palabra en una sola pasada.
 *
 * El truco del asterisco a medias: `texto.split("**")` con un número impar de
 * marcas deja el último trozo como negrita sin cerrar — que es exactamente lo
 * que está pasando mientras la IA escribe `**parasimp`. Así nunca se ven los
 * asteriscos crudos, ni siquiera por un fotograma.
 *
 * Las claves son el índice y no el contenido: las palabras solo se agregan al
 * final, así que el índice es estable y la que ya entró no vuelve a animarse.
 * Con claves por contenido, una palabra repetida haría parpadear a la anterior.
 */
function TextoVivo({ texto, vivo }: { texto: string; vivo: boolean }) {
  const piezas = React.useMemo(() => {
    const out: { p: string; fuerte: boolean }[] = [];
    texto.split("**").forEach((seg, i) => {
      if (!seg) return;
      const fuerte = i % 2 === 1;
      seg.split(/(\s+)/).forEach((p) => { if (p) out.push({ p, fuerte }); });
    });
    return out;
  }, [texto]);

  const ultima = piezas.length - 1;

  return (
    <>
      {piezas.map(({ p, fuerte }, i) => {
        if (/^\s+$/.test(p)) return p;
        // La estela solo mientras escribe: al terminar, todo es tinta plena.
        const desde = vivo ? Math.max(0, ultima - ESTELA * 2) : Infinity;
        const estilo: React.CSSProperties = {
          animation: "sai-palabra var(--sai-tiempo-entrada) var(--sai-curva) both",
          color: i >= desde ? "var(--sai-color-apagado)" : "var(--sai-color-tinta)",
          transition: "color var(--sai-tiempo-hover) var(--sai-curva)",
          fontWeight: fuerte ? 500 : undefined,
        };
        return <span key={i} className="sai-chat-palabra" style={estilo}>{p}</span>;
      })}
    </>
  );
}

/**
 * Lo que se lee, sin la marca de las sugerencias.
 *
 * Mientras la IA escribe, la marca llega letra por letra: primero «§», luego
 * «§§». Se recorta también el fragmento suelto, o el alumno vería aparecer un
 * símbolo raro al final de cada respuesta justo antes de que se convierta en
 * botones.
 */
export function soloRespuesta(texto: string): string {
  const i = texto.indexOf(MARCA);
  return (i >= 0 ? texto.slice(0, i) : texto.replace(/§+\s*$/, "")).trimEnd();
}

/** Las continuaciones que propuso la IA. Vacío hasta que termina de escribir. */
export function sugerenciasDe(texto: string): string[] {
  const i = texto.indexOf(MARCA);
  if (i < 0) return [];
  return texto
    .slice(i + MARCA.length)
    .split("|")
    .map((x) => x.trim())
    .filter((x) => x.length > 2 && x.length < 90)
    .slice(0, 3);
}

function Respuesta({ texto, vivo }: { texto: string; vivo: boolean }) {
  const limpio = soloRespuesta(texto);
  return (
    <div className="sai-hilo-respuesta">
      {limpio.split(/\n{2,}/).map((p, i) => (
        <p key={i}>
          <TextoVivo texto={p} vivo={vivo && i === limpio.split(/\n{2,}/).length - 1} />
        </p>
      ))}
    </div>
  );
}

/** Píldora tocable. La misma forma para las de arranque y las de continuación. */
function Pildora({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "8px 12px", borderRadius: 999, cursor: "pointer", textAlign: "left",
        background: "var(--sai-color-papel)",
        border: "1px solid var(--sai-color-filo)",
        fontSize: 13, lineHeight: 1.4, color: "var(--sai-color-texto-medio)",
        animation: "sai-burbuja var(--sai-tiempo-entrada) var(--sai-curva) both",
      }}
    >
      {texto}
    </button>
  );
}

export function Chat({ onMuro }: { onMuro?: () => void }) {
  const [turnos, setTurnos] = React.useState<Turno[]>([]);
  const [borrador, setBorrador] = React.useState("");
  const [escribiendo, setEscribiendo] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [restantes, setRestantes] = React.useState<number | null>(null);
  const fin = React.useRef<HTMLDivElement>(null);
  /** El anillo de foco vive en la píldora, no en el textarea que va sin borde. */
  const [enfocado, setEnfocado] = React.useState(false);
  /** Vivo mientras la respuesta llega, para poder cortarla. */
  const corte = React.useRef<AbortController | null>(null);
  const campo = React.useRef<HTMLTextAreaElement>(null);

  /** La conversación es una sola por sesión de pantalla; así se guarda entera. */
  const hilo = React.useRef<string>("");
  if (!hilo.current && typeof crypto !== "undefined") {
    hilo.current = crypto.randomUUID?.() ?? String(Date.now());
  }

  // El scroll persigue la respuesta mientras se escribe. `instant` y no
  // `smooth`: con texto llegando cada pocos milisegundos, el suave se queda
  // siempre atrás y se ve como si la pantalla temblara.
  React.useEffect(() => {
    fin.current?.scrollIntoView({ block: "end", behavior: "instant" as ScrollBehavior });
  }, [turnos]);

  /**
   * Corta la respuesta a media escritura.
   *
   * Lo que ya llegó se queda: son tokens que se pagaron y, casi siempre, lo
   * que el alumno necesitaba —se detiene porque ya entendió, no porque quiera
   * deshacer—. El servidor guarda lo que alcanzó a mandar por su cuenta.
   */
  function detener() {
    corte.current?.abort();
  }

  async function mandar(directo?: string) {
    const q = (directo ?? borrador).trim();
    if (!q || escribiendo) return;

    const conmigo: Turno[] = [...turnos, { rol: "alumno", texto: q }];
    setTurnos([...conmigo, { rol: "tutor", texto: "" }]);
    setBorrador("");
    setAviso(null);
    setEscribiendo(true);

    const ctrl = new AbortController();
    corte.current = ctrl;

    let acumulado = "";
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnos: conmigo.map((t) =>
            t.rol === "tutor" ? { ...t, texto: soloRespuesta(t.texto) } : t
          ),
          hilo: hilo.current,
        }),
        signal: ctrl.signal,
      });

      if (!r.ok || !r.body) {
        const d = await r.json().catch(() => ({}));
        setAviso(d?.mensaje ?? "No se pudo preguntar. Intenta de nuevo.");
        // Se quita la burbuja vacía del tutor: dejarla haría ver una respuesta
        // en blanco como si la IA no hubiera tenido nada que decir.
        setTurnos(conmigo);
        if (r.status === 402) onMuro?.();
        return;
      }

      const quedan = Number(r.headers.get("X-Restantes"));
      if (Number.isFinite(quedan)) setRestantes(quedan);

      const lector = r.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        acumulado += dec.decode(value, { stream: true });
        setTurnos([...conmigo, { rol: "tutor", texto: acumulado }]);
      }
      if (!acumulado.trim()) {
        setAviso("La IA no alcanzó a responder. No se te cobró.");
        setTurnos(conmigo);
      }
    } catch (e) {
      // Detenerla a propósito no es un fallo: se conserva lo que ya llegó y no
      // se dice nada. Solo el corte de verdad merece aviso.
      if ((e as Error)?.name === "AbortError") {
        if (!acumulado.trim()) setTurnos(conmigo);
      } else {
        setAviso("Se cortó la conexión.");
        setTurnos(conmigo);
      }
    } finally {
      corte.current = null;
      setEscribiendo(false);
      campo.current?.focus();
    }
  }

  const vacio = turnos.length === 0;
  const ultimo = turnos[turnos.length - 1];
  const sugerencias = ultimo?.rol === "tutor" ? sugerenciasDe(ultimo.texto) : [];

  return (
    /* Sin `minHeight` propio: el `main` del marco ya es `flex: 1` dentro de un
       contenedor de `100vh`, así que el alto mínimo ya está garantizado. El
       `vh` anidado lo duplicaba y dejaba ~114 px de desplazamiento vacío
       aunque el chat estuviera en blanco. */
    <div style={{ position: "relative" }}>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes sai-palabra { from { opacity: 0; transform: translateY(2px) } to { opacity: 1; transform: none } }
        @keyframes sai-burbuja { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        /* La frase que solo oyen los lectores de pantalla. Se recorta y no se
           apaga: «display: none» la sacaría del árbol y no se anunciaría. */
        .sai-chat-oculto {
          position: absolute;
          width: 1px; height: 1px;
          margin: -1px; padding: 0;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }

        /* ── EL HILO ES UN CUADERNO, NO UNA CONVERSACIÓN ────────────────────
           Antes tu pregunta era una burbuja gris pegada a la derecha y la
           respuesta texto suelto a la izquierda: dos alineaciones, dos anchos
           y dos formas para leer una sola cosa. Y un hilo de doce preguntas no
           se podía recorrer con la vista buscando la que te interesaba.

           Ahora tu pregunta ES el título del apartado y la respuesta corre
           debajo. Va en <h2> de verdad y no en un párrafo grande: quien navega
           con lector de pantalla salta de pregunta en pregunta con la lista de
           encabezados, que es exactamente lo que se quiere de un cuaderno. */
        .sai-hilo {
          max-width: var(--sai-tipo-medida);
          margin-inline: auto;
          padding-bottom: 20px;
        }
        /* Misma razón que en Práctica y Flashcards: «ajustes.css» capa cada
           párrafo a 58ch medidos sobre SU letra, y eso deja anchos distintos
           apilados. La columna la fija el contenedor, una sola vez. */
        .sai-hilo .sai-hilo-respuesta p { max-width: none }

        .sai-hilo-pregunta {
          margin: 0;
          padding-top: 32px;
          border-top: 1px solid var(--sai-color-filo);
          font-size: var(--sai-tipo-titulo);
          font-weight: var(--sai-tipo-peso-titulo);
          letter-spacing: var(--sai-tipo-interletra-titulo);
          line-height: var(--sai-tipo-titulo-interlinea);
          color: var(--sai-color-tinta);
          animation: sai-burbuja var(--sai-tiempo-entrada) var(--sai-curva) both;
        }
        /* La primera no lleva filo: arriba del todo un filo separa el hilo de
           la cabecera, no una pregunta de la anterior. */
        .sai-hilo-pregunta:first-child { padding-top: 8px; border-top: 0 }

        .sai-hilo-respuesta { margin: 20px 0 0 }
        .sai-hilo-respuesta p {
          margin: 0;
          font-size: var(--sai-tipo-cuerpo);
          line-height: var(--sai-tipo-cuerpo-interlinea);
          white-space: pre-wrap;
          color: var(--sai-color-tinta);
        }
        .sai-hilo-respuesta p + p { margin-top: 12px }

        /* Una respuesta de doscientas palabras son doscientas animaciones de
           entrada, más tres puntos latiendo sin parar. Para alguien con
           trastorno vestibular o migraña con aura esta era la peor pantalla de
           la app, y no había forma de apagarla.

           El latido no se apaga del todo: se convierte en opacidad fija, para
           que siga leyéndose «está pensando» y no parezca que se congeló. */
        @media (prefers-reduced-motion: reduce) {
          .sai-chat-palabra,
          .sai-hilo-pregunta { animation: none !important; transition: none !important }
          /* Los tres puntos se fueron; lo suyo lo apaga ahora «pensando.tsx». */
        }
      ` }} />

      {/*
        EL TUTOR NO TENÍA ENCABEZADO.
        Abría con un rótulo suelto en un `div` y un párrafo a 15 px escrito en
        línea: para un lector de pantalla, esta zona no tenía título. Era una
        de las tres sin `h1` en toda la app.
      */}
      {/*
        EL ENCABEZADO EXISTE SIEMPRE, AUNQUE NO SE VEA.

        El titular de abajo solo se pinta con el hilo vacío, y eso es correcto:
        con una conversación en marcha, un titular de 40 px empuja hacia abajo
        justo lo que el alumno está leyendo.

        Pero entonces la pantalla se quedaba SIN `h1` en cuanto había un
        mensaje, y una página sin encabezado es una página que un lector de
        pantalla no sabe nombrar. Con el hilo lleno el título sigue ahí, para
        quien lo necesita, sin ocupar un píxel.
      */}
      {!vacio && <h1 className="sai-solo-lector">Tutor</h1>}

      {vacio && (
        <div className="sai-tutor-vacio">
          <TituloSeccion
            rotulo="Tutor"
            titulo="Pregúntale lo que sea"
            contexto="Sabe qué temas traes débiles y cómo pediste que te expliquen."
          />
          <div className="sai-tutor-sugerencias">
            {["¿Por qué la dicloxacilina no sirve para MRSA?",
              "Explícame volumen de distribución con un ejemplo",
              "¿Qué es lo que más cae de autónomo?"].map((t) => (
              <Pildora key={t} texto={t} onClick={() => void mandar(t)} />
            ))}
          </div>
        </div>
      )}

      {/* `sticky` sigue ocupando su lugar en el flujo, a diferencia de `fixed`:
          el compositor se apila debajo del hilo, no encima. Los 130 px que
          había aquí no protegían nada — abrían un hueco vacío. */}
      {/* La región viva envuelve el hilo y existe desde el primer pintado: un
          `aria-live` que se monta junto con su contenido no anuncia nada. Es el
          patrón que ya usa flashcards. `polite` y no `assertive` porque la
          respuesta llega palabra por palabra y no debe interrumpir. */}
      <div className="sai-hilo" aria-live="polite" aria-atomic="false">
        {turnos.map((t, i) =>
          t.rol === "alumno" ? (
            <h2 key={i} className="sai-hilo-pregunta">
              {t.texto}
            </h2>
          ) : t.texto ? (
            <Respuesta key={i} texto={t.texto} vivo={escribiendo && i === turnos.length - 1} />
          ) : (
            /*
              Mientras no llega la primera letra. Eran tres puntos latiendo, y
              el razonamiento sigue siendo el mismo: un spinner dice «cargando»
              y esto tiene que decir «está pensando». Lo que cambia es cuánto
              lo dice — un orbe con la palabra dentro ocupa el hueco de la
              respuesta que viene, así que el hilo no da un salto cuando el
              texto empieza a caer.

              Va `aria-hidden` entero y la frase de al lado es la que se oye:
              ocho letras sueltas en el árbol se leen letra por letra.
            */
            <div key={i}>
              <Pensando />
              <span className="sai-chat-oculto">El tutor está pensando.</span>
            </div>
          )
        )}
        {/* Las continuaciones que propuso la IA sobre lo que acaba de decir.
            Solo al terminar de escribir: aparecer a media respuesta las
            volvería un blanco móvil. */}
        {!escribiendo && sugerencias.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 20 }}>
            {sugerencias.map((t) => (
              <Pildora key={t} texto={t} onClick={() => void mandar(t)} />
            ))}
          </div>
        )}
        {aviso && (
          <p style={{ margin: "20px 0 0", fontSize: 13, color: "var(--sai-color-terracota-900)" }}>{aviso}</p>
        )}
        <div ref={fin} />
      </div>

      {/* El compositor flota y el contenido corre por debajo, con un velo que
          lo desvanece. Sin el velo, el texto se corta a media letra contra el
          borde y se ve como un error de dibujado. */}
      {/* El `bottom` reserva el alto de la barra móvil, que es `fixed` con
          z-index 30: sin esto el compositor se le mete debajo y desaparecen el
          contador de explicaciones y la parte baja del botón de enviar. Y el
          z-index propio hace falta porque un posicionado sin capa pierde
          contra ella. */}
      <div
        style={{
          position: "sticky",
          bottom: "var(--sai-hueco-inferior, 0px)",
          zIndex: 10,
          paddingBottom: 12,
          // La misma columna que el hilo. Con el hilo a 58ch y el campo a lo
          // ancho del armazón, la pantalla se leía como dos piezas distintas
          // apiladas en vez de como un cuaderno con su renglón para escribir.
          maxWidth: "var(--sai-tipo-medida)",
          marginInline: "auto",
        }}
      >
        {/*
          EL VELO QUE DESVANECE EL HILO BAJO EL COMPOSITOR.

          Degradaba a `superficie`, que es el color del MARCO, mientras el
          contenedor de esta pantalla es `papel`. O sea que fundía al color
          equivocado y en vez de desvanecer dibujaba una banda gris con dos
          bordes duros — el «bloque fantasma» que se veía flotando encima del
          campo. El velo se escribió cuando este contenedor era gris; un
          re-skin posterior le cambió el fondo de debajo y nadie recalculó el
          degradado.

          Y con el hilo VACÍO no desvanece nada, porque no hay texto que corra
          por debajo: ahí solo era ruido. Ahora no se dibuja.
        */}
        {!vacio && (
          <div aria-hidden className="sai-chat-velo" />
        )}
        <div
          style={{
            display: "flex", alignItems: "flex-end", gap: 8,
            padding: "8px 8px 8px 20px", borderRadius: "var(--sai-radio-card)",
            background: "var(--sai-color-papel)",
            // El foco se pinta en el contenedor porque el textarea va sin
            // borde ni contorno: sin esto, quien navega con teclado no sabía
            // cuándo estaba dentro del campo. Es lo mismo que hace TextField.
            border: `1px solid ${enfocado ? "var(--sai-color-borde)" : "var(--sai-color-filo)"}`,
            // La sombra sale del sistema y no de un rgba inventado: el que
            // había usaba un azul que no está en la paleta.
            boxShadow: enfocado ? "var(--sai-sombra-foco)" : "var(--sai-sombra-2)",
            transition: "box-shadow var(--sai-tiempo-hover) var(--sai-curva), border-color var(--sai-tiempo-hover) var(--sai-curva)",
          }}
        >
          <textarea
            ref={campo}
            value={borrador}
            rows={1}
            placeholder="Pregúntale al tutor"
            onChange={(e) => {
              setBorrador(e.currentTarget.value);
              // Crece con el texto, hasta seis renglones.
              e.currentTarget.style.height = "auto";
              e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 132)}px`;
            }}
            onFocus={() => setEnfocado(true)}
            onBlur={() => setEnfocado(false)}
            onKeyDown={(e) => {
              // Enter manda; Shift+Enter hace renglón. En el celular el teclado
              // trae su propio salto de línea, así que nadie queda atrapado.
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void mandar(); }
            }}
            style={{
              flex: 1, resize: "none", border: "none", outline: "none", background: "transparent",
              padding: "8px 0", fontFamily: "inherit", fontSize: 15, lineHeight: 1.5,
              color: "var(--sai-color-tinta)", maxHeight: 132,
            }}
          />
          {/* Un solo botón que cambia de oficio, como en la referencia: la
              flecha manda, el cuadro detiene. Dos botones obligarían a apuntar
              a otro lado justo cuando lo que se quiere es parar ya. */}
          <button
            type="button"
            onClick={() => (escribiendo ? detener() : void mandar())}
            disabled={!escribiendo && !borrador.trim()}
            aria-label={escribiendo ? "Detener" : "Preguntar"}
            style={{
              // 44 px es el mínimo que pide un dedo, y este es el botón más
              // pulsado del tutor, justo al lado del teclado. El glifo se queda
              // en 17: crece el área, no el dibujo.
              flex: "0 0 auto", width: 44, height: 44, borderRadius: 999, border: "none",
              cursor: escribiendo || borrador.trim() ? "pointer" : "default",
              background: "var(--sai-color-tinta)",
              opacity: escribiendo || borrador.trim() ? 1 : 0.28,
              transition: "opacity var(--sai-tiempo-hover) var(--sai-curva)",
              display: "grid", placeItems: "center",
            }}
          >
            {escribiendo ? (
              <span
                style={{
                  width: 12, height: 12, borderRadius: 999,
                  background: "var(--sai-color-papel)",
                  animation: "sai-palabra var(--sai-tiempo-hover) var(--sai-curva) both",
                }}
              />
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
                   stroke="var(--sai-color-papel)" strokeWidth="2"
                   strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            )}
          </button>
        </div>
        <p style={{ margin: "8px 4px 0", fontSize: "var(--sai-tipo-eyebrow)", color: "var(--sai-color-apagado-claro)" }}>
          Generado con IA. Si algo no cuadra con tu clase, gana tu clase.
          {restantes != null && ` · Te ${restantes === 1 ? "queda" : "quedan"} ${restantes}.`}
        </p>
      </div>
    </div>
  );
}
