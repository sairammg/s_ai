/**
 * Farmadle: adivinar el fármaco por sus atributos. Portado de `public/app.html`
 * sin cambiar una regla — el barajado con semilla 1337, el objetivo del día por
 * días desde la época, los sistemas emparentados que dan amarillo, y la flecha
 * del parcial.
 */

import { FARMACOS, type Farmaco } from "./farmacos";

/** Sistemas emparentados: aciertan «cerca», no exacto. */
export const SISTEMAS_RELACIONADOS: Record<string, string[]> = {
  "Autónomo": ["Cardiovascular"],
  "Cardiovascular": ["Autónomo", "Sangre"],
  "Sangre": ["Cardiovascular"],
  "SNC": ["Dolor/Inflamación"],
  "Dolor/Inflamación": ["SNC"],
};

/** Atributos en orden, con su etiqueta. */
export const ATRIBUTOS = [
  ["clase", "Clase"],
  ["sistema", "Sistema"],
  ["mecanismo", "Mecanismo"],
  ["indicacion", "Indicación"],
  ["via", "Vía"],
  ["efectoAdverso", "R. adversa"],
  ["parcial", "Parcial"],
] as const;

export type Atributo = (typeof ATRIBUTOS)[number][0];

/** verde = igual · amarillo = emparentado · gris = nada que ver. */
export type Celda = { estado: "verde" | "amarillo" | "gris"; texto: string; flecha?: "↑" | "↓" };

/** Barajado determinista: el «del día» no puede salir alfabético. */
function ordenConSemilla(): Farmaco[] {
  const idx = FARMACOS.map((_, i) => i);
  let s = 1337;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.map((i) => FARMACOS[i]);
}

const BARAJADO = ordenConSemilla();

function diasDesdeEpoca(): number {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
}

export function construirPozo(parcial: number, soloAsesinos: boolean): Farmaco[] {
  return FARMACOS.filter(
    (f) => (parcial === 0 || f.parcial === parcial) && (!soloAsesinos || f.asesino)
  );
}

/** El del día es el mismo para todos; el libre es al azar. */
export function elegirObjetivo(
  pozo: Farmaco[],
  modo: "diario" | "libre"
): Farmaco {
  if (modo === "diario") {
    const ordenado = BARAJADO.filter((f) => pozo.includes(f));
    return ordenado[diasDesdeEpoca() % ordenado.length];
  }
  return pozo[Math.floor(Math.random() * pozo.length)];
}

export function compararCelda(attr: Atributo, intento: Farmaco, objetivo: Farmaco): Celda {
  if (attr === "parcial") {
    if (intento.parcial === objetivo.parcial) {
      return { estado: "verde", texto: `${intento.parcial}P` };
    }
    return {
      estado: "gris",
      texto: `${intento.parcial}P`,
      flecha: objetivo.parcial > intento.parcial ? "↑" : "↓",
    };
  }

  const gv = intento[attr];
  const tv = objetivo[attr];
  if (gv === tv) return { estado: "verde", texto: String(gv) };

  // Misma familia o sistema emparentado: amarillo, va por buen camino.
  if (attr === "clase" && intento.familia === objetivo.familia) {
    return { estado: "amarillo", texto: String(gv) };
  }
  if (attr === "sistema") {
    const rel = SISTEMAS_RELACIONADOS[intento.sistema] || [];
    if (rel.includes(objetivo.sistema)) return { estado: "amarillo", texto: String(gv) };
  }
  return { estado: "gris", texto: String(gv) };
}

/** Autocompletado sobre nombres y alias. */
export function buscarFarmaco(consulta: string, ya: Farmaco[]): Farmaco[] {
  const n = consulta.trim().toLowerCase();
  if (!n) return [];
  return FARMACOS.filter((f) => {
    if (ya.includes(f)) return false;
    if (f.nombre.toLowerCase().startsWith(n)) return true;
    return (f.alias || []).some((a) => a.toLowerCase().startsWith(n));
  }).slice(0, 8);
}

export const INTENTOS_MAXIMOS = 6;
