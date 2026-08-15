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

const FREE_LIMIT = 5;

/** Deja FREE_LIMIT elementos por tema, para que la probadita cubra todos los temas. */
function probadita(arr: any[]): any[] {
  const porTema = new Map<string, number>();
  const salida: any[] = [];
  for (const item of arr) {
    const tema = String(item?.tema ?? "_");
    const n = porTema.get(tema) ?? 0;
    if (n < FREE_LIMIT) {
      porTema.set(tema, n + 1);
      salida.push(item);
    }
  }
  return salida;
}

export async function GET() {
  const supabase = createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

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
  const cuerpo = deep
    ? b
    : {
        CASOS: probadita(b.CASOS ?? []),
        CASOS_TEORIA: probadita(b.CASOS_TEORIA ?? []),
        DR_CASOS: probadita(b.DR_CASOS ?? []),
        FLASHCARDS: probadita(b.FLASHCARDS ?? []),
      };

  return NextResponse.json(
    { deep, contenido: cuerpo },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
