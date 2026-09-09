/**
 * QUÉ ABRE EL PLAN, dicho en un solo sitio.
 *
 * ── La IA es de pago ──────────────────────────────────────────────────────
 *
 * Sairam, el 8 de septiembre de 2026: «haz que la API de Claude se conecte
 * solo en planes de pago; en plan Free pon algo así como: desactiva el
 * recurso IA». Antes el tutor y «explícamelo de otra forma» se pagaban con
 * saldo y regalaban cinco de cortesía a cualquiera; ahora las tres funciones
 * con IA —tutor, explicación y mapa— exigen el plan `deep`. El saldo sigue
 * mandando DENTRO del plan: es lo que compró, no un permiso.
 *
 * El candado real está en el servidor (`lib/acceso-servidor.ts`); esto es
 * lo que el navegador necesita para no ofrecer un botón que va a rebotar.
 */

export const MENSAJE_IA_FREE =
  "El recurso de IA está desactivado en el plan Free. Actívalo con un plan de pago.";

/** El código que devuelven las rutas de IA cuando el plan no alcanza. */
export const ERROR_PLAN_FREE = "plan_free";

let cache: Promise<boolean> | null = null;

/**
 * ¿Tiene plan de pago? Una sola consulta a `/api/me` por carga de página:
 * la usan el tutor, cada reactivo con «explícamelo» y Progreso, y pedirla
 * en cada uno sería pedir lo mismo diez veces. Si falla, se asume que NO,
 * que es el lado seguro: el servidor lo vuelve a comprobar de todos modos.
 */
export function esDeep(): Promise<boolean> {
  if (!cache) {
    cache = fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !!d?.deep)
      .catch(() => false);
  }
  return cache;
}

/** Tras canjear un código, el plan cambió: se vuelve a preguntar. */
export function olvidarPlan() {
  cache = null;
}
