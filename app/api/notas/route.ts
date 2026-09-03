import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cuántas notas se listan. Es un cuaderno de repaso, no un archivo. */
const LISTADO = 100;

/** Topes de tamaño. Van en el servidor porque el del navegador se salta. */
const MAX_TITULO = 120;
const MAX_CUERPO = 20000;
const MAX_TEMA = 120;

/**
 * LAS NOTAS DEL ALUMNO.
 *
 * Las escribe él, no la IA: eso es lo que hace que esta ruta sea tan corta.
 * No hay saldo que descontar, ni modelo al que llamar, ni nada que validar más
 * allá del tamaño — un texto suyo que él vuelve a leer.
 *
 * `GET`     lista las suyas, la más reciente primero.
 * `POST`    crea si no lleva `id`, actualiza si lo lleva.
 * `DELETE`  borra por `id`.
 */
export async function GET() {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const { data, error } = await sb
    .from("notas")
    .select("id, titulo, tema, cuerpo, actualizado_en")
    .order("actualizado_en", { ascending: false })
    .limit(LISTADO);

  if (error) {
    console.error("[notas] lista:", error.message);
    return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  }
  return NextResponse.json({ notas: data ?? [] });
}

export async function POST(req: NextRequest) {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let cuerpoPeticion: unknown;
  try { cuerpoPeticion = await req.json(); }
  catch { return NextResponse.json({ error: "json" }, { status: 400 }); }

  const p = cuerpoPeticion as { id?: number; titulo?: string; tema?: string | null; cuerpo?: string };

  /* Se recorta en vez de rechazar: quien acaba de escribir mil palabras
     prefiere que se guarden las que caben a perderlas por un error. */
  const titulo = String(p.titulo ?? "").slice(0, MAX_TITULO);
  const cuerpo = String(p.cuerpo ?? "").slice(0, MAX_CUERPO);
  const tema = p.tema ? String(p.tema).slice(0, MAX_TEMA) : null;

  /* Una nota sin nada NO se guarda. Sin esto, abrir la pantalla y no escribir
     dejaba una fila vacía en la lista cada vez. */
  if (!titulo.trim() && !cuerpo.trim()) {
    return NextResponse.json({ error: "vacia", mensaje: "La nota está vacía." }, { status: 400 });
  }

  const campos = { titulo, tema, cuerpo, actualizado_en: new Date().toISOString() };

  if (p.id != null) {
    /* El `eq("user_id")` es redundante con RLS y va de todos modos: si algún
       día alguien afloja una política, la actualización no se vuelve global. */
    const { data, error } = await sb
      .from("notas")
      .update(campos)
      .eq("id", p.id)
      .eq("user_id", user.id)
      .select("id, titulo, tema, cuerpo, actualizado_en")
      .maybeSingle();
    if (error) {
      console.error("[notas] update:", error.message);
      return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: "no_existe" }, { status: 404 });
    return NextResponse.json({ nota: data });
  }

  const { data, error } = await sb
    .from("notas")
    .insert({ ...campos, user_id: user.id })
    .select("id, titulo, tema, cuerpo, actualizado_en")
    .single();
  if (error) {
    console.error("[notas] insert:", error.message);
    return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  }
  return NextResponse.json({ nota: data });
}

export async function DELETE(req: NextRequest) {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "id", mensaje: "Falta el id." }, { status: 400 });
  }

  const { error } = await sb.from("notas").delete().eq("id", id).eq("user_id", user.id);
  if (error) {
    console.error("[notas] delete:", error.message);
    return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
