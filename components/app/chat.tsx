"use client";

import * as React from "react";
import { esDeep, MENSAJE_IA_FREE } from "@/lib/acceso";
import { Franja } from "@/components/app/franja";
import { ICONOS } from "@/components/app/marco";
import type { Zona } from "@/lib/zonas";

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

/* Las tres sugerencias de arranque. Son las mismas frases de siempre; ahora
   cada una lleva un rótulo y un tono de `--sai-degradado-*`. */
const TRAZO = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const ARRANQUE = [
  {
    texto: "Explícame lo que fallé",
    rotulo: "Repaso",
    tono: "bosque",
    icono: <svg {...TRAZO}><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" /></svg>,
  },
  {
    texto: "Nueva sesión de casos",
    rotulo: "Práctica",
    tono: "cielo",
    icono: <svg {...TRAZO}><path d="M5 4h9l5 5v11H5z" /><path d="M14 4v5h5M8 13h8M8 17h5" /></svg>,
  },
  {
    texto: "¿Qué es lo que más cae de autónomo?",
    rotulo: "Examen",
    tono: "ambar",
    icono: <svg {...TRAZO}><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>,
  },
];

/* Los tres atajos del pie: antes mosaicos, ahora filas. */
const ATAJOS: { zona: Zona; titulo: string; sub: string }[] = [
  { zona: "Casos", titulo: "Casos clínicos", sub: "Una sesión armada con los temas que traes más débiles." },
  { zona: "Notas", titulo: "Tus notas", sub: "Lo que escribes para consultarlo en dos minutos." },
  { zona: "Diagnóstico", titulo: "Diagnóstico", sub: "Qué tema te está costando y cuántos intentos lo sostienen." },
];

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
        // Tres clases y nada en línea: la entrada y el color van en
        // `pantallas/chat.css`. La negrita del tutor es `sai-chat-fuerte`, en
        // 400 y no en el 500 que iba aquí escrito — el sistema no tiene 500
        // por debajo de 26 px.
        const clases = [
          "sai-chat-palabra",
          i >= desde && "sai-chat-estela",
          fuerte && "sai-chat-fuerte",
        ].filter(Boolean).join(" ");
        return <span key={i} className={clases}>{p}</span>;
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
export function Chat({ onMuro, onZona }: {
  onMuro?: () => void;
  /* Los tres mosaicos del inicio llevan a otras zonas. La navegación la sigue
     mandando `aplicacion.tsx`; el Tutor solo dice a dónde. */
  onZona?: (z: Zona) => void;
}) {
  const [turnos, setTurnos] = React.useState<Turno[]>([]);
  const [borrador, setBorrador] = React.useState("");
  const [escribiendo, setEscribiendo] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [restantes, setRestantes] = React.useState<number | null>(null);
  /* `null` mientras se pregunta el plan; `true` = free, y el compositor se
     sustituye por el aviso. Se decide ANTES de dejar escribir: ofrecer el
     campo y rebotar la pregunta es peor que decirlo de entrada. */
  const [cerrado, setCerrado] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    let vivo = true;
    esDeep().then((deep) => { if (vivo) setCerrado(!deep); });
    return () => { vivo = false; };
  }, []);
  const fin = React.useRef<HTMLDivElement>(null);
  /** El anillo de foco vive en la píldora, no en el textarea que va sin borde. */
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
        if (r.status === 402) {
          if (d?.error === "plan_free") setCerrado(true);
          onMuro?.();
        }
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

  /* EL ESCENARIO DEL PROTOTIPO.
     `chatting` es lo que esconde el saludo, las sugerencias, la franja y las
     filas en cuanto hay conversación — lo hace CSS, no React, así que no hay
     un segundo árbol que mantener.

     REDISEÑO DEL 14 DE OCTUBRE DE 2026, sobre la referencia «Crack»: el
     inicio abre con el titular en dos tonos, las sugerencias son tarjetas de
     color, la franja se parte en tarjeta negra (reloj), gris (frase) y clara
     (calendario), y los tres mosaicos pasan a filas de un panel claro. Las
     piezas son las de `componentes/lenguaje.css`; la disposición, en
     `pantallas/tutor.css`. */
  return (
    <div className={`stage sai-tutor${vacio ? "" : " chatting"}`}>
      {/*
        EL TITULAR SE ESCONDE CUANDO HAY CONVERSACIÓN, PERO NO DESAPARECE.

        Con el hilo lleno un titular grande empuja hacia abajo justo lo que el
        alumno está leyendo. Pero una página sin encabezado es una página que
        un lector de pantalla no sabe nombrar, así que con `chatting` sigue
        ahí, para quien lo necesita, sin ocupar un píxel.

        En dos tonos: el saludo en gris, la pregunta en tinta. Sin nombre:
        `/api/me` devuelve el correo y nada más, y sacar un nombre de la parte
        de antes de la arroba da «sairammg», que es peor que no saludar.
      */}
      <h1 className={vacio ? "sai-dos-tonos sai-tutor-titular" : "sai-solo-lector"}>
        {vacio ? (
          <>
            <span className="sai-dos-tonos-gris">Hola,</span>
            <span>¿qué no te cuadra?</span>
          </>
        ) : "Tutor"}
      </h1>
      <p className="sub sai-tutor-entrada">
        Tu tutor sabe qué temas traes débiles y cómo pediste que te expliquen.
        Pídele una sesión, una explicación o un repaso de lo que fallaste.
      </p>

      {/* La región viva envuelve el hilo y existe desde el primer pintado: un
          `aria-live` que se monta junto con su contenido no anuncia nada.
          `polite` y no `assertive` porque la respuesta llega palabra por
          palabra y no debe interrumpir. */}
      <div className={`thread${vacio ? "" : " on"}`} aria-live="polite" aria-atomic="false">
        {turnos.map((t, i) =>
          t.rol === "alumno" ? (
            <div key={i} className="msg me">{t.texto}</div>
          ) : t.texto ? (
            <div key={i} className="msg ai">
              <Respuesta texto={t.texto} vivo={escribiendo && i === turnos.length - 1} />
            </div>
          ) : (
            /* Mientras no llega la primera letra. Los tres puntos del
               prototipo. Van `aria-hidden` y la frase de al lado es la que se
               oye: tres puntos sueltos en el árbol no dicen nada. */
            <div key={i} className="msg ai">
              <div className="dots" aria-hidden><i /><i /><i /></div>
              <span className="sai-chat-oculto">El tutor está pensando.</span>
            </div>
          )
        )}
        {aviso && <p className="tutor-aviso">{aviso}</p>}
        <div ref={fin} />
      </div>

      {/* ── EL COMPOSITOR ─────────────────────────────────────────────────
          Portado literal salvo dos botones del prototipo que aquí no existen:
          el de dictar y el de adjuntar. Ninguno tiene nada detrás —ni permiso
          de micrófono ni subida de archivos— y un botón que no hace nada es
          peor que su ausencia. El selector de modelo sí se queda, en su sitio
          y sin menú, porque dice de qué está hablando el tutor. */}
      {cerrado === true ? (
        /* EL TUTOR EN PLAN FREE: el compositor no se ofrece. Sairam pidió que
           la IA se conecte solo en planes de pago y que aquí se diga. Va en la
           tarjeta negra del lenguaje nuevo, con el mensaje de siempre y su
           botón claro: es la única acción de la pantalla para ese alumno. */
        <div className="sai-tarjeta-noche sai-tutor-cerrado" role="status">
          <span className="sai-tarjeta-noche-k">Tutor con IA</span>
          <span className="sai-tarjeta-noche-t">Solo en planes de pago</span>
          <p className="sai-tarjeta-noche-sub">{MENSAJE_IA_FREE}</p>
          {onMuro && <button type="button" className="btn sai-btn-claro" onClick={onMuro}>Ver planes</button>}
        </div>
      ) : (
      <div className="composer">
        <div className="composer-in">
          <div className="composer-top">
            <span className="spark" aria-hidden>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
                <path d="M18 16.5 18.7 18l1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z" />
              </svg>
            </span>
            <textarea
              ref={campo}
              value={borrador}
              rows={1}
              aria-label="Pregúntale al tutor"
              placeholder="Arma 10 casos de antiarrítmicos, o explícame por qué fallé el de warfarina…"
              onChange={(e) => setBorrador(e.currentTarget.value)}
              onKeyDown={(e) => {
                // Enter manda; Shift+Enter hace renglón. En el celular el
                // teclado trae su propio salto, así que nadie queda atrapado.
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void mandar(); }
              }}
            />
          </div>
          <div className="composer-bot">
            <span className="model">s_ai · farmacología</span>
            {/* Un solo botón que cambia de oficio: la flecha manda, el cuadro
                detiene. Dos botones obligarían a apuntar a otro lado justo
                cuando lo que se quiere es parar ya. */}
            <button
              type="button"
              className={`send${borrador.trim() || escribiendo ? " ready" : ""}`}
              onClick={() => (escribiendo ? detener() : void mandar())}
              disabled={!escribiendo && !borrador.trim()}
              aria-label={escribiendo ? "Detener" : "Preguntar"}
            >
              {escribiendo ? (
                <span className="send-parar" />
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth="1.7" strokeLinecap="round"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
              )}
            </button>
          </div>
        </div>
      </div>

      )}

      {cerrado !== true && (
      <p className="tutor-pie">
        Generado con IA. Si algo no cuadra con tu clase, gana tu clase.
        {restantes != null && ` · Te ${restantes === 1 ? "queda" : "quedan"} ${restantes}.`}
      </p>
      )}

      {/* LAS SUGERENCIAS DE ARRANQUE, en tarjetas de color: degradado oscuro y
          letra blanca. Solo con el hilo vacío y al terminar de escribir —
          aparecer a media respuesta las vuelve un blanco móvil—. */}
      {!escribiendo && cerrado !== true && sugerencias.length === 0 && (
        <div className="sai-tutor-arranque">
          {ARRANQUE.map((a) => (
            <button
              type="button"
              key={a.texto}
              className="sai-tarjeta-color sai-tutor-sugerencia"
              data-tono={a.tono}
              onClick={() => void mandar(a.texto)}
            >
              <span className="sai-tarjeta-color-ic" aria-hidden="true">{a.icono}</span>
              <span className="sai-tarjeta-color-k">{a.rotulo}</span>
              <span className="sai-tarjeta-color-t">{a.texto}</span>
            </button>
          ))}
        </div>
      )}

      {/* Las que propuso la IA sobre lo que acaba de decir. */}
      {!escribiendo && cerrado !== true && sugerencias.length > 0 && (
        <div className="chips">
          {sugerencias.map((t) => (
            <button type="button" key={t} className="chip" onClick={() => void mandar(t)}>
              {t}
            </button>
          ))}
        </div>
      )}

      <Franja />

      {/* LOS TRES ATAJOS, como filas de un panel claro. Llevan a otras zonas;
          la navegación la sigue mandando `aplicacion.tsx`. */}
      <section className="sai-panel-claro sai-tutor-atajos" aria-labelledby="sai-tutor-atajos-k">
        <span className="sai-panel-claro-k" id="sai-tutor-atajos-k">También desde aquí</span>
        <ul className="sai-lista-filas">
          {ATAJOS.map((a) => (
            <li key={a.zona}>
              <button type="button" className="sai-lista-fila" onClick={() => onZona?.(a.zona)}>
                <span className="sai-lista-fila-ic" aria-hidden="true">{ICONOS[a.zona]({ size: 18 })}</span>
                <span className="sai-lista-fila-txt">
                  <span className="sai-lista-fila-t">{a.titulo}</span>
                  <span className="sai-lista-fila-sub">{a.sub}</span>
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
