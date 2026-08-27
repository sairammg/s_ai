/**
 * Los tres planes, en un solo sitio.
 *
 * Vivían escritos a mano: `$199` estaba en `muro.tsx` y la landing repetía el
 * mismo número por su cuenta. Un precio duplicado es un precio que algún día
 * dice dos cosas distintas, y este en concreto es una promesa a quien paga.
 *
 * El orden del arreglo ES el orden en pantalla. El del medio va marcado y no
 * es casualidad que sea el de en medio: una tarjeta elevada entre dos planas
 * es lo que hace que se lea como la recomendada sin escribir «recomendada».
 */

import { CASOS_CLINICOS, PREGUNTAS, masDe } from "@/lib/banco";

export type Plan = {
  id: "parcial" | "semestre" | "semestre-ia";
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
    id: "parcial",
    distintivo: "más barato",
    nombre: "Un parcial",
    que: "Para el que ya viene encarrilado y solo trae uno flojo.",
    precio: 199,
    incluye: [
      "Los temas de un parcial, completos",
      "Casos clínicos y preguntas de ese parcial",
      "Flashcards con las trampas de redacción",
    ],
    manda: false,
  },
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

const WHATSAPP = "528110094890";

/**
 * El mensaje que se abre en WhatsApp.
 *
 * Lleva el avance del alumno porque eso es lo que convierte un «cuánto
 * cuesta» en una conversación: llega diciendo en qué va y qué trae flojo, y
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
  const lineas = [
    `Hola, quiero el plan «${plan.nombre}» de Farmacología 🧠`,
    "",
  ];

  const avance: string[] = [];
  if (ctx.dominio != null) avance.push(`• Dominio general: ${ctx.dominio}%`);
  if (ctx.foco) avance.push(`• Lo que traigo más flojo: ${ctx.foco}`);
  if (avance.length) lineas.push("Así voy hasta ahora:", ...avance, "");

  lineas.push(
    `${plan.nombre} — ${precioLargo(plan)}.`,
    "Pago por transferencia: ¿me pasas tu cuenta o CLABE?",
    "",
    "— Enviado desde s_ai"
  );

  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lineas.join("\n"))}`;
}
