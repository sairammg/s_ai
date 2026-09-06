/**
 * LOS AVISOS.
 *
 * Pantalla 12 del catálogo. Como el plan de la semana antes de guardarse y como
 * los logros, se DERIVAN: no hay tabla de notificaciones ni la va a haber.
 *
 * ── Por qué derivarlos aquí sí es lo correcto ─────────────────────────────
 *
 * Una notificación guardada envejece mal. «Tu repaso de antiarrítmicos está
 * listo» seguiría en la lista después de que el alumno lo hizo, porque nadie
 * borra filas viejas. Derivada desaparece sola en cuanto deja de ser cierta,
 * que es exactamente lo que uno quiere de un aviso.
 *
 * Lo único que se guarda es cuáles se han LEÍDO, y eso sí es del alumno.
 *
 * ── Los dos avisos del catálogo que no están ──────────────────────────────
 *
 * «Nota nueva: QT prolongado» y «Patología clínica abre en octubre» piden
 * contenido que esta app no produce: las notas las escribe el alumno, y no hay
 * ninguna lista de materias por abrir. Inventarlas sería avisar de algo que no
 * existe, que es la peor clase de notificación.
 */

import { claveDia, racha, type Actividad } from "./agenda";
import type { Progreso } from "./progreso";
import type { Tarea } from "./plan";
import { resumen } from "./logros";

/** Cada cuántos días conviene rehacer el diagnóstico. */
export const DIAS_ENTRE_DIAGNOSTICOS = 14;

/** Racha mínima para que valga la pena decirlo. Dos días no son una racha. */
const RACHA_MINIMA = 3;

const CLAVE_LEIDOS = "sai-avisos-leidos";
/** Cuándo se hizo el último diagnóstico. Lo escribe la pantalla al terminar. */
export const CLAVE_DIAGNOSTICO = "sai-ultimo-diagnostico";

export type Aviso = {
  /**
   * Identidad estable, y es lo que decide cuándo un aviso vuelve a sonar.
   *
   * Lleva el dato dentro a propósito: `racha:12` se marca leído y calla, pero
   * al llegar a trece la llave cambia y vuelve a salir. Sin el número, marcar
   * leído una vez apagaría la racha para siempre.
   */
  clave: string;
  titulo: string;
  cuerpo: string;
  /** A dónde lleva tocarlo. */
  destino: "fallado" | "plan" | "diagnostico" | "progreso";
  /** El día al que corresponde, para el rótulo de la derecha. */
  dia: string;
  leido: boolean;
};

/* ── Lo leído ────────────────────────────────────────────────────────────── */

export function leerLeidos(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE_LEIDOS) ?? "[]");
    return new Set(Array.isArray(c) ? (c as string[]) : []);
  } catch {
    return new Set();
  }
}

/** Máximo de llaves guardadas. Las viejas ya no corresponden a ningún aviso. */
const TECHO_LEIDOS = 200;

export function marcarLeidos(claves: string[]) {
  if (typeof window === "undefined") return;
  try {
    const todas = [...leerLeidos(), ...claves];
    localStorage.setItem(CLAVE_LEIDOS, JSON.stringify(todas.slice(-TECHO_LEIDOS)));
  } catch {
    // Modo privado: se pierde el «leído», no el aviso.
  }
}

export function fechaUltimoDiagnostico(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const v = localStorage.getItem(CLAVE_DIAGNOSTICO);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

export function marcarDiagnosticoHecho(hoy = new Date()) {
  try { localStorage.setItem(CLAVE_DIAGNOSTICO, claveDia(hoy)); } catch {}
}

/* ── El rótulo de la derecha ─────────────────────────────────────────────── */

const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** «hoy», «ayer», «lun», «27 ago» — la escala del prototipo. */
export function cuando(dia: string, hoy = new Date()): string {
  const claveHoy = claveDia(hoy);
  if (dia === claveHoy) return "hoy";
  const [a, m, d] = dia.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  const dif = Math.round(
    (new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime() - f.getTime()) / 86400000,
  );
  if (dif === 1) return "ayer";
  if (dif > 1 && dif < 7) return DIAS_CORTOS[f.getDay()];
  return `${f.getDate()} ${MESES_CORTOS[f.getMonth()]}`;
}

/* ── Los avisos ──────────────────────────────────────────────────────────── */

/** Un fallo pendiente, con el día en que se falló. */
export type FalloPendiente = { tema: string; creado_en: string };

export function armarAvisos({
  fallados,
  tareas,
  dias,
  progreso,
  ultimoDiagnostico,
  leidos,
  hoy = new Date(),
}: {
  fallados: FalloPendiente[];
  /** Las tareas de la semana en curso, para saber qué toca hoy. */
  tareas: Tarea[];
  dias: Actividad;
  progreso: Progreso;
  ultimoDiagnostico: string | null;
  leidos: Set<string>;
  hoy?: Date;
}): Aviso[] {
  const claveHoy = claveDia(hoy);
  const avisos: Omit<Aviso, "leido">[] = [];

  /* 1 · LO QUE TOCA HOY. No está en el catálogo y se añade porque es el único
     aviso que responde a «¿qué hago ahora?», que es con lo que se abre la app. */
  const deHoy = tareas.filter((t) => t.dia === claveHoy && !t.hecha);
  if (deHoy.length) {
    const min = deHoy.reduce((a, t) => a + t.minutos, 0);
    avisos.push({
      clave: `hoy:${claveHoy}:${deHoy.length}`,
      titulo: `Tienes ${deHoy.length} ${deHoy.length === 1 ? "tarea" : "tareas"} hoy`,
      cuerpo: `${min} minutos en total. Empieza por la primera del plan.`,
      destino: "plan",
      dia: claveHoy,
    });
  }

  /* 2 · LA REVANCHA, por tema y no por reactivo: cinco avisos de cinco fallos
     del mismo tema serían cinco veces el mismo recado. */
  const porTema = new Map<string, { n: number; ultimo: string }>();
  for (const f of fallados) {
    const dia = claveDia(new Date(f.creado_en));
    const y = porTema.get(f.tema);
    porTema.set(f.tema, { n: (y?.n ?? 0) + 1, ultimo: y && y.ultimo > dia ? y.ultimo : dia });
  }
  for (const [tema, { n, ultimo }] of [...porTema.entries()].sort((a, b) => b[1].n - a[1].n)) {
    const agendado = tareas
      .filter((t) => t.tema === tema && t.tipo === "repaso" && !t.hecha)
      .sort((a, b) => a.dia.localeCompare(b.dia))[0];
    avisos.push({
      clave: `revancha:${tema}:${n}`,
      titulo: `Tu repaso de ${tema} está listo`,
      cuerpo: agendado
        ? `${n} ${n === 1 ? "caso espera" : "casos esperan"} revancha. ${agendado.dia === claveHoy ? "Lo tienes hoy en el plan." : "Está en tu plan."}`
        : `${n} ${n === 1 ? "caso espera" : "casos esperan"} revancha.`,
      destino: "fallado",
      dia: ultimo,
    });
  }

  /* 3 · LA RACHA. Solo desde tres días: dos no son una racha, y felicitar por
     dos es el tipo de aviso que enseña a ignorar los avisos. */
  const seguidos = racha(dias, hoy);
  if (seguidos >= RACHA_MINIMA) {
    const r = resumen(dias, progreso, seguidos);
    avisos.push({
      clave: `racha:${seguidos}`,
      titulo: `Llevas ${seguidos} días seguidos`,
      cuerpo: r.mejor === seguidos
        ? "Es tu racha más larga hasta ahora."
        : `Tu mejor fue de ${r.mejor} días.`,
      destino: "progreso",
      dia: claveHoy,
    });
  }

  /* 4 · EL DIAGNÓSTICO, cuando pasaron dos semanas o no se ha hecho nunca. */
  const intentos = Object.values(progreso).reduce((a, t) => a + t.intentos, 0);
  const dif = ultimoDiagnostico
    ? Math.round((new Date(claveHoy).getTime() - new Date(ultimoDiagnostico).getTime()) / 86400000)
    : null;
  if (intentos > 0 && (dif == null || dif >= DIAS_ENTRE_DIAGNOSTICOS)) {
    avisos.push({
      clave: `diagnostico:${ultimoDiagnostico ?? "nunca"}`,
      titulo: "Diagnóstico sugerido",
      cuerpo: dif == null
        ? "No has hecho ninguno. Once minutos y tu plan se arma con tu dominio real."
        : `Pasaron ${dif} días del último. Once minutos y se reordena tu plan.`,
      destino: "diagnostico",
      dia: ultimoDiagnostico ?? claveHoy,
    });
  }

  return avisos
    .map((a) => ({ ...a, leido: leidos.has(a.clave) }))
    .sort((a, b) => (a.leido === b.leido ? b.dia.localeCompare(a.dia) : a.leido ? 1 : -1));
}

/**
 * Aviso de que la cuenta de sin-leer cambió.
 *
 * Lo dispara la pantalla de avisos, con el número nuevo dentro. La campana vive
 * en la raíz de la app y calcula su cuenta con DOS peticiones; volver a
 * pedirlas cada vez que se marca un aviso sería caro y además innecesario,
 * porque quien acaba de marcarlos ya sabe cuántos quedan. Sin esto el punto se
 * quedaba encendido después de «marcar todo como leído», que es justo el
 * momento en que uno mira si se apagó.
 */
export const AVISO_LEIDOS = "sai-avisos-cambio";

export function avisarCuenta(n: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AVISO_LEIDOS, { detail: n }));
}

/** Cuántos sin leer, para el punto de la barra. */
export function sinLeer(avisos: Aviso[]): number {
  return avisos.filter((a) => !a.leido).length;
}
