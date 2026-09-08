import { NextResponse } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// El banco completo vive en el servidor. Antes viajaba dentro de app.html:
// cualquiera con la consola del navegador abierta lo tenía entero sin pagar.
type Banco = Record<string, any>;
let CACHE: Banco | null = null;

function banco(): Banco {
  if (!CACHE) {
    CACHE = JSON.parse(
      readFileSync(join(process.cwd(), "data", "contenido.json"), "utf8")
    );
    /*
     * Los casos del Dxdle viven en su PROPIO archivo y se pegan aquí.
     *
     * Aparte porque los escribe una persona a mano, caso por caso, y mezclarlos
     * con los 864 elementos de `contenido.json` haría que cada corrección
     * ortográfica tocara el archivo grande. Pegados aquí, en cambio, pasan por
     * el mismo muro que todo lo demás: si vivieran en `/public` para ahorrarse
     * esta línea, dejarían de estar detrás del muro y esa es la regla 1.
     *
     * Si el archivo no existe todavía, el banco se queda sin esa llave y el
     * juego enseña su estado vacío. No revienta: no tener casos aún es un
     * estado normal, no un error.
     */
    try {
      const dx = JSON.parse(
        readFileSync(join(process.cwd(), "data", "casos-dx.json"), "utf8")
      );
      // Los renglones con `_ejemplo` son la plantilla del archivo, no casos.
      CACHE!.CASOS_DX = Array.isArray(dx)
        ? dx.filter((c) => c && !c._ejemplo)
        : [];
    } catch {
      CACHE!.CASOS_DX = [];
    }
    /*
     * El Farmadle: 200 casos escritos a mano en `scripts/farmadle/unidad*.md`
     * y exportados con `python3 scripts/farmadle/exportar.py`. Mismo trato
     * que el Dxdle —archivo propio, pegado aquí, detrás del muro—, y por la
     * misma razón: si viviera en `/public` sería descargable sin pagar.
     *
     * El catálogo (los 457 nombres del autocompletado y las 89 tablas por
     * familia) va aparte y NO se recorta: los nombres incluyen distractores
     * a propósito para que la lista no delate las respuestas, y una tabla
     * solo se abre al cerrar un caso que ya se tenía.
     */
    try {
      const fd = JSON.parse(
        readFileSync(join(process.cwd(), "data", "casos-farmadle.json"), "utf8")
      );
      CACHE!.CASOS_FARMADLE = Array.isArray(fd) ? fd : [];
    } catch {
      CACHE!.CASOS_FARMADLE = [];
    }
    try {
      CACHE!.FARMADLE_CATALOGO = JSON.parse(
        readFileSync(join(process.cwd(), "data", "farmadle-catalogo.json"), "utf8")
      );
    } catch {
      CACHE!.FARMADLE_CATALOGO = { farmaco: [], familias_tabla: {} };
    }
  }
  return CACHE!;
}

/**
 * Cada banco se limita distinto porque su forma es distinta.
 *
 * CASOS son 22 problemas de lab repartidos en 13 temas, de 1 a 3 cada uno:
 * recortar "n por tema" no recorta nada. Se limita por temas completos, que
 * además cuenta mejor como oferta — pruebas unos temas enteros, no pedazos.
 *
 * Los otros tres tienen decenas de elementos por tema, así que "n por tema"
 * deja probar todo el temario sin regalar el banco.
 */
const LIMITES: Record<string, { modo: "porTema" | "temasCompletos"; n: number }> = {
  CASOS:        { modo: "temasCompletos", n: 2 }, //  3 gratis de  22 · 86% tras el muro
  CASOS_TEORIA: { modo: "porTema",        n: 3 }, // 54 gratis de 553 · 90%
  DR_CASOS:     { modo: "porTema",        n: 2 }, // 30 gratis de 135 · 78%
  FLASHCARDS:   { modo: "porTema",        n: 2 }, // 36 gratis de 154 · 77%
  /*
   * El Dxdle es UN caso al día para todos, elegido con la fecha como semilla.
   * Recortarlo «n por tema» le daría a un alumno free un banco distinto del de
   * uno de pago, y con eso el caso del día dejaría de ser el mismo para los dos
   * — que es lo único que hace que se lo cuenten en el pasillo.
   *
   * Va entero, y no es regalar el banco: son unos pocos casos y el valor está
   * en resolverlos, no en leerlos. La probadita aquí sería peor que no tenerlo.
   */
  CASOS_DX:     { modo: "porTema",        n: 999 },
  /*
   * El Farmadle son 200 casos en 23 temas. Dos por tema deja probar los 23
   * —46 casos, el 77 % tras el muro, en la línea de los otros bancos— y como
   * el «caso de hoy» se elige con la fecha sobre lo que cada alumno recibió,
   * sigue siendo el mismo para todos los del mismo plan.
   */
  CASOS_FARMADLE: { modo: "porTema",      n: 2 }, // 46 gratis de 200 · 77%
};

const tema = (x: any) => String(x?.tema ?? "_");

/**
 * Los temas asesinos del banco COMPLETO, aunque el alumno reciba la probadita.
 *
 * El dominio los pondera ×1.6. Si la lista se dedujera del contenido recortado,
 * un asesino cuyos reactivos quedaron fuera del plan gratis no se marcaría, y
 * el mismo alumno con las mismas respuestas vería un porcentaje distinto antes
 * y después de pagar. El peso de un tema es información del temario, no
 * producto de pago: va completa siempre.
 */
/**
 * Qué proporción de reactivos asesinos hace que un TEMA sea asesino.
 *
 * Antes bastaba con uno solo, y el resultado fue que los dieciocho temas del
 * temario quedaban marcados — sus proporciones reales van del 30 % al 57 %.
 * Con todos marcados, el ×1.6 de `lib/dominio.ts` se aplicaba por igual a
 * todo: el «dominio ponderado» era matemáticamente IDÉNTICO al simple, la
 * etiqueta roja salía en el 100 % de las filas del panel, y el texto de
 * Progreso —«fallar ahí baja más que fallar en el resto»— era falso, porque no
 * había resto.
 *
 * Con 0.45 quedan siete de dieciocho. Una señal que aparece siempre no es una
 * señal; una que aparece en poco más de un tercio, sí.
 */
const UMBRAL_ASESINO = 0.45;

function temasAsesinos(b: Banco): string[] {
  const cuenta = new Map<string, { asesinos: number; total: number }>();
  for (const nombre of ["CASOS", "CASOS_TEORIA", "DR_CASOS", "FLASHCARDS"]) {
    for (const it of b[nombre] ?? []) {
      const t = tema(it);
      if (t === "_") continue;
      const c = cuenta.get(t) ?? { asesinos: 0, total: 0 };
      c.total++;
      if ((it as any)?.asesino || (it as any)?.killer) c.asesinos++;
      cuenta.set(t, c);
    }
  }
  return [...cuenta.entries()]
    .filter(([, c]) => c.total > 0 && c.asesinos / c.total >= UMBRAL_ASESINO)
    .map(([t]) => t);
}

/** Deja n elementos por cada tema. */
function porTema(arr: any[], n: number): any[] {
  const vistos = new Map<string, number>();
  const salida: any[] = [];
  for (const it of arr) {
    const t = tema(it);
    const c = vistos.get(t) ?? 0;
    if (c < n) { vistos.set(t, c + 1); salida.push(it); }
  }
  return salida;
}

/** Deja completos los primeros n temas y esconde el resto. */
function temasCompletos(arr: any[], n: number): any[] {
  const orden: string[] = [];
  for (const it of arr) {
    const t = tema(it);
    if (!orden.includes(t)) orden.push(t);
  }
  const libres = new Set(orden.slice(0, n));
  return arr.filter((it) => libres.has(tema(it)));
}

function probadita(nombre: string, arr: any[]): any[] {
  const cfg = LIMITES[nombre];
  if (!cfg) return arr.slice(0, 3); // banco nuevo sin configurar: cerrado por defecto
  return cfg.modo === "temasCompletos"
    ? temasCompletos(arr, cfg.n)
    : porTema(arr, cfg.n);
}

export async function GET() {
  const supabase = createServerClient();

  const { data: { user } } = await supabase.auth.getUser();

  // Sin sesión no se entrega nada. Falla cerrado, no abierto.
  if (!user) {
    return NextResponse.json({ error: "no_auth" }, { status: 401 });
  }

  const { data: acceso, error } = await supabase
    .from("accesos")
    .select("tipo")
    .eq("user_id", user.id)
    .eq("tipo", "deep")
    .maybeSingle();

  // Si la consulta falla, tratamos como free: nunca regalamos el banco completo
  // por un error de red.
  const deep = !error && !!acceso;

  const b = banco();
  const cuerpo: Banco = {};
  for (const nombre of ["CASOS", "CASOS_TEORIA", "DR_CASOS", "FLASHCARDS", "CASOS_DX", "CASOS_FARMADLE"]) {
    const arr = b[nombre] ?? [];
    cuerpo[nombre] = deep ? arr : probadita(nombre, arr);
  }
  // El catálogo del Farmadle no es un banco: va entero, ver `banco()`.
  cuerpo.FARMADLE_CATALOGO = b.FARMADLE_CATALOGO ?? { farmaco: [], familias_tabla: {} };

  return NextResponse.json(
    { deep, asesinos: temasAsesinos(b), contenido: cuerpo },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
