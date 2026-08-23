import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Las reglas de la casa que obedece la IA, editables sin desplegar.
 *
 * El permiso se comprueba aquí Y en RLS. Duplicado a propósito: la política de
 * la base es la que de verdad protege —si esta ruta tuviera un hueco, seguiría
 * sin poder escribir— y la comprobación de aquí solo sirve para contestar un
 * 403 honesto en vez de un «se guardó» que no guardó nada.
 */

/** ¿Quién pregunta, y es admin? */
async function admin(sb: ReturnType<typeof createServerClient>) {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "no_auth" }, { status: 401 }) };
  const { data, error } = await sb.rpc("es_admin");
  if (error) {
    console.error("[reglas] es_admin:", error.message);
    return { error: NextResponse.json({ error: "rpc", mensaje: error.message }, { status: 500 }) };
  }
  if (!data) return { error: NextResponse.json({ error: "no_admin" }, { status: 403 }) };
  return { error: null };
}

export async function GET() {
  const sb = createServerClient();
  const { error: veto } = await admin(sb);
  if (veto) return veto;

  const { data, error } = await sb
    .from("reglas_ia")
    .select("id, regla, activa, orden")
    .order("orden", { ascending: true })
    .order("id", { ascending: true });
  if (error) return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  return NextResponse.json({ reglas: data ?? [] });
}

export async function POST(req: NextRequest) {
  const sb = createServerClient();
  const { error: veto } = await admin(sb);
  if (veto) return veto;

  let c: { id?: number; regla?: string; activa?: boolean; orden?: number };
  try { c = await req.json(); } catch {
    return NextResponse.json({ error: "json", mensaje: "Petición mal formada." }, { status: 400 });
  }

  const texto = (c.regla ?? "").trim();
  // Se valida al crear y al cambiar el texto, pero no al prender y apagar:
  // ese camino manda solo `activa` y no tiene por qué reenviar la regla.
  if (c.regla !== undefined && !texto) {
    return NextResponse.json({ error: "vacia", mensaje: "La regla no puede ir vacía." }, { status: 400 });
  }

  if (c.id == null) {
    // Nueva: al final de la lista. El hueco de diez deja meter algo en medio
    // después sin renumerar todo.
    const { data: ultima } = await sb
      .from("reglas_ia").select("orden").order("orden", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await sb
      .from("reglas_ia")
      .insert({ regla: texto, orden: (ultima?.orden ?? 0) + 10 })
      .select("id, regla, activa, orden")
      .single();
    if (error) return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
    return NextResponse.json({ regla: data });
  }

  const cambio: Record<string, unknown> = {};
  if (c.regla !== undefined) cambio.regla = texto;
  if (c.activa !== undefined) cambio.activa = c.activa;
  if (c.orden !== undefined) cambio.orden = c.orden;
  if (!Object.keys(cambio).length) {
    return NextResponse.json({ error: "nada", mensaje: "No mandaste nada que cambiar." }, { status: 400 });
  }

  const { data, error } = await sb
    .from("reglas_ia").update(cambio).eq("id", c.id)
    .select("id, regla, activa, orden").single();
  if (error) return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  return NextResponse.json({ regla: data });
}

export async function DELETE(req: NextRequest) {
  const sb = createServerClient();
  const { error: veto } = await admin(sb);
  if (veto) return veto;

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "id", mensaje: "Falta el id." }, { status: 400 });
  }
  const { error } = await sb.from("reglas_ia").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
