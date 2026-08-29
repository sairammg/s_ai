import { FARMACOS, type Farmaco } from "./farmacos";

/*
 * Aquí vivía el motor del Farmadle tipo Wordle: la lista de atributos, la
 * comparación celda por celda con sus verdes y amarillos, el mapa de sistemas
 * vecinos, el pozo filtrado por parcial y el barajado con semilla para el
 * fármaco del día.
 *
 * Se fue con el juego. Sairam lo probó y dijo «no se entiende, es ambiguo a
 * pesar de tener instrucciones» — y para jugarlo había que saberse ya el
 * mecanismo, la vía y el efecto adverso de un fármaco elegido por ti para
 * deducir los de otro que no conoces. Todo eso está en el historial si algún
 * día hace falta.
 */

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL FARMADLE DE PISTAS
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── Qué sustituye, y por qué ──────────────────────────────────────────────
 *
 * El juego anterior era una rejilla tipo Wordle: tirabas con un fármaco
 * cualquiera y te decía, columna por columna, qué tenía en común con el
 * secreto. Sairam lo probó y el veredicto fue «no se entiende, es ambiguo a
 * pesar de tener instrucciones».
 *
 * Tenía razón, y el motivo no es la explicación: es que para jugarlo hay que
 * saber PRIMERO el mecanismo, la vía y el efecto adverso de un fármaco que
 * eliges tú, para deducir los de otro que no conoces. Es un juego de
 * eliminación para quien ya se sabe el temario — justo lo contrario de lo que
 * necesita alguien estudiando.
 *
 * Ahora las pistas se dan, de vago a evidente, y solo hay que nombrarlo.
 *
 * ── Las pistas NO SE INVENTAN ─────────────────────────────────────────────
 *
 * Cada una es un campo que ya está escrito en `FARMACOS`: la indicación, el
 * sistema, la clase, la vía, el efecto adverso y el mecanismo. Lo único que
 * pongo yo es la frase que los envuelve, que es redacción y no farmacología.
 * Si un dato está mal, está mal en el banco y se corrige ahí una vez.
 *
 * ── El orden ──────────────────────────────────────────────────────────────
 *
 *   1. para qué lo toma   lo que diría el paciente
 *   2. la familia         ya acota mucho: betabloqueador, opioide…
 *   3. el sistema         dónde actúa
 *   4. la vía             estrecha poco, pero descarta
 *   5. el efecto adverso  casi lo canta
 *   6. el mecanismo       lo canta
 *
 * El mecanismo va al final a propósito: es la pista que un alumno que estudió
 * reconoce de inmediato, y ponerla antes haría que las cinco anteriores no se
 * llegaran a leer nunca.
 */

/**
 * Dónde ocurre. Es AMBIENTACIÓN, no dato clínico: da igual para la respuesta.
 * Está para que se lea como un caso y no como una ficha, que es lo que Sairam
 * pidió — «como si te lo dijera un paciente».
 *
 * Se elige por el nombre del fármaco y no al azar: el mismo fármaco tiene que
 * leerse igual las dos veces que salga, o parece otro caso.
 */
const ESCENARIOS = [
  "tu consultorio",
  "un centro de salud de una comunidad rural",
  "urgencias de un hospital público",
  "la consulta externa de un hospital privado",
  "una brigada de salud",
];

function escenarioDe(nombre: string): string {
  let h = 0;
  for (let i = 0; i < nombre.length; i++) h = (h * 31 + nombre.charCodeAt(i)) | 0;
  return ESCENARIOS[Math.abs(h) % ESCENARIOS.length];
}

/**
 * Baja la inicial para que el dato entre en una frase… salvo si es una sigla.
 *
 * Mi primera versión hacía `.toLowerCase()` a secas y el banco está lleno de
 * siglas: «SNC» quedaba en «snc», «AINE» en «aine», «IECA» en «ieca» y «HTA /
 * arritmia» en «hTA / arritmia». Cuatro datos correctos escritos mal por una
 * comodidad de redacción.
 *
 * La regla: si la primera palabra está toda en mayúsculas, no se toca.
 */
function enFrase(s: string): string {
  const primera = s.split(/[\s/]/)[0] ?? "";
  if (primera.length >= 2 && primera === primera.toUpperCase()) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Las pistas de un fármaco, de la más vaga a la que lo canta. */
export function pistasDe(f: Farmaco): string[] {
  const donde = escenarioDe(f.nombre);

  // La primera cambia de voz según la vía: un paciente cuenta lo que toma en
  // casa, pero nadie dice «lo tomo para el paro». Si no es oral, el caso se
  // narra desde el lado de quien lo indica.
  const apertura =
    f.via === "VO"
      ? `Acude un paciente a ${donde} y te comenta que lleva días tomando algo para ${enFrase(f.indicacion)}.`
      : `En ${donde} recibes un caso en el que se está usando un fármaco para ${enFrase(f.indicacion)}.`;

  /*
   * De la segunda en adelante, el dato va ROTULADO y no metido en una frase.
   *
   * Escribí «corresponde a la familia de los ${clase}» y salía «la familia de
   * los benzodiacepina» —femenino— y «la familia de los aine». Concordar
   * género y número con veintidós clases que además incluyen siglas es pelear
   * una batalla que no hace falta: rotulado, cualquier valor que Sairam
   * escriba mañana entra bien sin tocar el código.
   *
   * Y se lee como lo que es: la ficha del fármaco, destapada de una en una.
   */
  return [
    apertura,
    `Familia: ${f.clase}.`,
    `Sistema: ${f.sistema}.`,
    `Vía: ${f.via}.`,
    `Efectos adversos: ${f.efectoAdverso}.`,
    `Mecanismo: ${f.mecanismo}.`,
  ];
}

/** El fármaco de hoy, igual para todos y estable hasta medianoche local. */
export function farmacoDelDia(pozo: Farmaco[], hoy = new Date()): Farmaco | null {
  if (!pozo.length) return null;
  const clave = hoy.getFullYear() * 10000 + (hoy.getMonth() + 1) * 100 + hoy.getDate();
  let x = clave;
  x = (x ^ 61) ^ (x >>> 16);
  x = x + (x << 3);
  x = x ^ (x >>> 4);
  x = Math.imul(x, 0x27d4eb2d);
  x = x ^ (x >>> 15);
  return pozo[Math.abs(x) % pozo.length];
}
