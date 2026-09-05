/**
 * Los números de la Mesa de estudio.
 *
 * Viven aquí y no en la ruta porque un archivo de ruta de Next SOLO puede
 * exportar sus verbos y un puñado de nombres reservados: `export const LUGARES`
 * ahí compila en desarrollo y revienta el build de producción con «Property
 * 'LUGARES' is incompatible with index signature». Lo cazó `tsc` contra los
 * tipos generados, no yo.
 */

/** Lugares por mesa, incluido quien la creó. Es el número del catálogo. */
export const LUGARES = 12;

/** Máximo de casos por mazo. */
export const CASOS_POR_MAZO = 60;
