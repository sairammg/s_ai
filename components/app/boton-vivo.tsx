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
  grande: { lados: 30, minimo: 128, fuente: 15.5 },
  medio: { lados: 22, minimo: 116, fuente: 14 },
  chico: { lados: 22, minimo: 104, fuente: 14 },
} as const;

type Tamano = keyof typeof ALTOS;

export type BotonVivoProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** La etiqueta. Atajo de `children` cuando es texto plano; gana si vienen las dos. */
  texto?: string;
  /** grande 52 · medio 44 · chico 38, como en el sistema. */
  tamano?: Tamano;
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
     valor propio y no una fracción del ancho. */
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
     fuego da 7.2:1. */
  background: var(--sai-color-fuego-600);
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
.sai-vivo:focus-visible:not(:disabled),
.sai-vivo:active:not(:disabled) { --vivo: 1; }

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
  font-weight: 700;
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
}
`;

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
  type = "button",
  className,
  style,
  children,
  ...resto
}: BotonVivoProps) {
  const etiqueta = texto ?? children;
  const aire = AIRES[tamano];
  const clases = ["sai-vivo", tono === "tinta" ? "sai-vivo-tinta" : null, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={clases}
      style={{
        height: ALTOS[tamano],
        minWidth: aire.minimo,
        padding: `0 ${aire.lados}px`,
        fontSize: aire.fuente,
        ...style,
      }}
      {...resto}
    >
      <style>{HOJA}</style>

      <span className="sai-vivo-fondo" aria-hidden="true" />

      {/* La etiqueta de verdad: es la que le da nombre al botón. */}
      <span className="sai-vivo-capa sai-vivo-reposo">{etiqueta}</span>

      {/* La copia que entra. Va oculta al lector de pantalla: si no, el botón
          se anunciaría con el nombre repetido dos veces. */}
      <span className="sai-vivo-capa sai-vivo-entra" aria-hidden="true">
        {etiqueta}
        <Flecha />
      </span>
    </button>
  );
}

export default BotonVivo;
