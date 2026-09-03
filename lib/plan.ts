/**
 * EL PLAN DE LA SEMANA.
 *
 * ── La decisión de diseño, que es toda la pantalla ─────────────────────────
 *
 * El prototipo escribe debajo del titular: «se reordena solo cuando fallas
 * algo». Esa frase decide el modelo de datos, y decide en contra de lo obvio.
 *
 * Un plan GUARDADO no se reordena solo: alguien tendría que regenerarlo, y
 * mientras tanto la app enseñaría una lista que ya no corresponde a lo que el
 * alumno sabe. La frase sería decorativa, que es la peor clase de mentira en
 * una app cuyo pie dice «tu nivel sale de lo que resuelves».
 *
 * Así que el plan **no se guarda: se deriva**. Sale del mismo dominio que ya
 * alimenta el diagnóstico y la ruleta, calculado en el momento. Fallas
 * warfarina, su dominio baja, y warfarina sube en el plan sin que nadie
 * regenere nada. La frase del prototipo se vuelve literalmente cierta.
 *
 * Consecuencias, y son las tres que importan:
 *
 *   · No hay tabla nueva, ni ruta nueva, ni migración que correr.
 *   · No hay plan de días pasados. Reconstruir «lo que el plan decía el lunes»
 *     exigiría haberlo guardado. El plan empieza HOY y mira hacia adelante,
 *     que además es para lo que sirve un plan.
 *   · La palomita no se pulsa: se llena sola. Ver abajo.
 *
 * ── Por qué las tareas no se marcan a mano ────────────────────────────────
 *
 * El prototipo dice «marca lo que ya hiciste», con casillas. Pero la app ya
 * SABE lo que hiciste —cada intento se guarda con su tema y su día—, y una
 * casilla que el alumno palomea a mano es exactamente el «porcentaje
 * inventado» que `repasados.ts` explica que esta app se niega a mezclar con lo
 * medido.
 *
 * Entonces cada tarea es un BOTÓN que abre el trabajo, y su palomita se llena
 * con los reactivos que de verdad se resolvieron ese día de ese tema. La
 * casilla del prototipo se conserva tal cual —el mismo círculo, el mismo verde
 * al cerrarse—; lo único que cambia es quién la llena.
 *
 * ── Lo que del prototipo NO está, y por qué ───────────────────────────────
 *
 * Su lista de ejemplo trae «Diagnóstico del bloque» y «Leer la nota de clase
 * III». Ninguna de las dos se puede medir: abrir una pantalla no es trabajo
 * resuelto, y la app no sabe si leíste tu nota. Meterlas obligaría a poner
 * junto a las tareas que se cierran solas otras que solo se cierran
 * palomeando, y ese es justo el híbrido que el párrafo de arriba descarta.
 */

import { diasParaParcial, claveDia } from "./agenda";
import { prioridadTopico } from "./dominio";
import { dominio, type Progreso, type PorDiaTema } from "./progreso";

/** Cuántos días mira el plan. Es «de la semana», no del bloque entero. */
export const DIAS_PLAN = 7;

/** Cuántas tareas por día. Dos, como el prototipo: material y revancha. */
const TAREAS_POR_DIA = 2;

/** Suelo de reactivos por tarea: partir la meta diaria no puede dejarla en uno. */
const MINIMO_POR_TAREA = 4;

export type Tarea = {
  /** Identidad estable dentro del día. Sirve de `key` y de nada más. */
  clave: string;
  texto: string;
  /** El tema que se practica, o `null` en el repaso general de la víspera. */
  tema: string | null;
  /** A dónde lleva tocarla. */
  destino: "casos" | "fallado";
  /** Cuántos reactivos la cierran. */
  meta: number;
  /** Cuántos van, de verdad. Un día futuro siempre lleva cero. */
  hechos: number;
  hecha: boolean;
  /** Lo que se escribe a la derecha de la fila. Lo decide el plan, no la vista. */
  nota: string;
};

export type DiaPlan = {
  /** `YYYY-MM-DD` en hora local, la misma clave con la que se guarda un intento. */
  clave: string;
  rotulo: string;
  hoy: boolean;
  /** El último día antes del parcial. Cambia lo que se hace. */
  vispera: boolean;
  tareas: Tarea[];
};

const SEMANA = new Intl.DateTimeFormat("es-MX", { weekday: "long" });

function rotuloDe(i: number, fecha: Date): string {
  if (i === 0) return "hoy";
  if (i === 1) return "mañana";
  return SEMANA.format(fecha);
}

/** Un tema del temario con lo que se sabe de él. */
type Candidato = { tema: string; pct: number | null; asesino: boolean };

/**
 * El orden de ataque, con la fórmula única de `dominio.ts`.
 *
 * No se reordena con ningún criterio propio: tener dos maneras de decidir «qué
 * primero» es el fallo que ese archivo documenta —el panel decía un tema y el
 * temario marcaba otro, los dos en la misma pantalla— y no se repite.
 *
 * Entran TODOS los temas del temario, no solo los practicados. Un tema que no
 * has tocado vale dominio 0, que es la máxima prioridad, y eso es a propósito:
 * lo dice `prioridadTopico` con todas sus letras —«no saber si lo sabes es la
 * misma urgencia que no saberlo»—. Un plan que solo repartiera lo ya practicado
 * daría vueltas a los mismos tres temas y nunca abriría material nuevo, que es
 * lo contrario de para lo que sirve.
 *
 * Y no lleva empujón por fallos pendientes, aunque tentaba: ese sería el
 * segundo criterio. No hace falta — fallar BAJA el dominio, así que un tema con
 * revanchas pendientes ya sube solo. Lo que la fórmula no alcance a barrer lo
 * recoge el repaso general de la víspera, que va por todos los temas.
 *
 * El desempate es el orden del temario, por ser `sort` estable. Ahí no repite
 * el problema que avisa `dominio.ts`: aquel era que DOS pantallas desempataran
 * distinto y se contradijeran; ésta es una, y estable significa que no salta
 * entre renders.
 */
function ordenDeAtaque(
  temas: string[],
  registro: Progreso,
  asesinos: Set<string>,
): Candidato[] {
  return temas
    .map((tema) => ({
      tema,
      pct: dominio(registro, [tema]),
      asesino: asesinos.has(tema),
    }))
    .sort((a, b) => prioridadTopico(b.pct, b.asesino) - prioridadTopico(a.pct, a.asesino));
}

/**
 * Arma el plan.
 *
 * @param temas     los temas de la materia que se está estudiando
 * @param registro  intentos y aciertos por tema
 * @param asesinos  los temas que se ponderan ×1.6
 * @param fallados  cuántos reactivos quedan pendientes por tema
 * @param porDia    intentos por día y tema, para llenar las palomitas
 * @param meta      la meta diaria de reactivos que el alumno eligió en Cuenta
 */
export function armarPlan({
  temas,
  registro,
  asesinos,
  fallados,
  porDia,
  meta,
  hoy = new Date(),
}: {
  temas: string[];
  registro: Progreso;
  asesinos: Set<string>;
  fallados: Record<string, number>;
  porDia: PorDiaTema;
  meta: number;
  hoy?: Date;
}): DiaPlan[] {
  const orden = ordenDeAtaque(temas, registro, asesinos);
  if (!orden.length) return [];

  /*
   * Cuántos días caben.
   *
   * Si el parcial está dentro de la semana, el plan termina en su VÍSPERA: no
   * se programa trabajo para el día del examen. Si está más lejos —o ya pasó—,
   * son los siete días y no hay víspera que marcar.
   */
  const restantes = diasParaParcial(hoy);
  const total = restantes > 0 ? Math.min(DIAS_PLAN, restantes) : DIAS_PLAN;
  const indiceVispera = restantes > 0 && restantes <= DIAS_PLAN ? total - 1 : -1;

  /* La meta diaria se reparte entre los temas del día; nunca por debajo del
     suelo, porque dos reactivos de un tema no miden nada. */
  const porTarea = Math.max(MINIMO_POR_TAREA, Math.round(meta / TAREAS_POR_DIA));

  const dias: DiaPlan[] = [];

  /*
   * LA COLA DE REVANCHA, aparte del orden de ataque.
   *
   * Los dos huecos del día NO salen de la misma lista, y es la corrección más
   * importante de esta pantalla. Con una sola —el orden de ataque— pasaba esto:
   * un tema asesino al 42 % con tres reactivos fallados pesaba 0.93, y CUALQUIER
   * tema sin practicar pesa 1.0. O sea que lo que ya sabes que fallas se iba
   * tres días atrás, detrás de temas que nunca has abierto. En una app con 31
   * temas eso deja el plan en «barrer el temario» y la frase del prototipo —«se
   * reordena solo cuando fallas algo»— deja de ser cierta: fallar más solo te
   * acerca al 1.0, nunca lo pasa.
   *
   * No se arregla empujando la fórmula, que sería el segundo criterio que
   * `dominio.ts` prohíbe. Se arregla reconociendo que un día tiene dos huecos
   * con dos preguntas distintas:
   *
   *   material nuevo  → el orden de ataque, que ya mezcla flojo y sin tocar
   *   revancha        → la cola de fallos, que es una lista medida, no una
   *                     fórmula, y por tanto no compite con la otra
   *
   * Es además el día del propio prototipo: «10 casos de antiarrítmicos» y
   * «repasar lo fallado de warfarina». Uno de cada.
   */
  const revancha = Object.entries(fallados)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([tema]) => tema);

  let siguienteRevancha = 0;

  /* Un cursor que avanza cada vez que se reparte material, y no el índice del
     día: los días que gastan su segundo hueco en una revancha consumen un tema
     y no dos, y con `orden[i * 2 + 1]` se saltaría uno cada vez. */
  let cursor = 0;
  const siguienteMaterial = () => orden[cursor++ % orden.length];

  for (let i = 0; i < total; i++) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    const clave = claveDia(fecha);
    const delDia = porDia[clave] ?? {};
    const vispera = i === indiceVispera;

    const tareas: Tarea[] = [];

    if (vispera) {
      /* La víspera no se estrena tema: se cierra lo que quedó abierto. */
      const pendientes = Object.values(fallados).reduce((a, b) => a + b, 0);
      if (pendientes > 0) {
        /* Tampoco se palomea, y por la misma razón que las revanchas de tema:
           resolver reactivos no es lo mismo que vaciar la cola. */
        tareas.push({
          clave: "repaso-general",
          texto: "Repaso general de lo fallado",
          tema: null,
          destino: "fallado",
          meta: pendientes,
          hechos: 0,
          hecha: false,
          nota: `${pendientes} pendiente${pendientes === 1 ? "" : "s"}`,
        });
      }
      tareas.push(tareaCasos(siguienteMaterial(), delDia, porTarea));
      dias.push({ clave, rotulo: rotuloDe(i, fecha), hoy: i === 0, vispera, tareas });
      continue;
    }

    /* Hueco 1 · material, tomado del orden de ataque. */
    const material = siguienteMaterial();
    tareas.push(tareaCasos(material, delDia, porTarea));

    /* Hueco 2 · revancha, si queda alguna. El tema del hueco 1 se salta: las
       dos tareas se cerrarían con los mismos reactivos y un intento llenaría
       las dos barras. Cuando la cola se acaba, el hueco lo toma el siguiente
       tema del orden de ataque, que es lo que había antes de fallar nada. */
    while (siguienteRevancha < revancha.length && revancha[siguienteRevancha] === material.tema) {
      siguienteRevancha++;
    }
    if (siguienteRevancha < revancha.length) {
      const tema = revancha[siguienteRevancha++];
      tareas.push(tareaRevancha(tema, fallados[tema]));
    } else {
      const relleno = siguienteMaterial();
      if (relleno.tema !== material.tema) tareas.push(tareaCasos(relleno, delDia, porTarea));
    }

    dias.push({ clave, rotulo: rotuloDe(i, fecha), hoy: i === 0, vispera, tareas });
  }

  return dias;
}

/** Material nuevo: los casos del día de ese tema. */
function tareaCasos(cand: Candidato, delDia: PorDiaTema[string], porTarea: number): Tarea {
  const hechos = delDia[cand.tema]?.intentos ?? 0;
  return {
    clave: "casos:" + cand.tema,
    texto: `${porTarea} casos de ${cand.tema}`,
    tema: cand.tema,
    destino: "casos",
    meta: porTarea,
    hechos,
    hecha: hechos >= porTarea,
    nota: hechos >= porTarea ? "hecho" : `${hechos} / ${porTarea}`,
  };
}

/**
 * Revancha: los reactivos de ese tema que esperan.
 *
 * La meta se topa con la del día. Si arrastras veinte fallos de un tema, la
 * tarea no puede pedir veinte reactivos en un día: sería la única que nunca se
 * cierra, y una lista donde algo jamás se palomea se deja de mirar.
 *
 * LA PALOMITA DE UNA REVANCHA NO SE LLENA, Y ES A PROPÓSITO.
 *
 * El primer intento contaba los reactivos de ese tema resueltos ese día, y con
 * datos de verdad se vio enseguida por qué está mal: Sairam resolvió dos de
 * Antibióticos hoy y falló uno, así que la cola seguía con dos pendientes y la
 * tarea decía «hecho». Una tarea que se declara cumplida mientras la lista que
 * nombra sigue llena es peor que no tener palomita.
 *
 * Y no se arregla contando mejor: saber cuáles de TUS fallos concretos volviste
 * a acertar pide el detalle por reactivo Y por día, y `porDia` llega al tema.
 *
 * Así que una revancha no se palomea: enseña cuántos le quedan y desaparece del
 * plan cuando la cola se vacía —el plan se deriva de esa cola, así que ocurre
 * solo—. Eso sí es una señal de terminado, y es verdad.
 */
function tareaRevancha(tema: string, pendientes: number): Tarea {
  return {
    clave: "fallado:" + tema,
    texto: `Repasar lo fallado de ${tema}`,
    tema,
    destino: "fallado",
    meta: pendientes,
    hechos: 0,
    hecha: false,
    nota: `${pendientes} pendiente${pendientes === 1 ? "" : "s"}`,
  };
}
