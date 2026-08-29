import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Los eventos que el alumno pone en su calendario.
 *
 * Solo lo que la app NO puede calcular. El parcial y el día de acabar el
 * temario no pasan por aquí: son consecuencia de la fecha del examen y de lo
 * practicado, y guardarlos los dejaría desfasados en cuanto cambie cualquiera
 * de los dos.
 *
 * ── Si la migración no se ha corrido ───────────────────────────────────────
 *
 * `supabase/eventos.sql` crea la tabla. Mientras no exista, el GET devuelve
 * lista vacía con `tabla: false` en vez de un 500: la app se queda con su copia
 * local y sigue funcionando, y quien mire los logs ve por qué no sincroniza.
 * Reventar aquí dejaría el calendario en blanco sin decir nada.
 */

const LIMITE_NOMBRE = 80;
/** Un tope sano: nadie planea mil eventos para un parcial a dos semanas. */
const LIMITE_EVENTOS = 200;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** ¿El error es «esa tabla no existe» y no otra cosa? */
function faltaLaTabla(mensaje: string) {
  return /eventos/i.test(mensaje) && /(does not exist|schema cache|relation)/i.test(mensaje);
}

export async function GET() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const { data, error } = await supabase
    .from("eventos")
    .select("id, dia, nombre")
    .eq("user_id", user.id)
    .order("dia", { ascending: true })
    .limit(LIMITE_EVENTOS);

  if (error) {
    if (faltaLaTabla(error.message)) {
      console.warn("[eventos] la tabla no existe todavía; corre supabase/eventos.sql");
      return NextResponse.json({ eventos: [], tabla: false });
    }
    console.error("[eventos] GET", error.message);
    return NextResponse.json({ error: "no_se_pudo" }, { status: 500 });
  }

  return NextResponse.json(
    { eventos: data ?? [], tabla: true },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const cuerpo = await req.json().catch(() => null);
  const id = String(cuerpo?.id ?? "");
  const dia = String(cuerpo?.dia ?? "");
  const nombre = String(cuerpo?.nombre ?? "").trim();

  // Se valida aquí y no solo en el navegador: el `check` de la tabla es la
  // última línea, no la primera, y un 400 con motivo se depura mejor que un
  // error de Postgres.
  if (!UUID.test(id)) return NextResponse.json({ error: "id_invalido" }, { status: 400 });
  if (!DIA.test(dia)) return NextResponse.json({ error: "dia_invalido" }, { status: 400 });
  if (!nombre || nombre.length > LIMITE_NOMBRE) {
    return NextResponse.json({ error: "nombre_invalido" }, { status: 400 });
  }

  // `upsert` y no `insert`: la app reintenta lo que quedó en su cola cuando se
  // cayó la red, y un evento que sí llegó a guardarse no puede hacer fallar el
  // reintento entero.
  const { error } = await supabase
    .from("eventos")
    .upsert({ id, user_id: user.id, dia, nombre }, { onConflict: "id" });

  if (error) {
    if (faltaLaTabla(error.message)) {
      return NextResponse.json({ error: "sin_tabla" }, { status: 503 });
    }
    console.error("[eventos] POST", error.message);
    return NextResponse.json({ error: "no_se_pudo" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return NextResponse.json({ error: "id_invalido" }, { status: 400 });

  // El `eq` del user_id es redundante con la política de RLS y va igual: si
  // algún día alguien desactiva la política por error, esto sigue impidiendo
  // que un id ajeno se borre.
  const { error } = await supabase
    .from("eventos")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (faltaLaTabla(error.message)) {
      return NextResponse.json({ error: "sin_tabla" }, { status: 503 });
    }
    console.error("[eventos] DELETE", error.message);
    return NextResponse.json({ error: "no_se_pudo" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
