import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Canjea un código de pago manual → otorga acceso 'deep'. Toda la validación vive en la RPC.
export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  let codigo = "";
  try { codigo = (await req.json())?.codigo?.trim() ?? ""; } catch {}
  if (!codigo) return NextResponse.json({ error: "Falta el código" }, { status: 400 });

  const { data, error } = await supabase.rpc("canjear_codigo", { p_codigo: codigo });
  if (error) return NextResponse.json({ error: "Error al canjear" }, { status: 500 });

  const map: Record<string, { ok: boolean; msg: string; status: number }> = {
    ok:        { ok: true,  msg: "¡Listo! Desbloqueaste el s_ai semestral.", status: 200 },
    invalido:  { ok: false, msg: "Ese código no existe.", status: 400 },
    usado:     { ok: false, msg: "Ese código ya se usó.", status: 409 },
    caducado:  { ok: false, msg: "Ese código ya caducó.", status: 410 },
    no_auth:   { ok: false, msg: "Inicia sesión primero.", status: 401 },
  };
  const r = map[data as string] ?? { ok: false, msg: "No se pudo canjear.", status: 400 };
  return NextResponse.json({ ok: r.ok, mensaje: r.msg }, { status: r.status });
}
