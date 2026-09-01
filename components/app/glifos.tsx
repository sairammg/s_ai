"use client";

/**
 * Los glifos que el producto necesita y el paquete no trae.
 *
 * El sistema lo autoriza: «No hay librería externa y no se introduce ninguna:
 * un glifo que falte se dibuja y se suma». Se dibujan aquí, y no dentro de
 * `components/sai/`, para que el paquete siga siendo copiable tal cual.
 *
 * Misma especificación que los 13 originales: caja de 24, trazo 1.35, remates y
 * uniones redondos, sin relleno, color heredado.
 */

const BASE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.35,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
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
      style={{ display: "block", flexShrink: 0, ...style }}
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
      <circle cx="12" cy="8.4" r="3.6" />
      <path d="M4.8 20.2a7.4 7.4 0 0 1 14.4 0" />
    </>,
    p
  );
}

/** Salir: la puerta y la flecha que se va. */
export function GlifoSalir(p: GlifoProps) {
  return envoltura(
    <>
      <path d="M14.4 4.6H6.2a1.6 1.6 0 0 0-1.6 1.6v11.6a1.6 1.6 0 0 0 1.6 1.6h8.2" />
      <path d="M13.4 12h8M18.2 8.6l3.2 3.4-3.2 3.4" />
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
      <path d="M9.2 6.8h11M9.2 12h11M9.2 17.2h7.4" />
      <path d="M4.4 6.8h.02M4.4 12h.02M4.4 17.2h.02" />
    </>,
    p
  );
}

/** Flashcards: dos tarjetas encimadas. */
export function GlifoFlashcards(p: GlifoProps) {
  return envoltura(
    <>
      <rect x="3.4" y="6.6" width="13" height="11" rx="2.4" />
      <path d="M7.6 4.4h9.8a3 3 0 0 1 3 3v8.4" />
    </>,
    p
  );
}

/** Tutor: un globo de conversación. El paquete no trae glifo de chat. */
export function GlifoTutor(p: GlifoProps) {
  return envoltura(
    <>
      <path d="M20.6 12.4c0 3.9-3.7 7-8.3 7-1 0-2-.15-2.9-.42L4.4 20.4l1.5-3.7C4.9 15.5 4.3 14 4.3 12.4c0-3.87 3.72-7 8.3-7s8 3.13 8 7Z" />
      <path d="M9.4 12.4h.02M12.6 12.4h.02M15.8 12.4h.02" />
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
      <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.4" />
      <circle cx="8.6" cy="8.6" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15.4" cy="15.4" r="1.3" fill="currentColor" stroke="none" />
    </>,
    p
  );
}
