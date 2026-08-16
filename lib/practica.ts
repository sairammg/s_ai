/**
 * La lógica de la práctica de teoría, portada de `public/app.html` sin cambiar
 * una regla. Lo que cambia al migrar es la presentación, nunca esto.
 *
 * Equivalencias con el original: `drNorm` → `normalizar`, `drIsCorrect` →
 * `esCorrecta`, `casoShuffle` → `barajar`, `drMatch` → `sugerencias`,
 * `limitarFree` → `limitarGratis`.
 */

export type Caso = {
  tema: string;
  parcial: string;
  /** Los temas "asesinos" pesan ×1.6 en el dominio. Aquí solo se conserva. */
  asesino?: boolean;
  vineta: string;
  q?: string;
  ans: string;
  alias?: string[];
  exp: string;
};

/** Probadita del plan gratis: 5 casos por ronda. */
export const LIMITE_GRATIS = 5;

/** Minúsculas sin acentos ni signos: así se comparan las respuestas. */
export function normalizar(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Se acepta el nombre exacto, cualquier alias, o un prefijo de al menos 5
 * caracteres en cualquiera de los dos sentidos — "amoxi" por "amoxicilina".
 */
export function esCorrecta(caso: Caso, valor: string): boolean {
  const n = normalizar(valor);
  if (n === normalizar(caso.ans)) return true;
  if ((caso.alias || []).some((a) => normalizar(a) === n)) return true;
  const na = normalizar(caso.ans);
  return na.length >= 5 && (na.startsWith(n) || n.startsWith(na)) && n.length >= 5;
}

/** Barajado de Fisher-Yates: los casos no salen en orden de archivo. */
export function barajar<T>(a: T[]): T[] {
  const c = a.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** Recorta la ronda si el alumno es free. `recortada` alimenta el muro. */
export function limitarGratis<T>(arr: T[], deep: boolean): { ronda: T[]; recortada: boolean } {
  if (deep || arr.length <= LIMITE_GRATIS) return { ronda: arr, recortada: false };
  return { ronda: arr.slice(0, LIMITE_GRATIS), recortada: true };
}

/**
 * Autocompletado: coincide solo si EMPIEZA con lo tecleado — el nombre
 * completo o alguna de sus palabras. Ocho como máximo.
 */
export function sugerencias(consulta: string, casos: Caso[]): string[] {
  const n = normalizar(consulta);
  if (!n) return [];
  const nombres = [...new Set(casos.map((c) => c.ans))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
  const vistos = new Set<string>();
  return nombres
    .filter((nombre) => {
      const k = normalizar(nombre);
      if (vistos.has(k)) return false;
      vistos.add(k);
      if (k.startsWith(n)) return true;
      return nombre
        .split(/[^0-9A-Za-zÀ-ÿ]+/)
        .map(normalizar)
        .filter(Boolean)
        .some((w) => w.startsWith(n));
    })
    .slice(0, 8);
}

/** La pista del primer fallo, igual que en producción. */
export function pista(caso: Caso): string {
  return `Empieza con «${caso.ans[0]}» y es de ${caso.tema}.`;
}
