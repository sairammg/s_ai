import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Los canjes de la última semana, para el aviso de la portada.
 *
 * Pública y de solo lectura. Devuelve horas y nada más: la función
 * `activaciones_recientes` (`supabase/actividad.sql`) no deja salir ni el
 * código ni el comprador.
 *
 * Falla en SILENCIO y hacia vacío: si la función todavía no existe o la base
 * no contesta, la portada simplemente no enseña el aviso. Un aviso que no sale
 * no le cuesta nada a nadie; uno que se inventa sí.
 */
export async function GET() {
  let recientes: string[] = [];
  try {
    const supabase = createServerClient();
    const { data, error } = await supabase.rpc("activaciones_recientes");
    if (!error && Array.isArray(data)) {
      recientes = data
        .map((r: { hace?: unknown }) => (typeof r?.hace === "string" ? r.hace : null))
        .filter((x): x is string => !!x);
    }
  } catch {
    recientes = [];
  }

  return NextResponse.json(
    { recientes },
    // Cinco minutos en caché compartida: la portada la pide cada visita y el
    // dato no cambia más rápido que eso.
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  );
}
