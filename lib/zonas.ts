/**
 * LAS ZONAS Y SUS DIRECCIONES.
 *
 * Vive en `lib/` y NO en `marco.tsx` por una razón concreta: `marco.tsx`
 * empieza con `"use client"`, y cuando un componente de servidor importa de un
 * módulo de cliente lo que recibe son REFERENCIAS, no funciones. La página de
 * `/app` es de servidor —ahí está el candado de sesión— y necesita traducir el
 * segmento de la URL a una zona antes de pintar nada. Con el mapa dentro de
 * `marco.tsx` la página reventaba con «zonaDesdeRuta is not a function».
 *
 * Este archivo no lleva directiva, así que sirve a los dos lados.
 */

/* «Juegos» entra entre Práctica y Tutor, y el sitio no es casual: el riel se
   lee como un recorrido —qué estudiar, cómo practicarlo, cómo jugarlo, a quién
   preguntarle— y meterlo al final lo habría dejado como un apéndice. */
export const ZONAS = [
  "Temario",
  "Práctica",
  "Juegos",
  "Tutor",
  "Flashcards",
  "Calendario",
  "Progreso",
] as const;

export type Zona = (typeof ZONAS)[number] | "Cuenta";

/**
 * Cada zona tiene su dirección: `/app/temario`, `/app/practica`…
 *
 * Hasta la Fase 3 la app entera vivía en `/app` y la zona era un `useState`,
 * con tres consecuencias que el alumno sí notaba:
 *
 *  · El botón atrás no volvía a la pantalla anterior: se salía de la app. En
 *    un teléfono, donde atrás es un gesto y no un botón, retroceder te echaba
 *    fuera de la app a media sesión de estudio.
 *  · No se podía enlazar nada. «Mira tu progreso» no tenía link.
 *  · Recargar te devolvía al Temario, estuvieras donde estuvieras.
 *
 * Los rótulos llevan acentos y espacios, así que la dirección no puede ser el
 * rótulo. Se traduce aquí, en un solo sitio y en las dos direcciones.
 */
export const RUTA_DE_ZONA: Record<Zona, string> = {
  Temario: "temario",
  "Práctica": "practica",
  Juegos: "juegos",
  Tutor: "tutor",
  Flashcards: "flashcards",
  Calendario: "calendario",
  Progreso: "progreso",
  Cuenta: "cuenta",
};

const ZONA_DE_RUTA = Object.fromEntries(
  Object.entries(RUTA_DE_ZONA).map(([zona, ruta]) => [ruta, zona as Zona]),
) as Record<string, Zona>;

/** Una dirección desconocida cae en Temario, que es la portada de la app. */
export function zonaDesdeRuta(ruta: string | undefined): Zona {
  return ZONA_DE_RUTA[(ruta ?? "").toLowerCase()] ?? "Temario";
}

/**
 * LOS CUATRO QUE VAN EN LA BARRA DEL TELÉFONO, Y POR QUÉ SON CUATRO.
 *
 * La barra llevaba las siete zonas más Cuenta. Ocho celdas en un teléfono de
 * 390 salen a 48 px cada una, y ahí no cabe «Flashcards» ni «Calendario» ni
 * «Progreso»: el rótulo del activo —el único que se pintaba— se recortaba con
 * puntos suspensivos. «Progre…» en una barra de navegación no se lee como
 * densidad, se lee como algo roto. Está medido en las capturas de la Fase 0.
 *
 * Cuatro destinos más «Más» dan cinco celdas de 75 px, donde el rótulo entero
 * cabe con holgura — y ahora se pintan los cinco, no solo el activo.
 *
 * Los que se quedan son los que se tocan a diario la semana antes del parcial.
 */
export const ZONAS_MOVIL = ["Temario", "Práctica", "Tutor", "Progreso"] as const satisfies readonly Zona[];

/**
 * Lo que vive detrás de «Más».
 *
 * Cuenta va al final: no es un destino de estudio, es donde se sale. Y tiene
 * que estar — sin ella, canjear el código que llega por WhatsApp seguiría sin
 * tener puerta en el teléfono, que es como se paga esto.
 */
export const ZONAS_MAS = ["Juegos", "Flashcards", "Calendario", "Cuenta"] as const satisfies readonly Zona[];
