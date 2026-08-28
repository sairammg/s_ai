import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { origenPublico } from "@/lib/origen";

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
  const base = origenPublico(req, origin);
  const alLogin = (motivo: string) =>
    NextResponse.redirect(`${base}/entrar?error=${encodeURIComponent(motivo)}`);

  // Supabase avisa de los enlaces vencidos por query o por fragmento. El
  // fragmento no llega al servidor: ese lo lee el login en el navegador.
  const errorSupabase = searchParams.get("error_code") || searchParams.get("error");
  if (errorSupabase) return alLogin(errorSupabase);

  const supabase = createServerClient();

  // Supabase manda el enlace de dos formas según la plantilla: `code` (PKCE,
  // necesita el verificador que guardó este mismo navegador al pedirlo) o
  // `token_hash` (se canjea solo). Aceptar las dos evita que un correo viejo
  // o abierto en otro navegador termine en un error sin salida.
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type");
  const code = searchParams.get("code");

  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: (tipo as any) || "email",
    });
    if (error) return alLogin("enlace_invalido");
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return alLogin("enlace_invalido");
  } else {
    return alLogin("sin_codigo");
  }

  // El correo de recuperación pide `next=/auth/recuperar`. Solo se aceptan
  // rutas internas: un `next` con host propio sería un redirect abierto.
  const next = searchParams.get("next");
  const destino = next && /^\/[^/\\]/.test(next) ? next : "/app";

  return NextResponse.redirect(`${base}${destino}`);
}
