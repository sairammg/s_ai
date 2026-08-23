import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { claveHilo } from "@/lib/hilo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cuántas conversaciones se listan. Es un repaso, no un archivo histórico. */
const LISTADO = 30;

/**
 * Las conversaciones guardadas.
 *
 * Con `?pregunta=…` devuelve la de ese reactivo, para que al volver a caer en
 * él aparezca lo que ya se dijeron en vez del botón. Sin parámetros, lista las
 * últimas — que es el «historial de chats».
 *
 * Se guardan solas desde `/api/explicar`; aquí solo se leen y se borran.
 */
export async function GET(req: NextRequest) {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const pregunta = req.nextUrl.searchParams.get("pregunta");

  if (pregunta) {
    const { data, error } = await sb
      .from("hilos_ia")
      .select("turnos")
      .eq("clave", claveHilo(pregunta))
      .maybeSingle();
    if (error) {
      console.error("[hilos] uno:", error.message);
      return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
    }
    return NextResponse.json({ turnos: data?.turnos ?? null });
  }

  const { data, error } = await sb
    .from("hilos_ia")
    .select("id, pregunta, tema, turnos, actualizado_en")
    .order("actualizado_en", { ascending: false })
    .limit(LISTADO);
  if (error) {
    console.error("[hilos] lista:", error.message);
    return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  }
  return NextResponse.json({ hilos: data ?? [] });
}

export async function DELETE(req: NextRequest) {
  const sb = createServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "id", mensaje: "Falta el id." }, { status: 400 });
  }
  // El `eq("user_id")` es redundante con RLS y va de todos modos: si algún día
  // alguien afloja una política, el borrado no se vuelve global.
  const { error } = await sb.from("hilos_ia").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "db", mensaje: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
