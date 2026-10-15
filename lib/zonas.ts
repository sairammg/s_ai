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
  /* Exámenes Simulacros: los exámenes completos con tiempo. Se llamaron
     «Simulacros» y después «Flashcards» el mismo 9 de septiembre de 2026;
     Sairam fijó este rótulo al verlo en producción. Va pegado a Diagnóstico:
     los dos son «contéstalo como en el examen». Es de pago, pero el free lo
     ve en el riel: lo que no se ve no se compra. */
  "Exámenes Simulacros",
  "Notas",
  "Plan semanal",
  "Progreso",
  "Lo fallado",
  "Juegos",
  "Mesa",
  /* La portada de «Practicar»: el índice de las cinco formas de practicar.
     No sale en la navegación como zona propia — es a donde lleva tocar el
     destino. */
  "Practicar",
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
  "Exámenes Simulacros": "simulacros",
  Notas: "notas",
  "Plan semanal": "plan",
  Progreso: "progreso",
  "Lo fallado": "fallado",
  Juegos: "juegos",
  Mesa: "mesa",
  Practicar: "practicar",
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
 * LOS CINCO DESTINOS DE LA NAVEGACIÓN.
 *
 * Sairam, 14 de octubre de 2026: «cuesta encontrar las cosas». El riel había
 * llegado a once destinos sueltos, y en el teléfono siete vivían detrás de
 * «Más» —entre ellos Exámenes Simulacros, que es lo que se vende, y Cuenta,
 * que es donde se canjea el código—. Cinco formas de contestar preguntas
 * (Casos, Diagnóstico, Simulacros, Juegos, Lo fallado) iban como hermanas de
 * Notas y de la Mesa, sin nada que dijera que son lo mismo.
 *
 * Ahora la navegación enseña cinco destinos, y cada zona cuelga de uno. Las
 * zonas y sus direcciones no cambian —`/app/simulacros` sigue funcionando—:
 * lo que cambia es por qué puerta se entra. Dentro de un destino con varias
 * zonas, una fila de pestañas pasa de una a otra.
 *
 * Con cinco caben todos en la barra del teléfono con su nombre entero, y
 * «Más» desaparece.
 */
export const DESTINOS = ["Tutor", "Practicar", "Mi avance", "Estudio"] as const;

/** Cuenta va aparte en el riel —al pie, no es un destino de estudio— pero en
    la barra del teléfono es la quinta celda. */
export type Destino = (typeof DESTINOS)[number] | "Cuenta";

/** Las zonas de cada destino, en el orden de sus pestañas. */
export const ZONAS_DE: Record<Destino, readonly Zona[]> = {
  Tutor: ["Tutor"],
  Practicar: ["Practicar", "Casos", "Diagnóstico", "Exámenes Simulacros", "Juegos", "Lo fallado"],
  "Mi avance": ["Progreso", "Plan semanal"],
  Estudio: ["Notas", "Mesa"],
  Cuenta: ["Cuenta"],
};

/** A dónde lleva tocar el destino: su primera zona. */
export function portadaDe(d: Destino): Zona {
  return ZONAS_DE[d][0];
}

/** De qué destino cuelga una zona: es el que se enciende en la navegación. */
export function destinoDe(z: Zona): Destino {
  for (const d of [...DESTINOS, "Cuenta"] as const) if (ZONAS_DE[d].includes(z)) return d;
  return "Tutor";
}

/** El rótulo de una zona en las pestañas, donde «Exámenes Simulacros» no cabe
    junto a sus cuatro hermanas en un teléfono. */
export const ROTULO_CORTO: Partial<Record<Zona, string>> = {
  "Exámenes Simulacros": "Simulacros",
};
