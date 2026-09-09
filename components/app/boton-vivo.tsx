"use client";

import * as React from "react";

/**
 * Botón «vivo»: la etiqueta se va y vuelve a aparecer con una flecha.
 *
 * Es el efecto que Sairam trajo de otro proyecto suyo, portado a este sistema.
 * Al activarse pasan tres cosas a la vez, en la misma curva y la misma
 * duración, que es lo que hace que se lea como un solo gesto:
 *
 *   1. la etiqueta en reposo se desliza a la derecha y se apaga;
 *   2. una copia de esa etiqueta entra desde la derecha, ahora con la flecha;
 *   3. el punto que descansa a la izquierda crece hasta llenar el botón y se
 *      vuelve el fondo, así que el color no aparece de la nada: ya estaba ahí.
 *
 * El original venía en Tailwind con la paleta de fábrica (`bg-background`,
 * `w-32`, `translate-x-12`). Aquí eso no existe —`tailwind.config.ts` reemplaza
 * la paleta, no la extiende—, así que está reescrito con los tokens
 * `var(--sai-*)`, igual que los 40 componentes de `components/sai/`, que no se
 * tocan: esto se compone encima, no los modifica.
 *
 * Por qué no hay ni un color escrito a mano: en nocturno `tinta` y `papel` se
 * intercambian solos. El relleno pleno es el mismo recurso que ya usa
 * `<Button variant="primaria">`, o sea tinta sobre papel, no una familia
 * cromática: la regla 3 del CLAUDE.md deja el color para filos y trazos.
 */

/** Alto por tamaño. Los mismos tres que el botón del sistema. */
const ALTOS = { grande: 52, medio: 44, chico: 38 } as const;

/** Aire a los lados y ancho mínimo. El mínimo le da pista al deslizamiento:
 *  sin él, una etiqueta de dos letras deja el efecto sin recorrido. */
/*
 * Los lados salen de `components/sai/.../Button.jsx`, no de una escala
 * paralela: 30px en grande, 22px en todo lo demás. Antes iban 24 en medio y
 * 20 en chico, y como este botón convive con el del paquete en la misma fila
 * —el «Seguir» vivo junto al «Atrás» de texto— esos dos píxeles se veían como
 * un desnivel sin causa aparente. La única medida propia es el ancho mínimo,
 * que el paquete no tiene porque su etiqueta no se desliza.
 *
 * EL CUERPO DE LETRA YA NO VA AQUÍ. Iba como `fontSize: 15.5 | 14` en línea,
 * que es la regla 11 rota, y además dos valores fuera de la escala. Ahora lo
 * pone `boton-vivo.css` por `data-tamano`, con los mismos tokens que
 * `.sai-boton`: `txt-base` en grande y `txt-sm` en medio y chico.
 *
 * Lo que sigue aquí son MEDIDAS, y salen como variables CSS (`--vivo-alto`,
 * `--vivo-minimo`, `--vivo-lados`, `--vivo-desliz`): es la excepción que la
 * regla 1 admite para un valor que llega por prop.
 */
const AIRES = {
  grande: { lados: 30, minimo: 128, desliz: 28 },
  medio: { lados: 22, minimo: 116, desliz: 24 },
  chico: { lados: 22, minimo: 104, desliz: 20 },
} as const;

type Tamano = keyof typeof ALTOS;

export type BotonVivoProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** La etiqueta. Atajo de `children` cuando es texto plano; gana si vienen las dos. */
  texto?: string;
  /** grande 52 · medio 44 · chico 38, como en el sistema. */
  tamano?: Tamano;
  /**
   * Ocupado: el botón se queda encendido, con un aro girando en lugar de la
   * flecha, y deja de aceptar toques.
   *
   * Existe para que la fila de acciones NO se desarme mientras se guarda.
   * Antes el botón desaparecía y en su lugar entraban un aro y un texto
   * sueltos: la fila cambiaba de alto, el contenido de abajo brincaba y el
   * dedo se quedaba apuntando a donde ya no había nada. Un botón que se está
   * ejecutando sigue siendo el mismo botón; lo que cambia es su estado, no su
   * existencia.
   */
  cargando?: boolean;
  /**
   * De qué se tiñe al activarse.
   *
   * `fuego` es el de siempre y sigue siendo el valor por omisión: lo llevan el
   * botón que cobra («Pídelo por WhatsApp», en `muro.tsx`) y el panel lateral,
   * y ese relleno es el momento cromático que aprueba la regla 3 del
   * CLAUDE.md. No se les cambia el color de rebote porque otra pantalla pidió
   * otra cosa.
   *
   * `tinta` es el de la bienvenida: se tiñe de negro, sin punto en reposo.
   */
  tono?: "fuego" | "tinta";
};

/**
 * La hoja de estilos del efecto.
 *
 * Va en un `<style>` y no en línea porque `:hover`, `:focus-visible` y
 * `:active` no se pueden escribir en el atributo `style` — es la misma salida
 * que ya toman `chat.tsx` y `perfil-ia.tsx`.
 *
 * ── POR QUÉ SE MONTA CON __html Y NO COMO TEXTO ───────────────────────────
 * Escrita como hijo de texto —la etiqueta con la constante adentro— React la
 * escapa al renderizar en el servidor: el ampersand se vuelve su entidad, y lo
 * mismo el menor que, el mayor que, la comilla doble
 * y el apóstrofo. En el cliente no las escapa. Resultado: el servidor y el
 * cliente producen hojas DISTINTAS, React descarta el HTML del servidor y
 * vuelve a pintar la raíz entera en el navegador.
 *
 * Compila. Se ve bien. Y es de las que se quedan años: solo aparece como un
 * aviso en la consola. Se encontró midiendo, no leyendo — el navegador
 * enseñaba un `&quot;` de un lado y un `"` del otro.
 *
 * Un selector de atributo (`[aria-expanded="true"]`), un combinador de hijo
 * (`> span`), un `&` en un comentario o un apóstrofo en español bastan para
 * dispararlo, o sea que la mitad del CSS normal lo dispara.
 *
 * `dangerouslySetInnerHTML` lo corta de raíz: pasa la cadena tal cual, sin
 * escapar, y las dos hojas quedan idénticas. El nombre asusta pero aquí no
 * hay riesgo: HOJA es una constante escrita a mano en este archivo, no algo
 * que venga de un alumno ni de la red. Peligroso es interpolar entrada ajena,
 * y aquí no se interpola nada.
 *
 * Lo único que sigue prohibido dentro de la plantilla es el acento grave sin
 * escapar, porque ese es un problema de JavaScript, no de React: cierra la
 * cadena a media hoja. Por eso los comentarios de este archivo usan comillas
 * angulares. El guardián del scratchpad lo revisa antes de cada tsc.
 *
 * `--vivo` es el interruptor: vale 0 en reposo y 1 encendido, y todo lo demás
 * se calcula a partir de él. Así las tres capas se describen una sola vez y
 * los estados que las encienden se listan aparte; si el efecto se ajusta, se
 * ajusta en un lugar y no en cuatro copias que se van despegando.
 */

/**
 * El aro de «guardando», del tamaño de la flecha y en su mismo sitio.
 *
 * Hereda `currentColor`, así que se pinta con el color de la etiqueta que
 * entra —papel sobre tinta, tinta sobre fuego— y no hay que decidirle un color
 * aparte que luego se olvide de invertirse en nocturno.
 *
 * El arco corto sobre la pista completa es lo que hace que se vea girar: un
 * círculo entero girando no se distingue de un círculo quieto.
 */
function Aro() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         className="sai-vivo-glifo" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.6" opacity=".3" />
      <circle className="sai-vivo-aro" cx="12" cy="12" r="9"
              stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
              strokeDasharray="15 42" />
    </svg>
  );
}

/** La flecha, dibujada a mano: aquí no hay `lucide-react` ni hace falta. */
function Flecha() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="sai-vivo-glifo"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function BotonVivo({
  texto,
  tamano = "grande",
  tono = "fuego",
  cargando = false,
  type = "button",
  className,
  style,
  disabled,
  onPointerDown,
  children,
  ...resto
}: BotonVivoProps) {
  const etiqueta = texto ?? children;
  const aire = AIRES[tamano];

  /*
   * ── POR QUÉ HAY ESTADO EN UN EFECTO QUE ERA PURO CSS ──────────────────────
   *
   * En escritorio el efecto vive mientras el cursor esté encima: se ve entero,
   * de sobra. En un celular no hay «encima». El único disparador táctil era
   * `:active`, que dura lo que el dedo toca la pantalla — y un toque normal
   * son unos 80 ms contra los 220 que tarda la transición. O sea que el
   * alumno soltaba antes de que el relleno terminara de crecer y el efecto se
   * quedaba a medio camino, hacia adelante y hacia atrás.
   *
   * La mayoría entra desde el teléfono. Un efecto que solo se ve completo con
   * ratón es un efecto que casi nadie ve.
   *
   * El pestillo lo sostiene encendido 260 ms desde que baja el dedo: un poco
   * más que la transición, así que el gesto llega al final aunque el toque
   * haya sido un roce. No reemplaza a `:hover` ni a `:active` —los tres
   * encienden la misma variable—, solo pone un piso de duración.
   */
  const [pestillo, setPestillo] = React.useState(false);
  const reloj = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => () => { if (reloj.current) clearTimeout(reloj.current); }, []);

  function alBajarElDedo(e: React.PointerEvent<HTMLButtonElement>) {
    onPointerDown?.(e);
    if (disabled || cargando) return;
    setPestillo(true);
    if (reloj.current) clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setPestillo(false), 260);
  }

  const encendido = pestillo || cargando;

  const clases = ["sai-vivo", tono === "tinta" ? "sai-vivo-tinta" : null, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={clases}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      data-encendido={encendido ? "si" : undefined}
      data-ocupado={cargando ? "si" : undefined}
      onPointerDown={alBajarElDedo}
      data-tamano={tamano}
      style={{
        ["--vivo-alto" as string]: `${ALTOS[tamano]}px`,
        ["--vivo-minimo" as string]: `${aire.minimo}px`,
        ["--vivo-lados" as string]: `${aire.lados}px`,
        ["--vivo-desliz" as string]: `${aire.desliz}px`,
        ...style,
      }}
      {...resto}
    >

      <span className="sai-vivo-fondo" aria-hidden="true" />

      {/* La etiqueta de verdad: es la que le da nombre al botón. */}
      <span className="sai-vivo-capa sai-vivo-reposo">{etiqueta}</span>

      {/* La copia que entra. Va oculta al lector de pantalla: si no, el botón
          se anunciaría con el nombre repetido dos veces. */}
      <span className="sai-vivo-capa sai-vivo-entra" aria-hidden="true">
        {etiqueta}
        {cargando ? <Aro /> : <Flecha />}
      </span>
    </button>
  );
}

export default BotonVivo;
