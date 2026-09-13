/**
 * Los tres planes, en un solo sitio.
 *
 * Vivían escritos a mano: `$199` estaba en `muro.tsx` y la landing repetía el
 * mismo número por su cuenta. Un precio duplicado es un precio que algún día
 * dice dos cosas distintas, y este en concreto es una promesa a quien paga.
 *
 * El orden del arreglo ES el orden en pantalla, y el marcado se dibuja elevado.
 *
 * ── Por qué son DOS y no tres ──────────────────────────────────────────────
 *
 * Había un tercero, «Un parcial» por $199, y se quitó porque NO SE PODÍA
 * ENTREGAR. El modelo de accesos solo conoce dos tipos —`free` y `deep`— y
 * `/api/contenido` recorta con esa única bandera: no existe forma de abrir un
 * parcial y dejar los otros dos cerrados.
 *
 * Venderlo habría obligado a otorgar `deep` al canjear el código, o sea a
 * regalar el semestre completo por 199 y hundir el plan de 299. Un plan que la
 * app no sabe cumplir no es un plan barato: es una promesa rota con el primero
 * que lo compre.
 *
 * Si algún día se quiere de vuelta, lo que falta NO es esta lista: es un tipo
 * de acceso nuevo en `accesos`, su columna de parcial, y el filtro
 * correspondiente en `/api/contenido`.
 */

import { CASOS_CLINICOS, PREGUNTAS, masDe } from "@/lib/banco";

export type Plan = {
  id: "semestre" | "semestre-ia";
  /** El distintivo de la pestaña. `null` en los que no llevan. */
  distintivo: string | null;
  nombre: string;
  /** Qué es, en una línea que el alumno entienda sin saber cómo funciona la app. */
  que: string;
  precio: number;
  /**
   * Lo que incluye.
   *
   * Tres viñetas en los dos primeros: más son una tabla y menos no convence.
   * El de arriba lleva cinco A PROPÓSITO — es el que tiene que justificar
   * costar 2.7× el de en medio, y la lista más larga es parte del argumento.
   * La rejilla lo aguanta: el botón se empuja al fondo con `margin-top: auto`,
   * así que los tres quedan alineados aunque las listas midan distinto.
   */
  incluye: string[];
  /** El que se dibuja elevado. Solo uno puede ser `true`. */
  manda: boolean;
};

export const MONEDA = "MXN";

export const PLANES: Plan[] = [
  {
    id: "semestre",
    distintivo: "el que casi todos eligen",
    nombre: "Semestre completo",
    que: "Los tres parciales y el banco entero, hasta el ordinario.",
    precio: 299,
    incluye: [
      `${masDe(PREGUNTAS)} preguntas de examen`,
      `${masDe(CASOS_CLINICOS)} casos clínicos con desglose`,
      "El mapa de estudio ordenado por lo que más te pesa",
    ],
    manda: true,
  },
  {
    id: "semestre-ia",
    distintivo: "mejor valor",
    nombre: "Semestre + tutor",
    que: "Todo el banco, y alguien a quien preguntarle a las dos de la mañana.",
    precio: 799,
    /*
     * Las cinco líneas son cosas que la app YA hace; ninguna se inventó para
     * llenar la tarjeta. Comprobado una por una en el código:
     *
     * - 400 y no 100: el tutor NO exige plan, solo saldo, así que este nivel no
     *   vende acceso — vende que no se te acabe. Con 400, un alumno que resuelva
     *   diez reactivos al día y falle un tercio no llega ni a la mitad antes del
     *   parcial. Ese es el argumento, y el número lo respalda la base: el saldo
     *   se descuenta en `gastar_explicacion`, no en el navegador.
     * - Lo del banco delante es literal: `/api/explicar` recibe la viñeta, lo que
     *   el alumno eligió y la explicación del banco EN EL CONTEXTO. Reformula lo
     *   que se le da; no recuerda farmacología. Es la diferencia entre un aclarón
     *   confiable y una alucinación con bata, y es lo único que de verdad
     *   distingue a este tutor de abrir ChatGPT.
     * - Releer no cobra: `/api/hilos` nunca llama a `gastar_explicacion`.
     *   Comprobado, no supuesto.
     * - El asistente configurable es `perfil_ia`: el alumno dice qué se le atora,
     *   si prefiere una analogía o el paso a paso, y qué tan larga la quiere.
     */
    incluye: [
      "Todo lo del semestre completo",
      "400 explicaciones con el tutor: en la práctica, no se te acaban",
      "El tutor tiene la explicación del banco delante, así que la reformula en vez de inventarla",
      "Tus conversaciones quedan guardadas, y releerlas no gasta saldo",
      "El asistente explica como tú le pediste: analogía o paso a paso, corto o amplio",
    ],
    manda: false,
  },
];

/** «$199 MXN», en un solo formato para toda la app. */
export function precioLargo(p: Plan) {
  return `$${p.precio} ${MONEDA}`;
}

/** El WhatsApp de Sairam, donde se cobra. Un solo sitio para toda la app. */
export const WHATSAPP = "528110094890";

/**
 * Un enlace a WhatsApp con el mensaje ya escrito. Lo usan el muro, la
 * pantalla de planes y la portada: antes cada uno armaba su URL y la portada
 * ni siquiera llegaba a WhatsApp —«Consigue Plus» mandaba a crear cuenta—.
 *
 * Va como `href` en un `<a target="_blank">`, no en `window.open`: en el
 * teléfono, Safari y el WhatsApp del sistema bloquean a veces la ventana
 * que abre un script, y un enlace de verdad nunca. Sairam, 12 de septiembre
 * de 2026: «arregla el link de que al contratar un plan pueda mandarme
 * mensaje a mi WhatsApp».
 */
export function enlaceWhatsAppTexto(lineas: string[]) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lineas.join("\n"))}`;
}

/**
 * El mensaje que se abre en WhatsApp.
 *
 * Lleva el avance del alumno porque eso es lo que convierte un «cuánto
 * cuesta» en una conversación: llega diciendo en qué va y qué trae débil, y
 * del otro lado se puede contestar algo útil en vez de un precio.
 *
 * El dominio y el foco pueden faltar —un alumno que nunca practicó no tiene
 * ninguno de los dos— y entonces esas líneas no se escriben, en vez de
 * mandar «Dominio: null».
 */
export function enlaceWhatsApp(
  plan: Plan,
  ctx: { dominio?: number | null; foco?: string | null } = {}
) {
  /*
   * SIN EMOJI. El mismo motivo que en `muro.tsx`, y este es el OTRO sitio
   * desde donde sale el mensaje —la pantalla de planes—, así que arreglar solo
   * el muro habría dejado la mitad rota.
   *
   * Medido en la URL que devuelve WhatsApp: `í`, `•`, `«` y `—` —de dos y tres
   * bytes— llegan intactos; un emoji, que son cuatro y va como par suplente,
   * llega como U+FFFD. `encodeURIComponent` lo codifica bien y así sale de
   * aquí: lo pierde la redirección de `wa.me` a `api.whatsapp.com`, que
   * reescribe la cadena —cambia los `%20` por `+`— y por el camino tira lo que
   * no cabe en el plano básico.
   */
  const lineas = [
    `Hola, quiero el plan «${plan.nombre}» de Farmacología.`,
    "",
  ];

  const avance: string[] = [];
  if (ctx.dominio != null) avance.push(`• Dominio general: ${ctx.dominio}%`);
  if (ctx.foco) avance.push(`• Lo que traigo más débil: ${ctx.foco}`);
  if (avance.length) lineas.push("Así voy hasta ahora:", ...avance, "");

  lineas.push(
    `${plan.nombre} — ${precioLargo(plan)}.`,
    "Pago por transferencia: ¿me pasas tu cuenta o CLABE?",
    "",
    "— Enviado desde s_ai"
  );

  return enlaceWhatsAppTexto(lineas);
}
