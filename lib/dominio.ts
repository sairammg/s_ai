/**
 * Dominio ponderado, portado de `computeDx()` de `public/app.html`.
 *
 * La regla que no se toca: **los temas asesinos pesan ×1.6**. En el original el
 * peso era por pregunta (`q.killer`); aquí es por tema, que es la granularidad
 * a la que el registro de práctica guarda intentos y aciertos. Un tema cuenta
 * como asesino si alguno de sus reactivos lo es — el mismo criterio que usaba
 * `byC[c].killer`, que se encendía con una sola pregunta asesina.
 *
 * El resto también se conserva: los cortes de estado son 40 y 70, y el orden de
 * la lista pone primero los asesinos y, dentro de cada grupo, lo más flojo.
 */

import type { Progreso } from "./progreso";

export type Estado = "atencion" | "repasar" | "solido";

export type FilaDominio = {
  tema: string;
  intentos: number;
  aciertos: number;
  pct: number;
  asesino: boolean;
  estado: Estado;
};

/** 40 y 70, igual que en producción. */
export function estadoDesde(pct: number): Estado {
  if (pct < 40) return "atencion";
  if (pct < 70) return "repasar";
  return "solido";
}

const ORDEN: Record<Estado, number> = { atencion: 0, repasar: 1, solido: 2 };

/**
 * @param progreso  intentos y aciertos por tema
 * @param asesinos  temas que contienen al menos un reactivo asesino
 */
export function calcularDominio(progreso: Progreso, asesinos: Set<string>) {
  const filas: FilaDominio[] = Object.entries(progreso)
    .filter(([, d]) => d.intentos > 0)
    .map(([tema, d]) => {
      const pct = Math.round((d.aciertos / d.intentos) * 100);
      return {
        tema,
        intentos: d.intentos,
        aciertos: d.aciertos,
        pct,
        asesino: asesinos.has(tema),
        estado: estadoDesde(pct),
      };
    });

  // Dominio general ponderado: cada intento vale 1.6 si el tema es asesino.
  let suma = 0;
  let peso = 0;
  for (const f of filas) {
    const w = f.asesino ? 1.6 : 1;
    suma += f.aciertos * w;
    peso += f.intentos * w;
  }
  const general = peso ? Math.round((suma / peso) * 100) : null;

  filas.sort(
    (a, b) =>
      (a.asesino === b.asesino
        ? ORDEN[a.estado] - ORDEN[b.estado]
        : Number(b.asesino) - Number(a.asesino)) || a.pct - b.pct
  );

  return { general, filas };
}

/**
 * El orden de ataque: qué tema abrir primero.
 *
 * ── Por qué vive aquí y no en cada pantalla ────────────────────────────────
 *
 * Estaba escrito dos veces con dos criterios distintos, y se notaba: el panel
 * decía «empieza por Sangre y hemostasia» mientras el temario marcaba «Sistema
 * autónomo» con su EMPIEZA AQUÍ, los dos a la vez y en la misma pantalla.
 *
 * Pasaba porque el panel ponderaba los asesinos y el temario ordenaba por
 * dominio crudo. Con dos temas en 0 % el desempate los separaba, y el del
 * temario desempataba por orden de temario — que no significa nada.
 *
 * Una app que contesta dos cosas distintas a la misma pregunta no tiene un
 * fallo de orden: tiene un fallo de credibilidad. Ahora la fórmula es una.
 *
 * `prioridad = (1 − dominio) × (asesino ? 1.6 : 1)`, la misma ponderación que
 * el resto de la app ya usa. Un tema **sin practicar cuenta como dominio 0**
 * —máxima necesidad— porque no saber si lo sabes es la misma urgencia que no
 * saberlo; se marca aparte para no inventarle un porcentaje que nadie midió.
 */
export function prioridadTopico(
  pct: number | null,
  asesino: boolean
): number {
  const dominio = pct == null ? 0 : pct / 100;
  return (1 - dominio) * (asesino ? 1.6 : 1);
}

/**
 * El de mayor prioridad de una lista, o `null` si ninguno tiene con qué
 * practicar. Los que no tienen reactivos quedan fuera: mandar al alumno a un
 * tema vacío es peor que no recomendarle nada.
 *
 * El desempate es estable —por el orden en que vienen— para que dos temas
 * empatados no se intercambien entre renders y el «empieza aquí» salte solo.
 */
export function primeroPorPrioridad<T>(
  items: { item: T; pct: number | null; asesino: boolean; reactivos: number | null }[]
): T | null {
  const vivos = items.filter((x) => x.reactivos !== 0);
  if (!vivos.length) return null;
  let mejor = vivos[0];
  for (const x of vivos.slice(1)) {
    if (prioridadTopico(x.pct, x.asesino) > prioridadTopico(mejor.pct, mejor.asesino)) mejor = x;
  }
  return mejor.item;
}
