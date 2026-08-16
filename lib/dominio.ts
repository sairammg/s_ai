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
