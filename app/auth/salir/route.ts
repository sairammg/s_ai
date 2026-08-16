import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

/**
 * Cierra la sesión y regresa al login.
 *
 * Se cierra en el servidor para que la cookie se borre de verdad: si solo se
 * llamara desde el navegador, la sesión seguiría viva para las rutas de API
 * y el muro de pago seguiría viendo al mismo usuario.
 */
export async function GET(req: NextRequest) {
  const { origin } = new URL(req.url);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || origin).replace(/\/+$/, "");

  const supabase = createServerClient();
  await supabase.auth.signOut();

  const res = NextResponse.redirect(`${base}/?salio=1`);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
