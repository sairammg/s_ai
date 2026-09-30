import { NextResponse } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createServerClient } from "@/lib/supabase/server";
import { accesosDe } from "@/lib/acceso-servidor";
import { ACCESOS, ACCESO_DE_BANCO, IDS_ACCESO, abre } from "@/lib/materias";
import { claveDeHoy, indiceDelDia } from "@/lib/farmadle";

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
     * El Farmadle: 200 casos escritos a mano en `scripts/farmadle/unidad*.md`
     * y exportados con `python3 scripts/farmadle/exportar.py`. Archivo propio
     * y pegado aquí, detrás del muro: si viviera en `/public` sería
     * descargable sin pagar.
     *
     * Aquí vivió también `CASOS_DX`, el banco del Dxdle. Nunca pasó de la
     * plantilla y el juego se sustituyó por el caso del día del Farmadle.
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

    /*
     * LAS MATERIAS CON ARCHIVO PROPIO.
     *
     * Farmacología reparte su banco entre tres archivos y se carga arriba, a
     * mano, porque así creció. Las demás traen uno cada una —lo dice
     * `ACCESOS[x].archivo`— con la misma forma que `contenido.json`: un objeto
     * con una clave por banco.
     *
     * Un archivo que falte o que no se pueda leer deja sus bancos VACÍOS, no
     * revienta la ruta. Es la diferencia entre «Patología todavía no tiene
     * casos» y «la app no carga»: lo primero es el estado normal hoy, y lo
     * segundo se llevaría por delante Farmacología, que sí funciona. Cada
     * banco se declara siempre, aunque venga vacío, para que el recorte y el
     * conteo de más abajo no tengan que preguntar si existe.
     */
    for (const id of IDS_ACCESO) {
      const archivo = ACCESOS[id].archivo;
      if (!archivo) continue;
      let leido: Record<string, unknown> = {};
      try {
        leido = JSON.parse(readFileSync(join(process.cwd(), "data", archivo), "utf8"));
      } catch {
        leido = {};
      }
      for (const nombre of ACCESOS[id].bancos) {
        const arr = (leido as Record<string, unknown>)[nombre];
        CACHE![nombre] = Array.isArray(arr) ? arr : [];
      }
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
   * El Farmadle son 200 casos en 23 temas. Dos por tema deja probar los 23
   * —46 casos, el 77 % tras el muro, en la línea de los otros bancos—.
   *
   * Aparte va EL CASO DEL DÍA: uno de los 200, elegido con la fecha de
   * Monterrey como semilla, el mismo para todos y GRATIS aunque no esté
   * entre los 46. Si se eligiera sobre lo que cada alumno recibió, el de
   * free y el de deep tendrían casos distintos y dejaría de ser «el del
   * día» — que es lo único que hace que se lo cuenten en el pasillo. Ver
   * `GET`, donde se añade a la respuesta de free.
   */
  CASOS_FARMADLE: { modo: "porTema",      n: 2 }, // 46 gratis de 200 · 77%
  /*
   * Los bancos de las materias nuevas, con la probadita puesta desde el
   * primer día. Están vacíos, así que hoy no recortan nada — y esa es la
   * razón de escribirlos ya: el `if (!cfg)` de `probadita` deja un banco sin
   * configurar en TRES elementos para todo el mundo, incluido quien pagó. El
   * día que se llene el archivo, un banco olvidado aquí no se notaría como un
   * error sino como una materia comprada que solo enseña tres casos.
   *
   * Dos por tema es la proporción de los otros cuatro (77–90 % tras el muro);
   * cuando haya banco de verdad se recalcula con la forma que tenga.
   */
  PATO_CASOS:   { modo: "porTema",        n: 2 },
  SEMIO_CASOS:  { modo: "porTema",        n: 2 },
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

  /* QUÉ COMPRÓ, POR MATERIA. Una sola consulta para todas: antes se preguntaba
     «¿tiene deep?» y la respuesta valía para el banco entero, porque el banco
     entero era una materia. Ahora cada banco se recorta contra SU materia.

     `accesosDe` falla cerrado —conjunto vacío si la consulta revienta—, así
     que un error de red entrega la probadita y nunca el banco completo. */
  const otorgados = await accesosDe(supabase, user.id);

  /* `deep` se queda significando FARMACOLOGÍA y no «compró algo».
     Es lo que lee `esDeep()` en el navegador para decidir si enseña el muro, y
     es lo único que había cuando se escribió. Con «compró algo» bastaría pagar
     Semiología para que la app dejara de ofrecerle el plan de Farmacología a
     quien no lo tiene — el muro desaparecería sin que el banco se abriera, que
     es la peor de las dos mentiras posibles. El desglose va aparte, en
     `materias`. */
  const deep = abre(otorgados, "farmacologia");

  const b = banco();
  const cuerpo: Banco = {};
  for (const nombre of Object.keys(ACCESO_DE_BANCO)) {
    const arr = b[nombre] ?? [];
    cuerpo[nombre] = abre(otorgados, ACCESO_DE_BANCO[nombre]) ? arr : probadita(nombre, arr);
  }
  // El catálogo del Farmadle no es un banco: va entero, ver `banco()`.
  cuerpo.FARMADLE_CATALOGO = b.FARMADLE_CATALOGO ?? { farmaco: [], familias_tabla: {} };

  /* EL CASO DEL DÍA, GRATIS PARA TODOS. Se elige sobre el banco COMPLETO
     —ver `LIMITES`— y, si el alumno es free y no le tocó en su probadita,
     se le añade. El id viaja aparte para que el navegador no tenga que
     volver a calcularlo sobre una lista que puede ser distinta. */
  const todos: any[] = b.CASOS_FARMADLE ?? [];
  if (todos.length) {
    const hoy = todos[indiceDelDia(todos.length, claveDeHoy())];
    cuerpo.FARMADLE_HOY = hoy.id;
    if (!cuerpo.CASOS_FARMADLE.some((c: any) => c.id === hoy.id)) {
      cuerpo.CASOS_FARMADLE = [...cuerpo.CASOS_FARMADLE, hoy];
    }
  }

  /* EL ESTADO DE CADA MATERIA, dicho por el servidor.
     `abierta` es lo que compró; `elementos` es lo que hay en el archivo. Son
     dos cosas distintas y las dos hacen falta: una materia comprada y vacía no
     se puede ofrecer, y una materia con banco y sin comprar es justo la que
     lleva muro. Derivarlo de los archivos —y no de una bandera escrita a
     mano— es lo que impide anunciar una materia que no tiene nada dentro. */
  const materias = Object.fromEntries(
    IDS_ACCESO.map((id) => [
      id,
      {
        abierta: abre(otorgados, id),
        elementos: ACCESOS[id].bancos.reduce((n, k) => n + (b[k]?.length ?? 0), 0),
      },
    ])
  );

  return NextResponse.json(
    { deep, materias, asesinos: temasAsesinos(b), contenido: cuerpo },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
