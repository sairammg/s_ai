import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { ACCESOS, TODAS, esAcceso } from "@/lib/materias";

export const runtime = "nodejs";

/*
 * Canja un código de pago manual → otorga acceso 'deep' A UNA MATERIA. Toda la
 * validación vive en la RPC (`supabase/materias.sql`).
 *
 * Desde que los códigos pueden vender una sola materia, la RPC contesta
 * `ok:<materia>` en vez de `ok` a secas, y hay que decirle al alumno QUÉ
 * desbloqueó: un código de Patología que respondiera «desbloqueaste el s_ai
 * semestral» haría que abriera Farmacología a buscar lo que compró.
 *
 * El `ok` pelado se sigue aceptando: es lo que devuelve la versión anterior de
 * la función, y mientras la migración no esté corrida en el VPS es lo que va a
 * llegar. Vale por el plan completo, que es lo que esa versión otorgaba.
 */
export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  let codigo = "";
  try { codigo = (await req.json())?.codigo?.trim() ?? ""; } catch {}
  if (!codigo) return NextResponse.json({ error: "Falta el código" }, { status: 400 });

  const { data, error } = await supabase.rpc("canjear_codigo", { p_codigo: codigo });
  if (error) return NextResponse.json({ error: "Error al canjear" }, { status: 500 });

  const respuesta = String(data ?? "");

  if (respuesta === "ok" || respuesta.startsWith("ok:")) {
    const materia = respuesta.slice(3);
    const mensaje =
      esAcceso(materia)
        ? `¡Listo! Desbloqueaste ${ACCESOS[materia].nombre}.`
        : "¡Listo! Desbloqueaste el s_ai semestral.";
    // `materia` viaja para que la cuenta sepa a dónde mandarlo sin volver a
    // preguntar. `todas` cuando el código abrió el semestre completo.
    return NextResponse.json(
      { ok: true, mensaje, materia: esAcceso(materia) ? materia : TODAS },
      { status: 200 }
    );
  }

  const map: Record<string, { msg: string; status: number }> = {
    invalido:  { msg: "Ese código no existe.", status: 400 },
    usado:     { msg: "Ese código ya se usó.", status: 409 },
    caducado:  { msg: "Ese código ya caducó.", status: 410 },
    no_auth:   { msg: "Inicia sesión primero.", status: 401 },
  };
  const r = map[respuesta] ?? { msg: "No se pudo canjear.", status: 400 };
  return NextResponse.json({ ok: false, mensaje: r.msg }, { status: r.status });
}
