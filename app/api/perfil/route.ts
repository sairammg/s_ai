import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * El perfil del alumno: quién es, no cómo quiere su asistente.
 *
 * Va aparte de `/api/perfil-ia` a propósito: aquello configura el tutor —tono,
 * largo, en qué se atora— y esto dice en qué año va. Se contestan en momentos
 * distintos y se cambian por motivos distintos.
 *
 * GET    → el perfil, o `null` si la fila no existe todavía.
 * PATCH  → guarda lo que venga. `alta_en` se sella en el SERVIDOR.
 *
 * La fila la crea el disparador de `auth.users` al registrarse, así que aquí
 * solo se actualiza. Si no existiera —una cuenta anterior al disparador— se
 * inserta, que es más barato que dejar al alumno sin perfil.
 */

const ANIOS = new Set(["1", "2", "3", "4", "5", "internado"]);
const USOS = new Set(["parciales", "enarm", "ambos"]);
const COLUMNAS = "escuela, anio, uso, alta_en";

export async function GET() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const { data, error } = await supabase
    .from("profiles")
    .select(COLUMNAS)
    .eq("id", user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });
  return NextResponse.json({ perfil: data ?? null }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let c: { escuela?: unknown; anio?: unknown; uso?: unknown; alta?: unknown };
  try { c = await req.json(); } catch { return NextResponse.json({ error: "json_invalido" }, { status: 400 }); }

  const cambios: Record<string, unknown> = {};
  if (typeof c.escuela === "string") cambios.escuela = c.escuela.trim().slice(0, 120) || null;
  /* Las listas cerradas se validan aquí Y en la base. Aquí para dar un error
     legible; en la base porque un cliente modificado no pasa por aquí. */
  if (typeof c.anio === "string" && ANIOS.has(c.anio)) cambios.anio = c.anio;
  if (typeof c.uso === "string" && USOS.has(c.uso)) cambios.uso = c.uso;
  /* La FECHA del alta la pone el servidor, no el cliente: es el sello de que
     pasó por ahí, y un cliente que se la inventara podría saltarse el alta
     diciendo que ya la hizo. */
  if (c.alta === true) cambios.alta_en = new Date().toISOString();

  if (!Object.keys(cambios).length) return NextResponse.json({ error: "sin_cambios" }, { status: 400 });

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, ...cambios }, { onConflict: "id" });

  if (error) return NextResponse.json({ error: "guardado", detalle: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
