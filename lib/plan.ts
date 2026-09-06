/**
 * EL PLAN DE LA SEMANA.
 *
 * ── Por qué esto dejó de derivarse ────────────────────────────────────────
 *
 * La primera versión no guardaba nada: sacaba la semana del dominio en vivo, y
 * así la promesa «se reordena solo cuando fallas algo» era literalmente cierta
 * sin que nadie regenerara nada.
 *
 * El panel nuevo pide tres cosas que un plan derivado NO puede dar, y no por
 * falta de maña sino por definición:
 *
 *   · Palomear a mano. La versión derivada cerraba las tareas sola contando
 *     reactivos, y por eso una revancha nunca podía darse por terminada —se
 *     documentó en su momento como una limitación aceptada.
 *   · Mover una tarea de día, o agregar las tuyas. Eso es estado del alumno.
 *   · REPETICIÓN ESPACIADA. El pie del panel lo dice: «cada error programa un
 *     repaso a los dos días y otro a la semana». Un plan derivado sabe QUÉ
 *     tienes pendiente pero no CUÁNDO lo fallaste, así que jamás podría
 *     agendar a dos días de nada.
 *
 * La tercera es la que decide. Se cambia el modelo y se gana la mecánica que
 * de verdad hace estudiar; el precio es una tabla, `supabase/plan-tareas.sql`.
 *
 * Este archivo NO habla con la red. Decide qué tareas debería haber; quien las
 * escribe es `/api/plan`, y quien las pinta es la pantalla.
 */

import { claveDia } from "./agenda";
import { prioridadTopico } from "./dominio";
import { dominio, type Progreso } from "./progreso";
import { PREGUNTAS, SEGUNDOS_POR_PREGUNTA } from "./diagnostico";

/** Los cinco tipos del panel. */
export type TipoTarea = "casos" | "nota" | "repaso" | "diagnostico" | "juego";

export type Tarea = {
  id: number;
  /** `YYYY-MM-DD` en hora local. */
  dia: string;
  tipo: TipoTarea;
  titulo: string;
  tema: string | null;
  minutos: number;
  /** `true` la puso el sistema; `false` la escribió el alumno. */
  auto: boolean;
  hecha: boolean;
  archivada: boolean;
  /** La llave del reactivo del que salió, si salió de uno. */
  origen: string | null;
};

/** Una tarea que todavía no existe en la tabla. */
export type TareaNueva = Omit<Tarea, "id" | "hecha" | "archivada">;

/* ── Los dos números de la repetición espaciada ──────────────────────────── */

/**
 * A cuántos días se agenda cada repaso de un fallo.
 *
 * Son los del pie del panel —«a los dos días y otro a la semana»— y no salieron
 * de la nada: dos y siete es el arranque clásico de un intervalo creciente,
 * corto para el primer refuerzo y largo para comprobar que aguantó.
 */
export const REPASOS = [2, 7] as const;

/** Minutos que se le echan a un repaso de un reactivo suelto. */
const MIN_REPASO = 5;

/** Minutos por caso resuelto. Diez casos dan quince minutos, como el panel. */
const MIN_POR_CASO = 1.5;

/** Cuántos casos trae un bloque de material. */
const CASOS_POR_BLOQUE = 10;

/* ── El color del tema ───────────────────────────────────────────────────── */

/**
 * Las familias de acento del sistema, que es de donde salen los puntos de color
 * del panel.
 *
 * El prototipo trae seis temas con su color escrito a mano —#B25E5E, #5AA9E0,
 * #5F9E52, #5C769B, #DE8C51, #8A9B3E— y resulta que son EXACTAMENTE los seis
 * tokens de acento de la app. Así que no se inventa nada: se citan.
 *
 * Lo que sí cambia es el reparto. Aquí hay treinta y un temas y no puede haber
 * treinta y un colores, así que las seis familias se reparten con el nombre del
 * tema como semilla.
 *
 * La semilla es el nombre y no el índice del temario a propósito: así el color
 * de «Antiarrítmicos» es el mismo hoy que cuando alguien reordene el temario, y
 * el alumno no se despierta un día con los puntos cambiados de sitio.
 */
export const TONOS = [
  "var(--sai-rosa)",
  "var(--sai-cielo)",
  "var(--sai-pasto)",
  "var(--sai-pizarra)",
  "var(--sai-ambar)",
  "var(--sai-oliva)",
] as const;

export function tonoDe(tema: string | null): string {
  if (!tema) return "var(--sai-tinta-3)";
  let h = 0;
  for (let i = 0; i < tema.length; i++) h = (h * 31 + tema.charCodeAt(i)) >>> 0;
  return TONOS[h % TONOS.length];
}

/* ── Fechas ──────────────────────────────────────────────────────────────── */

/** El lunes de la semana desplazada `off` semanas. La semana empieza en lunes. */
export function lunesDe(off = 0, hoy = new Date()): Date {
  const d = (hoy.getDay() + 6) % 7;
  const l = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - d + off * 7);
  return l;
}

/** Los siete días de esa semana, en clave local. */
export function diasDeSemana(off = 0, hoy = new Date()): string[] {
  const l = lunesDe(off, hoy);
  return Array.from({ length: 7 }, (_, i) =>
    claveDia(new Date(l.getFullYear(), l.getMonth(), l.getDate() + i)),
  );
}

/** Suma días a una clave `YYYY-MM-DD` sin salirse de la hora local. */
export function masDias(clave: string, n: number): string {
  const [a, m, d] = clave.split("-").map(Number);
  return claveDia(new Date(a, m - 1, d + n));
}

/* ── Lo que el sistema agenda ────────────────────────────────────────────── */

/** Un fallo pendiente, tal como lo devuelve `/api/progreso?fallados=1`. */
export type Fallado = { clave: string; tema: string; pregunta: string; creado_en: string };

/**
 * Los repasos que un fallo debería tener agendados.
 *
 * Se cuentan desde el DÍA DEL FALLO, no desde hoy: si fallaste el lunes, el
 * repaso corto es el miércoles, y abrir la app el viernes no lo mueve al
 * domingo. Un intervalo que se reinicia cada vez que miras la pantalla no es
 * repetición espaciada, es una lista que nunca vence.
 *
 * Los que ya quedaron atrás se traen a HOY en vez de perderse: un repaso vencido
 * sigue haciendo falta, y esconderlo es justo lo contrario de lo que se busca.
 */
export function repasosDe(f: Fallado, hoy = new Date()): TareaNueva[] {
  const diaFallo = claveDia(new Date(f.creado_en));
  const claveHoy = claveDia(hoy);
  const titulo = tituloDeRepaso(f.pregunta);

  const salida: TareaNueva[] = [];
  for (const n of REPASOS) {
    const programado = masDias(diaFallo, n);
    salida.push({
      dia: programado < claveHoy ? claveHoy : programado,
      tipo: "repaso",
      titulo,
      tema: f.tema,
      minutos: MIN_REPASO,
      auto: true,
      origen: f.clave,
    });
  }
  /* Si los dos caen el mismo día —un fallo viejo cuyos dos repasos ya
     vencieron— se queda uno: la llave única de la tabla es (origen, día), y
     además dos tarjetas idénticas el mismo día no dicen nada. */
  return salida.filter((t, i) => salida.findIndex((x) => x.dia === t.dia) === i);
}

/** Máximo de caracteres del título de un repaso. */
const LARGO_TITULO = 68;

/**
 * El título de un repaso sale de la PREGUNTA del reactivo, recortada.
 *
 * En el prototipo son frases escritas a mano —«Repasar warfarina con
 * metronidazol»— que nadie puede generar: la app no sabe resumir un caso. Lo
 * que sí tiene es el enunciado, que el alumno reconoce porque acaba de fallarlo.
 */
function tituloDeRepaso(pregunta: string): string {
  const limpio = pregunta.replace(/\s+/g, " ").trim();
  const corto = limpio.length > LARGO_TITULO
    ? limpio.slice(0, LARGO_TITULO).replace(/[\s,;:.]+\S*$/, "") + "…"
    : limpio;
  return `Repasar: ${corto}`;
}

/**
 * El material de la semana: un bloque de casos por día, del orden de ataque.
 *
 * Los repasos NO cuentan aquí. Son dos cosas distintas con dos fuentes
 * distintas —material nuevo del dominio, revancha de la cola de fallos— y
 * mezclarlas en una sola lista fue el error que ya costó una vuelta en la
 * versión derivada: con una sola, lo que sabes que fallas se iba días atrás
 * detrás de temas que nunca abriste.
 */
export function materialDeSemana({
  temas,
  registro,
  asesinos,
  dias,
  saltar = new Set<string>(),
  desde = 0,
}: {
  temas: string[];
  registro: Progreso;
  asesinos: Set<string>;
  /** Los días a llenar, en clave local. */
  dias: string[];
  /** Días que ya tienen material y no hay que tocar. */
  saltar?: Set<string>;
  /**
   * Por dónde empezar el orden de ataque.
   *
   * Existe para la PREVISIÓN de la rejilla. Sin él, las semanas +1, +2 y +3
   * salían idénticas —el cursor arranca en cero cada vez— y la rejilla del
   * bloque dejaba de decir nada: tres semanas iguales no son un bloque.
   *
   * Avanzarlo es además lo que de verdad va a pasar: cuando llegue la semana
   * que viene, los temas de ésta ya estarán practicados y habrán bajado en el
   * orden. La previsión no es exacta —los fallos de en medio la mueven— y por
   * eso el panel la llama previsión.
   */
  desde?: number;
}): TareaNueva[] {
  const orden = temas
    .map((tema) => ({ tema, p: prioridadTopico(dominio(registro, [tema]), asesinos.has(tema)) }))
    .sort((a, b) => b.p - a.p);
  if (!orden.length) return [];

  const salida: TareaNueva[] = [];
  let cursor = desde;
  for (const dia of dias) {
    if (saltar.has(dia)) continue;
    const { tema } = orden[cursor++ % orden.length];
    salida.push({
      dia,
      tipo: "casos",
      titulo: `${CASOS_POR_BLOQUE} casos de ${tema}`,
      tema,
      minutos: Math.round(CASOS_POR_BLOQUE * MIN_POR_CASO),
      auto: true,
      origen: null,
    });
  }
  return salida;
}

/** Cuánto dura el diagnóstico, para poder ofrecerlo como tarea. */
export const MINUTOS_DIAGNOSTICO = Math.round((PREGUNTAS * SEGUNDOS_POR_PREGUNTA) / 60);

/* ── Cuentas de la franja de resumen ─────────────────────────────────────── */

export type Resumen = {
  total: number;
  hechas: number;
  porcentaje: number;
  minutos: number;
  minutosPendientes: number;
  auto: number;
};

export function resumenDe(tareas: Tarea[]): Resumen {
  const total = tareas.length;
  const hechas = tareas.filter((t) => t.hecha).length;
  return {
    total,
    hechas,
    porcentaje: total ? Math.round((hechas / total) * 100) : 0,
    minutos: tareas.reduce((a, t) => a + t.minutos, 0),
    minutosPendientes: tareas.filter((t) => !t.hecha).reduce((a, t) => a + t.minutos, 0),
    auto: tareas.filter((t) => t.auto).length,
  };
}

/* ── La rejilla del bloque ───────────────────────────────────────────────── */

/** Las semanas que enseña la rejilla, relativas a la actual. */
export const SEMANAS_BLOQUE = [-2, -1, 0, 1, 2, 3] as const;

/** Un día de la rejilla: qué temas se tocaron o se van a tocar. */
export type CeldaBloque = { clave: string; temas: string[] };

export type FilaBloque = {
  off: number;
  /** `31–6`, la etiqueta corta de la izquierda. */
  etiqueta: string;
  dias: CeldaBloque[];
  /** El tema que más aparece esa semana. */
  foco: string | null;
  /** De dónde salió: lo que HICISTE, lo que está agendado, o lo que se prevé. */
  fuente: "hecho" | "agendado" | "previsto";
};

/**
 * La rejilla «el bloque, semana por semana».
 *
 * Cada semana se llena de una fuente distinta, y esa es toda la honestidad de
 * la pieza: el prototipo inventa las seis semanas con datos de ejemplo, y aquí
 * no se puede porque tres de ellas todavía no han pasado.
 *
 *   pasadas   lo que DE VERDAD practicaste, tema por día. Sale de `porDia`, el
 *             detalle que la ruta del progreso ya devuelve.
 *   ésta      lo que está agendado en la tabla del plan.
 *   futuras   lo que se agendaría hoy con tu dominio de ahora. Es una
 *             PREVISIÓN, no una promesa: los repasos de lo que falles esta
 *             semana todavía no existen, y por eso el panel lo dice con todas
 *             sus letras cuando te paras en una semana por venir.
 */
export function bloqueDeSemanas({
  porDia,
  tareas,
  temas,
  registro,
  asesinos,
  hoy = new Date(),
}: {
  porDia: Record<string, Record<string, { intentos: number }>>;
  /** Las tareas de la semana en curso, ya cargadas. */
  tareas: Tarea[];
  temas: string[];
  registro: Progreso;
  asesinos: Set<string>;
  hoy?: Date;
}): FilaBloque[] {
  return SEMANAS_BLOQUE.map((off) => {
    const semana = diasDeSemana(off, hoy);
    const fuente: FilaBloque["fuente"] = off < 0 ? "hecho" : off === 0 ? "agendado" : "previsto";

    let dias: CeldaBloque[];
    if (fuente === "hecho") {
      dias = semana.map((clave) => ({
        clave,
        temas: Object.keys(porDia[clave] ?? {}),
      }));
    } else if (fuente === "agendado") {
      dias = semana.map((clave) => ({
        clave,
        temas: [...new Set(tareas.filter((t) => t.dia === clave && t.tema).map((t) => t.tema!))],
      }));
    } else {
      /* Cada semana prevista arranca donde acabó la anterior: la +1 toma los
         siete primeros del orden, la +2 los siete siguientes, y así. */
      const previsto = materialDeSemana({
        temas, registro, asesinos, dias: semana, desde: (off - 1) * semana.length,
      });
      dias = semana.map((clave) => ({
        clave,
        temas: previsto.filter((t) => t.dia === clave && t.tema).map((t) => t.tema!),
      }));
    }

    const cuenta: Record<string, number> = {};
    for (const d of dias) for (const t of d.temas) cuenta[t] = (cuenta[t] ?? 0) + 1;
    const foco = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    const l = lunesDe(off, hoy);
    const f = new Date(l.getFullYear(), l.getMonth(), l.getDate() + 6);
    return { off, etiqueta: `${l.getDate()}–${f.getDate()}`, dias, foco, fuente };
  });
}

/* ── Lo que entró por fallar ─────────────────────────────────────────────── */

export type EntradaPorFallo = {
  clave: string;
  tema: string;
  /** El enunciado, recortado igual que el título del repaso. */
  texto: string;
  /** Cuándo quedó agendado, ya en palabras. `null` si no hay nada agendado. */
  cuando: string | null;
};

const DIAS_SEMANA_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/**
 * Empareja cada fallo pendiente con el repaso que le tocó.
 *
 * Es la pieza que DEMUESTRA que la mecánica funciona: sin ella, «cada error
 * programa un repaso a los dos días» es una frase en un pie de página que el
 * alumno tiene que creerse. Con ella puede señalar el fallo y ver el día.
 *
 * Los que no tienen repaso agendado en la semana visible se dicen así —«la
 * semana que viene»— en vez de callarse: un fallo sin fila haría pensar que se
 * perdió.
 */
export function loQueEntroPorFallar(
  fallados: Fallado[],
  tareas: Tarea[],
  hoy = new Date(),
): EntradaPorFallo[] {
  const claveHoy = claveDia(hoy);
  return fallados.map((f) => {
    const suyas = tareas
      .filter((t) => t.origen === f.clave && !t.hecha)
      .sort((a, b) => a.dia.localeCompare(b.dia));
    const proxima = suyas.find((t) => t.dia >= claveHoy) ?? suyas[0];

    let cuando: string | null = null;
    if (proxima) {
      const [a, m, d] = proxima.dia.split("-").map(Number);
      const fecha = new Date(a, m - 1, d);
      cuando = proxima.dia === claveHoy ? "hoy" : `el ${DIAS_SEMANA_ES[fecha.getDay()]}`;
    } else {
      cuando = "la semana que viene";
    }

    return {
      clave: f.clave,
      tema: f.tema,
      texto: f.pregunta.replace(/\s+/g, " ").trim().slice(0, LARGO_TITULO),
      cuando,
    };
  });
}
