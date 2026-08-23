import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Devuelve el estado del usuario para que el front sepa qué desbloquear.
export async function GET() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ auth: false, deep: false });

  const { data: acceso } = await supabase
    .from("accesos")
    .select("tipo")
    .eq("user_id", user.id)
    .eq("tipo", "deep")
    .maybeSingle();

  // El saldo de explicaciones. `null` cuando nunca ha usado la IA: todavía no
  // tiene renglón, y decirle «0» sería mentirle — le tocan las de cortesía en
  // cuanto pida la primera.
  const { data: saldo } = await supabase
    .from("saldo_ia")
    .select("explicaciones")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    auth: true,
    deep: !!acceso,
    email: user.email,
    explicaciones: saldo?.explicaciones ?? null,
  });
}
