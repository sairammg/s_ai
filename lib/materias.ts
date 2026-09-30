/**
 * LAS MATERIAS, Y QUÉ SE COMPRA DE CADA UNA.
 *
 * Hasta septiembre de 2026 la app era de una sola materia y no hacía falta
 * decirlo en ningún lado: todo lo que había era Farmacología. Con Patología
 * Clínica y Semiología en el temario, «la materia» pasa a ser un dato, y este
 * archivo es el único sitio donde vive.
 *
 * ── Dos conceptos que NO son el mismo, y por eso tienen dos nombres ────────
 *
 * MATERIA (`lib/temario.ts`) es lo que el alumno elige en el conmutador: hay
 * cuatro —Teoría de Farmacología, Lab de Farmacología, Patología y
 * Semiología—, cada una con su temario y su banco.
 *
 * ACCESO (aquí) es lo que se VENDE: hay tres. Teoría y Lab de Farmacología son
 * dos materias y un solo acceso, porque así se ha cobrado siempre —un código
 * abría las dos— y partirlas ahora le quitaría la mitad del banco a quien ya
 * pagó.
 *
 * Mantenerlos separados es lo que evita el error que documenta
 * `lib/planes.ts`: se vendió «Un parcial» sin que existiera forma de abrir un
 * parcial, y hubo que retirar el plan. Aquí la regla es la contraria — si algo
 * no está en esta lista, no se puede vender.
 *
 * ── El comodín ────────────────────────────────────────────────────────────
 *
 * `todas` no es una materia: es un acceso que abre las tres. Es lo que compró
 * todo el que canjeó un código antes de esta migración —«el semestre»— y por
 * eso es el valor al que se convierten los renglones viejos de `accesos`.
 * Sigue siendo vendible: es el plan de semestre completo.
 */

/** Lo que se compra. Uno por unidad de venta, ni uno más. */
export type Acceso = "farmacologia" | "patologia" | "semiologia";

/** El acceso que abre las tres materias. No es una materia: no la busques. */
export const TODAS = "todas";

/** Lo que puede haber guardado en `accesos.materia`. */
export type AccesoGuardado = Acceso | typeof TODAS;

export const ACCESOS: Record<Acceso, {
  /** Como se le nombra al alumno en el muro y en la cuenta. */
  nombre: string;
  /**
   * Las claves de banco de `/api/contenido` que abre este acceso.
   *
   * Es la lista que usa el recorte: un banco que no esté en ninguna se queda
   * cerrado para todos, que es el lado seguro. Ver `ACCESO_DE_BANCO`.
   */
  bancos: string[];
  /**
   * El archivo de `data/` del que sale su banco, o `null` cuando el banco no
   * vive en un archivo propio —Farmacología, que reparte el suyo entre
   * `contenido.json` y los dos del Farmadle, y lo carga `/api/contenido` a
   * mano desde que existe—.
   */
  archivo: string | null;
}> = {
  farmacologia: {
    nombre: "Farmacología",
    bancos: ["CASOS", "CASOS_TEORIA", "DR_CASOS", "FLASHCARDS", "CASOS_FARMADLE"],
    archivo: null,
  },
  patologia: {
    nombre: "Patología Clínica",
    bancos: ["PATO_CASOS"],
    archivo: "contenido-patologia.json",
  },
  semiologia: {
    nombre: "Semiología",
    bancos: ["SEMIO_CASOS"],
    archivo: "contenido-semiologia.json",
  },
};

export const IDS_ACCESO = Object.keys(ACCESOS) as Acceso[];

/**
 * De qué acceso depende cada banco. Se DERIVA de `ACCESOS` en vez de
 * escribirse aparte: dos listas que dicen lo mismo son dos listas que algún
 * día dicen cosas distintas, y aquí la que se equivoque regala banco.
 */
export const ACCESO_DE_BANCO: Record<string, Acceso> = Object.fromEntries(
  IDS_ACCESO.flatMap((id) => ACCESOS[id].bancos.map((b) => [b, id] as const))
);

/** ¿Es un acceso de los que existen? Para no confiar en lo que llegue por URL. */
export function esAcceso(x: unknown): x is Acceso {
  return typeof x === "string" && x in ACCESOS;
}

/**
 * ¿Viene ABIERTO este banco en la respuesta de `/api/contenido`? Es lo que
 * decide, en el navegador, si una ronda recortada lleva muro.
 *
 * Antes cada pantalla miraba `datos.deep`, que significa Farmacología: con un
 * banco de Patología eso le enseñaría el muro a quien compró Patología, o se
 * lo quitaría a quien solo tiene Farmacología. Aquí se mira la materia DEL
 * banco. Si la respuesta no trae el desglose —un servidor anterior a este
 * cambio—, se cae a `deep` solo para los bancos de Farmacología, que es lo
 * único que esa bandera dijo nunca; cualquier otro va cerrado.
 */
export function bancoAbierto(
  datos: { deep?: unknown; materias?: Record<string, { abierta?: unknown } | undefined> } | null | undefined,
  banco: string
): boolean {
  const acceso = ACCESO_DE_BANCO[banco];
  if (!acceso) return false;
  const desglose = datos?.materias?.[acceso];
  if (desglose) return !!desglose.abierta;
  return acceso === "farmacologia" && !!datos?.deep;
}

/**
 * ¿Este conjunto de accesos abre esa materia?
 *
 * Un solo sitio para la pregunta, porque tiene una trampa: hay que aceptar
 * también el comodín. Repartida por las rutas, la primera que se olvide de
 * `todas` le cierra el banco a quien compró el semestre completo.
 */
export function abre(otorgados: Set<string>, acceso: Acceso): boolean {
  return otorgados.has(acceso) || otorgados.has(TODAS);
}
