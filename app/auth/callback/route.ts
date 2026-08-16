import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

/**
 * Intercambia el código del magic link por una sesión y entra a la app.
 *
 * Falla cerrado: si no hay código, si el intercambio falla o si Supabase
 * manda un error, se regresa al login con el motivo. Antes se redirigía a
 * `/app` pasara lo que pasara, así que un enlace vencido aterrizaba en la
 * app sin sesión y sin explicación.
 */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || origin).replace(/\/+$/, "");
  const alLogin = (motivo: string) =>
    NextResponse.redirect(`${base}/?error=${encodeURIComponent(motivo)}`);

  // Supabase avisa de los enlaces vencidos por query o por fragmento. El
  // fragmento no llega al servidor: ese lo lee el login en el navegador.
  const errorSupabase = searchParams.get("error_code") || searchParams.get("error");
  if (errorSupabase) return alLogin(errorSupabase);

  const code = searchParams.get("code");
  if (!code) return alLogin("sin_codigo");

  const supabase = createServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return alLogin("enlace_invalido");

  // El correo de recuperación pide `next=/auth/recuperar`. Solo se aceptan
  // rutas internas: un `next` con host propio sería un redirect abierto.
  const next = searchParams.get("next");
  const destino = next && /^\/[^/\\]/.test(next) ? next : "/app";

  return NextResponse.redirect(`${base}${destino}`);
}
