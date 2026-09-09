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
 *
 * ── LA NAVEGACIÓN DEL PROTOTIPO, Y QUÉ COSTÓ ──────────────────────────────
 *
 * Estas ocho zonas son las de `docs/diseno/prototipos/sai-lab-app-chat.html`,
 * adoptadas tal cual por decisión de Sairam el 2 de septiembre de 2026, con
 * las consecuencias sobre la mesa. Lo que cambió respecto de las siete
 * anteriores:
 *
 *   ENTRAN   Diagnóstico · Notas · Plan semanal · Lo fallado
 *   SE VAN   Temario · Flashcards · Calendario
 *   SIGUEN   Tutor · Casos (antes «Práctica») · Progreso · Juegos
 *
 * Lo que se pierde con las tres que salen, dicho aquí para que nadie lo
 * descubra por accidente:
 *
 *   · TEMARIO era la portada y donde vivía la ponderación ×1.6 —los temas que
 *     más caen en el parcial—. El dato sigue en `lib/dominio.ts` y lo usa
 *     Diagnóstico; lo que desaparece es la pantalla que lo enseñaba entera.
 *   · CALENDARIO llevaba la racha y la cuenta regresiva al parcial. La cuenta
 *     sobrevive en el mini calendario de la franja del Tutor; la racha, no.
 *   · FLASHCARDS desaparece sin sustituto. Sus mazos siguen en el banco.
 *
 * TEMARIO y CALENDARIO ya no están en el código: `temario.tsx`, `agenda.tsx`,
 * `mes.tsx`, `panel.tsx` y `barra.tsx` se borraron —2 264 líneas— después de
 * llevar todo el rediseño compilando sin puerta por la que entrar. Volver a
 * enseñarlas sería reescribirlas, no reconectarlas, y esa es la decisión que
 * se tomó a sabiendas.
 *
 * FLASHCARDS sí sigue en el repo, y por un motivo distinto: sus 154 tarjetas
 * llevan 137 «trampas de redacción» —correcciones al banco de la facultad—
 * que se están volcando a los casos clínicos. Se irá cuando ese trabajo
 * termine, no antes.
 */

/* El orden es el del riel del prototipo, y no es alfabético: el Tutor primero
   porque es donde se llega, y «Lo fallado» pegado a Progreso porque se leen
   juntos —cómo vas y qué te falta—. */
export const ZONAS = [
  "Tutor",
  "Casos",
  "Diagnóstico",
  /* Flashcards: los exámenes completos con tiempo. Sairam los llamó así el 9
     de septiembre de 2026, y el nombre manda aunque por dentro sigan siendo
     `simulacros.tsx` y `/api/simulacros`: el mazo viejo de 154 tarjetas
     (`flashcards.tsx`) no tiene puerta y no es esto. Va pegado a Diagnóstico:
     los dos son «contéstalo como en el examen». Es de pago, pero el free lo
     ve en el riel: lo que no se ve no se compra. */
  "Flashcards",
  "Notas",
  "Plan semanal",
  "Progreso",
  "Lo fallado",
  "Juegos",
  "Mesa",
] as const;

export type Zona = (typeof ZONAS)[number] | "Cuenta";

/**
 * Cada zona tiene su dirección: `/app/tutor`, `/app/casos`…
 *
 * Hasta la Fase 3 la app entera vivía en `/app` y la zona era un `useState`,
 * con tres consecuencias que el alumno sí notaba:
 *
 *  · El botón atrás no volvía a la pantalla anterior: se salía de la app. En
 *    un teléfono, donde atrás es un gesto y no un botón, retroceder te echaba
 *    fuera de la app a media sesión de estudio.
 *  · No se podía enlazar nada. «Mira tu progreso» no tenía link.
 *  · Recargar te devolvía al principio, estuvieras donde estuvieras.
 *
 * Los rótulos llevan acentos y espacios, así que la dirección no puede ser el
 * rótulo. Se traduce aquí, en un solo sitio y en las dos direcciones.
 */
export const RUTA_DE_ZONA: Record<Zona, string> = {
  Tutor: "tutor",
  Casos: "casos",
  "Diagnóstico": "diagnostico",
  Flashcards: "flashcards",
  Notas: "notas",
  "Plan semanal": "plan",
  Progreso: "progreso",
  "Lo fallado": "fallado",
  Juegos: "juegos",
  Mesa: "mesa",
  Cuenta: "cuenta",
};

const ZONA_DE_RUTA = Object.fromEntries(
  Object.entries(RUTA_DE_ZONA).map(([zona, ruta]) => [ruta, zona as Zona]),
) as Record<string, Zona>;

/** Una dirección desconocida cae en el Tutor, que es la portada del prototipo. */
export function zonaDesdeRuta(ruta: string | undefined): Zona {
  return ZONA_DE_RUTA[(ruta ?? "").toLowerCase()] ?? "Tutor";
}

/**
 * EL RÓTULO DE GRUPO DEL RIEL.
 *
 * El prototipo parte la lista en dos con un rótulo —«Tu bloque»— antes de
 * «Plan semanal». No es decorativo: separa lo que haces ahora (tutor, casos,
 * diagnóstico, notas) de cómo vas (plan, progreso, fallado, juegos).
 */
export const ROTULOS_RIEL: Partial<Record<Zona, string>> = {
  "Plan semanal": "Tu bloque",
};

/**
 * LOS CUATRO QUE VAN EN LA BARRA DEL TELÉFONO, Y POR QUÉ SON CUATRO.
 *
 * La barra llevaba las siete zonas más Cuenta. Ocho celdas en un teléfono de
 * 390 salen a 48 px cada una, y ahí no cabe un rótulo entero: el del activo
 * —el único que se pintaba— se recortaba con puntos suspensivos. «Progre…» en
 * una barra de navegación no se lee como densidad, se lee como algo roto.
 * Está medido en las capturas de la Fase 0.
 *
 * Cuatro destinos más «Más» dan cinco celdas de 75 px, donde el rótulo entero
 * cabe con holgura — y se pintan los cinco, no solo el activo.
 *
 * «Plan semanal» no cabe ni con cinco celdas, así que va detrás de «Más».
 */
export const ZONAS_MOVIL = ["Tutor", "Casos", "Progreso", "Lo fallado"] as const satisfies readonly Zona[];

/**
 * Lo que vive detrás de «Más».
 *
 * Cuenta va al final: no es un destino de estudio, es donde se sale. Y tiene
 * que estar — sin ella, canjear el código que llega por WhatsApp seguiría sin
 * tener puerta en el teléfono, que es como se paga esto.
 */
export const ZONAS_MAS = ["Diagnóstico", "Flashcards", "Notas", "Plan semanal", "Juegos", "Mesa", "Cuenta"] as const satisfies readonly Zona[];
