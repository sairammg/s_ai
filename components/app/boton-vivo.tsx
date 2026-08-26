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
 * Los lados y el cuerpo de letra salen de `components/sai/.../Button.jsx`, no
 * de una escala paralela: 30px y 15.5 en grande, 22px y 14 en todo lo demás.
 * Antes iban 24/14.5 en medio y 20/14 en chico, y como este botón convive con
 * el del paquete en la misma fila —el «Seguir» vivo junto al «Atrás» de
 * texto— esos dos píxeles y esa media unidad se veían como un desnivel sin
 * causa aparente. La única medida propia es el ancho mínimo, que el paquete
 * no tiene porque su etiqueta no se desliza.
 */
const AIRES = {
  grande: { lados: 30, minimo: 128, fuente: 15.5, desliz: 28 },
  medio: { lados: 22, minimo: 116, fuente: 14, desliz: 24 },
  chico: { lados: 22, minimo: 104, fuente: 14, desliz: 20 },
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
const HOJA = `
.sai-vivo {
  --vivo: 0;
  /* Lo que recorre la etiqueta. En el original eran 48px sobre un botón de
     128 fijos; aquí el botón se ajusta al texto, así que el recorrido es un
     valor propio y no una fracción del ancho.

     Los 28 son el valor por omisión, para el grande. Cada tamaño lo
     sobrescribe desde el JSX: 28 · 24 · 20. Antes los tres deslizaban 28, y
     sobre un botón «chico» de 38 de alto con 104 de ancho mínimo eso es
     proporcionalmente el doble de viaje que sobre uno grande — el mismo
     efecto se sentía brusco en el chico y suave en el grande. El recorrido
     tiene que escalar con el botón o no es el mismo gesto. */
  --vivo-desliz: 28px;
  /* Dónde descansa el punto: dentro del aire de la izquierda, nunca encima de
     la etiqueta. En el original caía al 20%/40% y se le montaba al texto. */
  --vivo-punto: 8px;

  position: relative;
  isolation: isolate;
  overflow: hidden;
  box-sizing: border-box;
  display: inline-grid;
  grid-template-columns: auto;
  place-items: center;
  border: 1px solid;
  border-radius: var(--sai-radio-pildora);
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
  font-family: var(--sai-tipo-familia);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-cuerpo);
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;

  border-color: color-mix(in srgb,
    var(--sai-color-tinta) calc(var(--vivo) * 100%),
    var(--sai-color-borde));
  transition:
    border-color var(--sai-tiempo-entrada) var(--sai-curva),
    transform var(--sai-tiempo-presion) var(--sai-curva);
}

/* Las dos etiquetas comparten celda de rejilla, así que el botón mide lo que
   mide la más ancha —la que trae flecha— y no cambia de tamaño al encenderse.
   Esa es la razón de la rejilla: sin ella el texto se recortaría a media
   transición o el botón daría un brinco de ancho. */
.sai-vivo-capa {
  grid-area: 1 / 1;
  z-index: 1;
  white-space: nowrap;
  pointer-events: none;
  transition:
    transform var(--sai-tiempo-entrada) var(--sai-curva),
    opacity var(--sai-tiempo-entrada) var(--sai-curva);
}

.sai-vivo-reposo {
  transform: translateX(calc(var(--vivo) * var(--vivo-desliz)));
  opacity: calc(1 - var(--vivo));
}

.sai-vivo-entra {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  /* NO es «tinta»: «tinta» se invierte con el modo y este fondo no. El fuego
     es naranja claro en los dos, así que de noche la etiqueta quedaba crema
     sobre naranja — 2.06:1, ilegible, en el botón que cobra. La explicación
     completa está en «ajustes.css», bloque «La tinta que va ENCIMA del fuego». */
  color: var(--sai-color-sobre-fuego);
  transform: translateX(calc((1 - var(--vivo)) * var(--vivo-desliz)));
  opacity: var(--vivo);
}

/* El punto que se vuelve el fondo. Crece un poco de más para que sus esquinas
   redondas salgan del recuadro y el relleno quede parejo; lo que sobra lo
   recorta el «overflow» del botón. */
.sai-vivo-fondo {
  position: absolute;
  z-index: 0;
  pointer-events: none;
  /* El relleno es el fuego, no la tinta. Es el único momento cromático pleno
     del sistema y le toca a la acción principal — el mismo que usa el botón de
     la pantalla de entrada, para que dos botones con el mismo efecto no se
     llenen de colores distintos. La etiqueta que entra va en tinta, que sobre
     fuego da 7.2:1.
     Ahora va en DEGRADADO y no en plano: es lo que hace que el botón de la
     referencia se lea como el objeto más vivo de la pantalla. Medido con la
     etiqueta encima: 10.23:1 en el extremo oscuro y 6.54:1 en el claro; manda
     el peor y pasa AA de sobra. */
  background: var(--sai-degradado-accion);
  left: calc((1 - var(--vivo)) * var(--vivo-punto));
  top: calc((1 - var(--vivo)) * (50% - 4px));
  width: calc(8px + var(--vivo) * (100% - 8px));
  height: calc(8px + var(--vivo) * (100% - 8px));
  border-radius: calc(999px + var(--vivo) * (var(--sai-radio-pildora) - 999px));
  transform: scale(calc(1 + var(--vivo) * 0.7));
  transition:
    left var(--sai-tiempo-entrada) var(--sai-curva),
    top var(--sai-tiempo-entrada) var(--sai-curva),
    width var(--sai-tiempo-entrada) var(--sai-curva),
    height var(--sai-tiempo-entrada) var(--sai-curva),
    border-radius var(--sai-tiempo-entrada) var(--sai-curva),
    transform var(--sai-tiempo-entrada) var(--sai-curva);
}

/**
 * Qué enciende el efecto.
 *
 * En un celular no hay cursor: si esto colgara solo de «:hover», el alumno
 * jamás vería ni la flecha ni el relleno. Por eso también lo prenden el foco
 * de teclado y la presión del dedo, y el «:hover» queda detrás de una consulta
 * de medio — sin ella, en táctil el estado se queda pegado después de tocar,
 * porque el navegador finge un hover que nadie retira hasta el siguiente toque.
 */
/* Los selectores de atributo van SIN comillas. Dentro de una hoja en
   plantilla, React serializa las comillas dobles como &quot; en el servidor y
   las deja crudas en el cliente: dos hojas distintas, hidratación rota, la
   raíz entera repintada en el navegador. Compila y se ve bien, y por eso es
   de las que se quedan. «si» es un identificador CSS válido y no las
   necesita. */
.sai-vivo:focus-visible:not(:disabled),
.sai-vivo:active:not(:disabled),
.sai-vivo[data-encendido=si]:not(:disabled) { --vivo: 1; }

@media (hover: hover) and (pointer: fine) {
  .sai-vivo:hover:not(:disabled) { --vivo: 1; }
}

/* El anillo de foco es el único del sistema y ya lo pinta «global.css» sobre
   cualquier «button»; aquí solo se quita el contorno del navegador para que no
   se encimen dos. El anillo no lo recorta el «overflow»: se dibuja fuera. */
.sai-vivo:focus-visible { outline: none; }

.sai-vivo:active:not(:disabled) { transform: scale(.98); }

.sai-vivo:disabled {
  cursor: default;
  background: var(--sai-color-relleno);
  border-color: transparent;
  color: var(--sai-color-apagado-claro);
}
.sai-vivo:disabled .sai-vivo-fondo { display: none; }

/**
 * Ocupado ≠ apagado.
 *
 * Mientras guarda, el botón SÍ lleva el atributo «disabled» —es la única forma
 * de que no acepte un segundo clic ni con el teclado—, pero no debe verse
 * apagado: un
 * botón gris dice «no se puede», y aquí lo que pasa es «se está haciendo».
 * Son dos cosas distintas y el gris las confunde.
 *
 * Así que el ocupado se dibuja encendido, con el relleno puesto, y estas
 * reglas le ganan a la piel de apagado por venir después con la misma
 * especificidad más un atributo.
 */
.sai-vivo[data-ocupado=si] { --vivo: 1; cursor: progress; }
.sai-vivo[data-ocupado=si]:disabled {
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
}
.sai-vivo[data-ocupado=si]:disabled .sai-vivo-fondo { display: block; }

/**
 * Variante «tinta».
 *
 * Se tiñe de negro en vez de fuego, y sin punto de reposo: el relleno nace de
 * la izquierda al activarse en lugar de estar ahí esperando. Se quita con la
 * escala, no con la opacidad — un relleno a media opacidad deja ver el papel
 * por debajo y se lee turbio; a escala 0 simplemente no está.
 *
 * Aquí NO hace falta la tinta que no se invierte: el relleno es «tinta» y la
 * etiqueta es «papel», y esos dos se intercambian juntos con el modo. De día
 * es negro sobre el que va papel; de noche, crema sobre el que va papel
 * oscuro. 17.76:1 y 16.76:1. El problema del fuego era justo que él no se
 * invertía y su etiqueta sí.
 *
 * El peso 700 existe en el sistema —«fonts.css» declara el corte Bold— pero no
 * tiene token propio en «tipo.css», que solo nombra 300, 400 y 500. Se escribe
 * el número y queda anotado: si algún día se agrega «--sai-tipo-peso-negra»,
 * este es el sitio que hay que cambiar.
 */
/*
 * El filo en reposo.
 *
 * El botón base lleva «borde», que sobre papel da 1.52:1 de día y 1.28:1 de
 * noche. En un botón que solo se llena al pasar el cursor, ese filo ES el
 * botón durante todo el reposo — y a 1.5:1 se lee como un rectángulo tenue, no
 * como la acción principal. Al lado, el «Atrás» de texto se veía tres veces
 * más. La 1.4.11 pide 3:1 para el contorno que identifica un control, así que
 * además de verse mal, no llegaba.
 *
 * Una mezcla de tinta al 55% con el papel sube a 4.05:1 de día y 5.66:1 de
 * noche. Se escribe con color-mix sobre los dos tokens y no con un gris
 * elegido a mano: tinta y papel se intercambian solos con el modo, así que la
 * mezcla se invierte sola y nocturno no queda pendiente.
 *
 * Solo la variante «tinta». El botón que cobra («muro.tsx») es «fuego» y no se
 * toca: su filo es una decisión aparte y ya está aprobada.
 */
.sai-vivo-tinta {
  /* En reposo, 55% (4.03:1 de día · 5.66:1 de noche). Encendido, tinta plena,
     así que el filo llega al relleno en la misma curva y no se ve un contorno
     más claro alrededor del negro. */
  border-color: color-mix(in srgb,
    var(--sai-color-tinta) calc(55% + var(--vivo) * 45%),
    var(--sai-color-papel));
}

.sai-vivo-tinta .sai-vivo-fondo {
  background: var(--sai-color-tinta);
  transform: scale(calc(var(--vivo) * 1.7));
}
.sai-vivo-tinta .sai-vivo-entra {
  color: var(--sai-color-papel);
  /*
   * EL PESO NO CAMBIA.
   *
   * Aquí había un 700 mientras la etiqueta en reposo iba en 500. Las dos capas
   * se cruzan en la misma celda durante 220 ms, así que a media transición se
   * veían las dos: la palabra ENGORDABA al pasar el cursor y adelgazaba al
   * salir. En un botón cuyo chiste es que el gesto se lea como uno solo, un
   * cambio de grosor a la mitad es justo lo que lo parte en dos.
   *
   * El 700 estaba puesto por la irradiación —el texto claro sobre fondo oscuro
   * se ve más delgado que el mismo texto en negativo—, que es un efecto real
   * pero se corrige sin tocar la métrica: el suavizado en escala de grises
   * adelgaza el trazo un pelo y devuelve el peso aparente sin mover ni un
   * píxel de ancho. Cambia cómo se pinta, no cuánto mide.
   */
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* El aro de ocupado. Va aquí y no en línea porque una animación con
   fotogramas no cabe en el atributo «style». */
@keyframes sai-vivo-gira { to { transform: rotate(360deg) } }
.sai-vivo-aro {
  transform-origin: 50% 50%;
  animation: sai-vivo-gira .9s linear infinite;
}

/**
 * Sin movimiento.
 *
 * Los tokens de tiempo ya se van a 0ms solos, pero eso deja los saltos: la
 * etiqueta aparecería 28px a la derecha de golpe. Con el recorrido en cero las
 * dos capas se relevan en su sitio y el botón se lee igual de bien; el punto
 * pasa a relleno completo sin crecer. Cambia el estado, no hay movimiento.
 */
@media (prefers-reduced-motion: reduce) {
  .sai-vivo { --vivo-desliz: 0px; }
  .sai-vivo,
  .sai-vivo .sai-vivo-capa,
  .sai-vivo .sai-vivo-fondo { transition: none; }
  .sai-vivo:active:not(:disabled) { transform: none; }
  /* El aro deja de girar y se queda como un anillo partido: el estado sigue
     siendo legible sin que nada se mueva. */
  .sai-vivo-aro { animation: none; }
}
`;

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
         style={{ flex: "0 0 auto" }} aria-hidden="true">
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
      style={{ flex: "0 0 auto" }}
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
      style={{
        height: ALTOS[tamano],
        minWidth: aire.minimo,
        padding: `0 ${aire.lados}px`,
        fontSize: aire.fuente,
        ["--vivo-desliz" as string]: `${aire.desliz}px`,
        ...style,
      }}
      {...resto}
    >
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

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
