import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { accesosDe } from "@/lib/acceso-servidor";
import { IDS_ACCESO, abre } from "@/lib/materias";

export const runtime = "nodejs";

// Devuelve el estado del usuario para que el front sepa qué desbloquear.
export async function GET() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({
      auth: false,
      deep: false,
      // Cerradas, y dichas: sin este campo el cliente tendría que distinguir
      // «no vino el desglose» de «no tiene nada», que son lo mismo aquí.
      materias: Object.fromEntries(IDS_ACCESO.map((id) => [id, false])),
    });
  }

  const otorgados = await accesosDe(supabase, user.id);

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
    /* FARMACOLOGÍA, no «compró algo»: mismo criterio que `/api/contenido`, y
       por el mismo motivo —es la bandera con la que el navegador decide si
       enseña el muro—. Quien quiera saber de otra materia mira `materias`. */
    deep: abre(otorgados, "farmacologia"),
    materias: Object.fromEntries(IDS_ACCESO.map((id) => [id, abre(otorgados, id)])),
    email: user.email,
    explicaciones: saldo?.explicaciones ?? null,
  });
}
