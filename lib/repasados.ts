/**
 * LOS TEMAS QUE EL ALUMNO PALOMEA.
 *
 * Sairam lo pidió como en GineSys: poder tachar el temario conforme lo cubre.
 *
 * ── Esto NO es el dominio, y la diferencia es el producto ──────────────────
 *
 * El dominio sale de lo que resuelve —cuatro intentos mínimo, 70 % o más— y no
 * se puede fingir. El pie de la app lo dice con todas las letras: «tu nivel
 * sale de lo que resuelves, no de un porcentaje inventado». Una palomita que
 * moviera esa cifra la convertiría en un porcentaje inventado, y la frase en
 * mentira.
 *
 * Así que son dos señales distintas y las dos sirven:
 *
 *   dominio    lo que la app MIDIÓ. No lo decide el alumno.
 *   palomeado  lo que el alumno YA REPASÓ. No lo puede saber la app: se
 *              estudia también en el libro, en clase y en la copia de alguien.
 *
 * Verlas juntas es útil precisamente cuando NO coinciden: «llevo diez temas
 * vistos y la app solo me reconoce tres» es la información que hace falta a
 * doce días del parcial.
 *
 * ── Por qué vive en el navegador y no en la cuenta ─────────────────────────
 *
 * Es lo único de la app que se guarda solo aquí, y hay que decirlo: los
 * intentos, los eventos del calendario y el saldo viven en Supabase, porque
 * «se estudia en el celular y se planea en la laptop». Esta lista debería
 * también, y la tabla es de cinco líneas.
 *
 * Va en local de momento por una razón de tiempo, no de diseño: añadirla a la
 * cuenta obliga a correr otra migración en Supabase, y hoy ya se corrió una.
 * Queda escrito aquí para que no se olvide, no para justificarlo.
 */

const CLAVE = "sai-repasados";

/** El mapa completo: materia -> títulos palomeados. */
type Mapa = Record<string, string[]>;

function leerTodo(): Mapa {
  if (typeof window === "undefined") return {};
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return {};
    const d = JSON.parse(crudo);
    // Se comprueba la forma en vez de confiar: esto lo escribe el navegador y
    // cualquiera puede editarlo desde la consola. Un valor raro aquí rompería
    // la lista entera del panel.
    if (!d || typeof d !== "object" || Array.isArray(d)) return {};
    const limpio: Mapa = {};
    for (const [k, v] of Object.entries(d)) {
      if (Array.isArray(v)) limpio[k] = v.filter((x): x is string => typeof x === "string");
    }
    return limpio;
  } catch {
    return {};
  }
}

/** Los títulos palomeados de una materia. */
export function leerRepasados(materia: string): Set<string> {
  return new Set(leerTodo()[materia] ?? []);
}

/**
 * Palomea o despalomea un tema y devuelve cómo queda.
 *
 * Devuelve el conjunto nuevo en vez de no devolver nada para que quien llama
 * pinte con el resultado y no tenga que volver a leer: entre escribir y leer
 * de `localStorage` no hay nada que pueda fallar, pero sí una lectura de más
 * en cada toque.
 */
export function alternarRepasado(materia: string, titulo: string): Set<string> {
  const todo = leerTodo();
  const actuales = new Set(todo[materia] ?? []);
  if (actuales.has(titulo)) actuales.delete(titulo);
  else actuales.add(titulo);
  todo[materia] = [...actuales];
  try {
    localStorage.setItem(CLAVE, JSON.stringify(todo));
  } catch {
    // Sin almacenamiento —modo privado, cuota llena— la palomita vive lo que
    // dure la pantalla. Peor sería reventar el panel entero por una marca.
  }
  return actuales;
}
