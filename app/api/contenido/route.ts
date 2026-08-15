import { NextResponse } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// El banco completo vive en el servidor. Antes viajaba dentro de app.html:
// cualquiera con la consola del navegador abierta lo tenía entero sin pagar.
type Banco = Record<string, any[]>;
let CACHE: Banco | null = null;

function banco(): Banco {
  if (!CACHE) {
    CACHE = JSON.parse(
      readFileSync(join(process.cwd(), "data", "contenido.json"), "utf8")
    );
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
  CASOS_TEORIA: { modo: "porTema",        n: 3 }, // 51 gratis de 527 · 90%
  DR_CASOS:     { modo: "porTema",        n: 2 }, // 28 gratis de 122 · 77%
  FLASHCARDS:   { modo: "porTema",        n: 2 }, // 36 gratis de 154 · 76%
};

const tema = (x: any) => String(x?.tema ?? "_");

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
  for (const nombre of ["CASOS", "CASOS_TEORIA", "DR_CASOS", "FLASHCARDS"]) {
    const arr = b[nombre] ?? [];
    cuerpo[nombre] = deep ? arr : probadita(nombre, arr);
  }

  return NextResponse.json(
    { deep, contenido: cuerpo },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
