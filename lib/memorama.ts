import { FARMACOS, type Farmaco } from "@/lib/farmacos";

/**
 * EL MEMORAMA: fármaco ↔ mecanismo.
 *
 * De todos los pares que se podían formar con los datos que hay —clase,
 * sistema, vía, efecto adverso— este es el único que enseña lo que de verdad se
 * pregunta. «Atropina ↔ antagonista muscarínico» es un reactivo entero; «
 * Atropina ↔ IV» es un dato suelto que no distingue de otros veinte fármacos.
 *
 * ── Lo que este juego NO hace ──────────────────────────────────────────────
 *
 * No toca el dominio, y no es un descuido. El dominio sale de RESOLVER: una
 * viñeta delante y la respuesta sacada de la nada. Aquí se reconoce entre doce
 * cartas destapadas, que es la forma más fácil de recordar algo — y contarlo
 * como dominio inflaría la única cifra que la app promete no inflar.
 *
 * Tampoco cuenta para la racha. Las flashcards sí cuentan, porque exigen
 * contestar de memoria antes de voltear; aquí basta con acordarse de dónde
 * estaba la carta.
 */

export type Par = {
  /** Sirve de clave: dos cartas del mismo par lo comparten. */
  id: string;
  farmaco: string;
  mecanismo: string;
};

export type Carta = {
  /** Único por carta, para que React no confunda las dos mitades de un par. */
  id: string;
  par: string;
  cara: "farmaco" | "mecanismo";
  texto: string;
};

/** Cuántos pares por partida. Doce cartas caben en un teléfono en 3×4. */
export const PARES_POR_PARTIDA = 6;

/**
 * Elige pares que NO SE PUEDAN CONFUNDIR ENTRE SÍ.
 *
 * Dos fármacos con el mismo mecanismo —y los hay, es un temario de
 * farmacología— harían una partida sin solución única: el alumno emparejaría
 * bien y el juego se lo daría por mal. Se descarta el segundo de cada
 * mecanismo repetido antes de sortear.
 *
 * `parcial` filtra por si algún día se quiere una partida del parcial que toca;
 * sin él entra el temario completo.
 */
export function pares(
  cuantos = PARES_POR_PARTIDA,
  fuente: Farmaco[] = FARMACOS,
  azar: () => number = Math.random
): Par[] {
  const vistos = new Set<string>();
  const posibles: Par[] = [];

  for (const f of fuente) {
    const clave = f.mecanismo.trim().toLowerCase();
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);
    posibles.push({ id: f.nombre, farmaco: f.nombre, mecanismo: f.mecanismo });
  }

  return barajar(posibles, azar).slice(0, cuantos);
}

/** Las doce cartas de una partida, ya revueltas. */
export function reparte(losPares: Par[], azar: () => number = Math.random): Carta[] {
  const cartas: Carta[] = [];
  for (const p of losPares) {
    cartas.push({ id: `${p.id}·f`, par: p.id, cara: "farmaco", texto: p.farmaco });
    cartas.push({ id: `${p.id}·m`, par: p.id, cara: "mecanismo", texto: p.mecanismo });
  }
  return barajar(cartas, azar);
}

/**
 * Fisher-Yates, que reparte plano.
 *
 * El `sort(() => Math.random() - .5)` que se ve por todas partes NO baraja: el
 * comparador es incoherente y el resultado depende del algoritmo de orden del
 * navegador. En una partida de doce cartas eso se nota — hay posiciones que
 * salen mucho más que otras.
 */
function barajar<T>(lista: T[], azar: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * La puntuación: cuántos intentos de más hizo.
 *
 * Con seis pares, el mínimo teórico son seis destapes dobles si tuviera
 * memoria perfecta desde la primera carta — imposible en la práctica, porque
 * las dos primeras siempre son a ciegas. Se cuenta contra ese mínimo igual,
 * porque lo que interesa no es la nota sino si mejora entre partidas.
 */
export function limpieza(intentos: number, cuantosPares: number): number {
  if (intentos <= 0) return 0;
  return Math.round((cuantosPares / intentos) * 100);
}
