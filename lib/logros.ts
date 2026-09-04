/**
 * LA RACHA, EL AÑO Y LOS LOGROS.
 *
 * Pantalla 15 del catálogo. Como el plan de la semana, no se guarda nada: todo
 * sale de `leerDias()` y `leerProgreso()`, que ya viven en la cuenta.
 *
 * Y como el plan, eso no es una economía sino la única forma honesta de
 * hacerlo. Un logro guardado en su propia tabla puede quedarse encendido
 * después de que el dato que lo justificaba cambió —el alumno borra su avance y
 * el logro sigue ahí—, y entonces la app estaría felicitando por algo que ya no
 * es cierto. Derivado no puede: si el número baja, el logro se apaga.
 *
 * ── Lo que NO está, y por qué ──────────────────────────────────────────────
 *
 * El catálogo pone bajo el nombre «Cuarto año · Facultad de Medicina, UANL».
 * No hay dónde guardar ni el año ni la escuela —eso llega con el alta, que es
 * otra pantalla y otra tabla—, y escribirlo fijo sería inventarle al alumno una
 * escuela. El nombre y el correo sí están: los pone el alta.
 */

import { claveDia, type Actividad } from "./agenda";
import type { Progreso } from "./progreso";

/** Cuántos días enseña el mapa. 26 semanas, como las 182 casillas del catálogo. */
export const SEMANAS_MAPA = 26;

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function fechaDe(clave: string): Date {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export type Resumen = {
  /** Días seguidos ahora mismo. */
  actual: number;
  /** La racha más larga que ha tenido. */
  mejor: number;
  /** En qué mes terminó la mejor racha, para poder decir «en junio». */
  mesMejor: string | null;
  /** Cuántos días distintos ha practicado. */
  sesiones: number;
  /** Desde qué mes, para «148 sesiones desde marzo». */
  desde: string | null;
  /** Reactivos resueltos en total. */
  reactivos: number;
};

/**
 * La racha actual y la mejor, de una pasada.
 *
 * La ACTUAL no se recalcula aquí: la da `racha()` de `agenda.ts`, que ya tiene
 * decidida la regla fina —si hoy todavía no practicas, la racha no se rompe,
 * se cuenta desde ayer— y tener dos versiones de esa regla es tener dos que
 * algún día dejan de coincidir.
 */
export function resumen(dias: Actividad, progreso: Progreso, actual: number): Resumen {
  const claves = Object.keys(dias).filter((d) => dias[d]?.intentos).sort();

  let mejor = 0;
  let mesMejor: string | null = null;
  let corrida = 0;
  let previo: Date | null = null;

  for (const clave of claves) {
    const f = fechaDe(clave);
    const seguido =
      previo != null && Math.round((f.getTime() - previo.getTime()) / 86400000) === 1;
    corrida = seguido ? corrida + 1 : 1;
    if (corrida > mejor) { mejor = corrida; mesMejor = MESES[f.getMonth()]; }
    previo = f;
  }

  const reactivos = Object.values(progreso).reduce((a, t) => a + t.intentos, 0);

  return {
    actual,
    mejor,
    mesMejor,
    sesiones: claves.length,
    desde: claves.length ? MESES[fechaDe(claves[0]).getMonth()] : null,
    reactivos,
  };
}

/** Una casilla del mapa: el día y cuánto se hizo, en cuatro escalones. */
export type Casilla = { clave: string; intentos: number; nivel: 0 | 1 | 2 | 3 };

/**
 * El mapa de los últimos seis meses, por semanas.
 *
 * Los escalones se miden contra LA META DIARIA del alumno y no contra un número
 * fijo: el color lleno significa «cumpliste tu meta ese día», que es una frase
 * con sentido. Con un corte fijo, quien tiene la meta en 30 vería casi todo
 * pálido y quien la tiene en 5 casi todo lleno, y el mapa no diría nada.
 *
 * Empieza en domingo para que cada columna sea una semana y cada fila un día,
 * que es lo que hace legible una rejilla de siete de alto.
 */
export function mapa(dias: Actividad, meta: number, hoy = new Date()): Casilla[] {
  const fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  /* Se retrocede a domingo y de ahí 25 semanas más: así la última columna es la
     semana en curso y ninguna queda partida. */
  const inicio = new Date(fin);
  inicio.setDate(inicio.getDate() - fin.getDay() - (SEMANAS_MAPA - 1) * 7);

  const casillas: Casilla[] = [];
  const cursor = new Date(inicio);
  while (cursor <= fin) {
    const clave = claveDia(cursor);
    const intentos = dias[clave]?.intentos ?? 0;
    const nivel: Casilla["nivel"] =
      intentos === 0 ? 0 : intentos >= meta ? 3 : intentos >= meta / 3 ? 2 : 1;
    casillas.push({ clave, intentos, nivel });
    cursor.setDate(cursor.getDate() + 1);
  }
  return casillas;
}

export type Logro = {
  clave: string;
  titulo: string;
  /** Lo que se lee debajo. Cambia si está hecho o no. */
  detalle: string;
  hecho: boolean;
};

/** Intentos mínimos para que un tema cuente como cerrado. */
const MINIMO_BLOQUE = 10;

/**
 * Los tres del catálogo, con los números de verdad.
 *
 * «Primer bloque cerrado» pide DIEZ intentos además del 90 %: sin un mínimo, un
 * tema con un acierto y nada más daría 100 % y desbloquearía el logro por
 * suerte. Es el mismo problema que el dominio ya resuelve pidiendo evidencia
 * antes de afirmar nada.
 */
export function logros(r: Resumen, progreso: Progreso): Logro[] {
  const cerrados = Object.entries(progreso)
    .filter(([, d]) => d.intentos >= MINIMO_BLOQUE && d.aciertos / d.intentos >= 0.9)
    .map(([tema]) => tema);

  const faltanCasos = Math.max(0, 100 - r.reactivos);
  const faltanDias = Math.max(0, 30 - r.mejor);

  return [
    {
      clave: "bloque",
      titulo: "Primer bloque cerrado",
      detalle: cerrados.length
        ? `Terminaste ${cerrados[0]} arriba del 90%.`
        : `Ningún tema pasa del 90% con ${MINIMO_BLOQUE} intentos todavía.`,
      hecho: cerrados.length > 0,
    },
    {
      clave: "cien",
      titulo: "Cien casos",
      detalle: faltanCasos
        ? `Llevas ${r.reactivos}. Te faltan ${faltanCasos}.`
        : `Llevas ${r.reactivos} en total.`,
      hecho: faltanCasos === 0,
    },
    {
      clave: "treinta",
      titulo: "Treinta días",
      detalle: faltanDias
        ? `Tu mejor racha es de ${r.mejor}. Te faltan ${faltanDias} para desbloquearlo.`
        : `Tu mejor racha fue de ${r.mejor} días.`,
      hecho: faltanDias === 0,
    },
  ];
}
