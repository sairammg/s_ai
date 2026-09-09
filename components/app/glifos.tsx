"use client";

/**
 * Los glifos que el producto necesita y el paquete no trae.
 *
 * El sistema lo autoriza: «No hay librería externa y no se introduce ninguna:
 * un glifo que falte se dibuja y se suma». Se dibujan aquí, y no dentro de
 * `components/sai/`, para que el paquete siga siendo copiable tal cual.
 *
 * Caja de 24, sin relleno salvo detalles macizos, color heredado.
 *
 * ══ LA REGLA DE DIBUJO, Y POR QUÉ SE APARTA DEL PAQUETE ═══════════════════
 *
 * Sairam: «quiero iconos que no parezcan de IA». El diagnóstico no era el
 * trazo: eran los CONCEPTOS —lista, diana, dado, globo, tarjetas, calendario,
 * pulso, avatar— que son la primera opción obvia de cada idea, y todos con el
 * remate redondo que traen Feather y compañía. Ese set podría ser de una app de
 * contabilidad.
 *
 * Eligió conservar los conceptos y cambiar el DIBUJO. La regla:
 *
 *   remates RECTOS y uniones en ÁNGULO   (el paquete usa redondos)
 *   solo 0°, 90° y 45°, más círculos completos
 *   un único radio de esquina: 2.5
 *
 * El remate recto es el que más se nota: deja de parecer amable por defecto y
 * pasa a parecer instrumental, que es donde ya está la tipografía.
 *
 * ── Lo que esto rompió al cambiarlo ────────────────────────────────────────
 *
 * `GlifoTemario` dibujaba sus viñetas con trazos de LONGITUD CERO —«h.02»— que
 * solo existen porque un remate redondo los convierte en punto. Con remate
 * recto no se dibuja nada: tres viñetas desaparecidas. Ahora son cuadrados
 * macizos, que además siguen la regla de los 90°.
 */

/**
 * EL TRAZO SUBE DE 1.35 A 1.8, Y ES UNA DESVIACIÓN DEL PAQUETE.
 *
 * Sairam: «se ven muy delgados». Tiene razón y se puede medir: 1.35 sobre una
 * caja de 24 es el 5.6 % del lado, y los ocho iconos del riel se dibujan a
 * 23 px — o sea 1.3 px de trazo real, que a esa escala se deshace. Las
 * familias que se usan para navegación andan por el 8 % (Feather y Lucide
 * dibujan a 2 sobre 24).
 *
 * 1.8 deja el 7.5 %: se sostiene sin engordar. Es un número y se cambia en un
 * sitio.
 *
 * Se exporta porque los DOS iconos del riel que vienen del paquete —Práctica y
 * Progreso— tienen que ir al mismo grosor, y su componente acepta `strokeWidth`
 * como prop. Así se igualan sin editar `components/sai/`, que es la regla de la
 * casa: se compone encima, no se toca el paquete.
 */
export const TRAZO_GLIFO = 1.8;

const BASE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: TRAZO_GLIFO,
  strokeLinecap: "butt" as const,
  strokeLinejoin: "miter" as const,
};

export type GlifoProps = {
  size?: number;
  label?: string;
  style?: React.CSSProperties;
};

function envoltura(hijos: React.ReactNode, { size = 23, label, style }: GlifoProps) {
  return (
    <svg
      {...BASE}
      width={size}
      height={size}
      role={label ? "img" : "presentation"}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      /* `display:block` y `flex-shrink:0` van en `.sai-glifo` (comunes.css);
         `style` sigue abierto para lo dinámico que llegue por prop. */
      className="sai-glifo"
      style={style}
    >
      {label ? <title>{label}</title> : null}
      {hijos}
    </svg>
  );
}

/** Cuenta: hombros y cabeza, sin cara. */
export function GlifoCuenta(p: GlifoProps) {
  return envoltura(
    <>
      <circle cx="12" cy="8.2" r="3.4" />
      <path d="M4.8 20.4v-2.4l3.4-3.4h7.6l3.4 3.4v2.4" />
    </>,
    p
  );
}

/** Salir: la puerta y la flecha que se va. */
export function GlifoSalir(p: GlifoProps) {
  return envoltura(
    <>
      <path d="M14 4.6H5.4v14.8H14" />
      <path d="M12.8 12h8.6M18.2 8.8l3.2 3.2-3.2 3.2" />
    </>,
    p
  );
}

/** Apariencia: el mismo disco de la marca, medio lleno. */
export function GlifoApariencia(p: GlifoProps) {
  return envoltura(
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2Z" fill="currentColor" stroke="none" />
    </>,
    p
  );
}

/** Temario: la lista de temas. */
export function GlifoTemario(p: GlifoProps) {
  return envoltura(
    <>
      <path d="M9.4 7h11M9.4 12h11M9.4 17h7.4" />
      <rect x="3.6" y="6.1" width="1.8" height="1.8" fill="currentColor" stroke="none" />
      <rect x="3.6" y="11.1" width="1.8" height="1.8" fill="currentColor" stroke="none" />
      <rect x="3.6" y="16.1" width="1.8" height="1.8" fill="currentColor" stroke="none" />
    </>,
    p
  );
}

/** Flashcards: dos tarjetas encimadas. */
export function GlifoFlashcards(p: GlifoProps) {
  return envoltura(
    <>
      <rect x="3.4" y="6.8" width="13.2" height="11.4" rx="2.5" />
      <path d="M7.4 4.4h10.7a2.5 2.5 0 0 1 2.5 2.5v9.4" />
    </>,
    p
  );
}

/** Tutor: un globo de conversación. El paquete no trae glifo de chat. */
export function GlifoTutor(p: GlifoProps) {
  return envoltura(
    <>
      <rect x="3.4" y="4.4" width="17.2" height="12" rx="2.5" />
      <path d="M8.2 16.4v4l4-4" />
    </>,
    p
  );
}

/**
 * Juegos. Un dado: dice «juego» sin rótulo, que es lo que se le pide a un icono
 * de riel donde los nombres no caben.
 *
 * Lo dibujé la primera vez con su propio `<svg>`, trazo 1.6 y sin remates
 * redondos — o sea saltándome las tres reglas que declara la cabecera de este
 * archivo. Al lado de sus siete vecinos pesaba más y se notaba.
 *
 * Ahora pasa por `envoltura` como los demás: caja de 24, trazo 1.35, uniones
 * redondas y el mismo trato de `label` y `size`. Los puntos SÍ se rellenan, y
 * eso no es una excepción: `GlifoApariencia` ya rellena su media luna. Un punto
 * de un milímetro dibujado a trazo sería un anillo ilegible.
 */
export function GlifoJuegos(p: GlifoProps) {
  return envoltura(
    <>
      <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2.5" />
      <rect x="7.7" y="7.7" width="2.2" height="2.2" fill="currentColor" stroke="none" />
      <rect x="10.9" y="10.9" width="2.2" height="2.2" fill="currentColor" stroke="none" />
      <rect x="14.1" y="14.1" width="2.2" height="2.2" fill="currentColor" stroke="none" />
    </>,
    p
  );
}

/**
 * Calendario: la hoja del mes.
 *
 * Vivía suelto dentro de `marco.tsx`, con su propio `<svg>` y el 1.35 escrito a
 * mano — el mismo fallo que tenía el dado, pero más viejo. Al subir el trazo se
 * quedó atrás y fue el único de los ocho que siguió fino, que es como se
 * descubrió.
 *
 * Aquí hereda la especificación y el próximo cambio de grosor le llega solo.
 */
export function GlifoCalendario(p: GlifoProps) {
  return envoltura(
    <>
      <rect x="3.4" y="5.4" width="17.2" height="15.2" rx="2.5" />
      <path d="M3.4 10.2h17.2M8.2 3.4v4M15.8 3.4v4" />
    </>,
    p
  );
}

/**
 * Práctica: la diana, dibujada como un instrumento.
 *
 * Venía del paquete —dos círculos concéntricos— y ahí se queda con remate
 * redondo, fuera de la regla. Se redibuja aquí para que los ocho del riel se
 * construyan igual: mismos círculos, más cuatro marcas a 90° que son lo que
 * separa una diana de un dibujo de dos aros.
 *
 * El concepto NO cambia. Eso era la otra opción y no es la que se eligió.
 */
export function GlifoPractica(p: GlifoProps) {
  return envoltura(
    <>
      <circle cx="12" cy="12" r="7.4" />
      <circle cx="12" cy="12" r="2.8" />
      <path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6" />
    </>,
    p
  );
}

/**
 * Progreso: la escalera que sube.
 *
 * También venía del paquete, y era una línea de pulso: el genérico de
 * «actividad», idéntico al de cualquier app de salud. El concepto sigue siendo
 * avanzar, pero dibujado con la regla —solo 90°— se convierte en peldaños, que
 * es además más honesto con lo que mide: el dominio sube a saltos, cuando un
 * tema pasa el umbral, no en una onda continua.
 */
export function GlifoProgreso(p: GlifoProps) {
  return envoltura(
    <path d="M3.4 19.6h5V14.4h5V9.2h5V4.4" />,
    p
  );
}
