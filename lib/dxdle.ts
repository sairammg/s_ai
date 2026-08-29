import { normalizar } from "./practica";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * DXDLE — el caso del día, pista a pista
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Estructura de doctordle: se abre una pista, el alumno escribe un
 * diagnóstico, y si no atina se abre la siguiente. Cuando acierta —o se le
 * acaban las pistas— pasa a decir con qué se trata.
 *
 * ── Por qué son dos fases y no una ────────────────────────────────────────
 *
 * Porque son dos conocimientos distintos y fallan por separado. Reconocer la
 * gota y saber que en la crisis va colchicina y NO alopurinol son dos cosas, y
 * el examen pregunta la segunda. Un juego que solo pidiera el diagnóstico
 * dejaría fuera justo la parte de farmacología.
 *
 * ── El contenido no vive aquí ─────────────────────────────────────────────
 *
 * Los casos están en `data/casos-dx.json`, fuera de `/public`, y llegan por
 * `/api/contenido` como todo lo demás. Este archivo solo sabe elegir el del
 * día y comparar respuestas.
 */

export type CasoDx = {
  tema: string;
  parcial: string;
  pistas: string[];
  enfermedad: string;
  alias?: string[];
  tratamiento: string[];
  trampa?: string;
};

/*
 * Aquí puse un `INTENTOS_DX = 4` y lo borré: mentía. El número de intentos no
 * es una constante, es cuántas pistas tenga ESE caso —de tres a seis según lo
 * que escriba Sairam—, y un caso de tres pistas con un tope de cuatro habría
 * dejado un intento que no abre nada. El límite lo pone el propio caso.
 */

/**
 * El caso de hoy, igual para todos.
 *
 * Con la fecha local como semilla: el juego del día tiene que ser el mismo
 * para dos alumnos que se lo cuentan en el pasillo, y tiene que cambiar a
 * medianoche de Monterrey, no a medianoche UTC —que allí son las seis de la
 * tarde y el caso cambiaría a media tarde de estudio.
 */
export function casoDelDia(casos: CasoDx[], hoy = new Date()): CasoDx | null {
  if (!casos.length) return null;
  const clave =
    hoy.getFullYear() * 10000 + (hoy.getMonth() + 1) * 100 + hoy.getDate();
  // Un revoltijo barato pero suficiente: sin él, días seguidos caen en casos
  // seguidos del archivo y el banco se recorre en orden.
  let x = clave;
  x = (x ^ 61) ^ (x >>> 16);
  x = x + (x << 3);
  x = x ^ (x >>> 4);
  x = Math.imul(x, 0x27d4eb2d);
  x = x ^ (x >>> 15);
  return casos[Math.abs(x) % casos.length];
}

/** ¿La respuesta escrita coincide con alguna de las formas válidas? */
function coincide(valor: string, formas: string[]): boolean {
  const n = normalizar(valor);
  if (n.length < 3) return false;
  return formas.some((f) => {
    const nf = normalizar(f);
    if (!nf) return false;
    if (nf === n) return true;
    // La misma tolerancia que en Práctica: «colchic» vale por «colchicina».
    // Cinco letras de piso para que «a» no valga por «amoxicilina».
    return nf.length >= 5 && n.length >= 5 && (nf.startsWith(n) || n.startsWith(nf));
  });
}

/** ¿Acertó el diagnóstico? */
export function esDiagnostico(caso: CasoDx, valor: string): boolean {
  return coincide(valor, [caso.enfermedad, ...(caso.alias ?? [])]);
}

/**
 * ¿Acertó UN tratamiento? Devuelve cuál, para poder tacharlo de la lista.
 *
 * Se acepta cualquiera de los válidos, no uno concreto: en la crisis de gota
 * valen colchicina, AINE y glucocorticoide, y exigir el que el autor escribió
 * primero sería calificar el orden del archivo, no lo que sabe el alumno.
 */
export function esTratamiento(caso: CasoDx, valor: string): string | null {
  return caso.tratamiento.find((t) => coincide(valor, [t])) ?? null;
}
