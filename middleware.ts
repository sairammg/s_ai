import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Protege la app: /app y /api/mapa-estudio requieren sesión.
const PROTEGIDAS = ["/app", "/api/mapa-estudio"];

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    // Sin llaves → no protejas (deja pasar, nunca crashees)
    if (!url || !key) return res;

    const supabase = createServerClient(url, key, {
      cookies: {
        get: (n: string) => req.cookies.get(n)?.value,
        set: (n: string, v: string, o: any) => res.cookies.set({ name: n, value: v, ...o }),
        remove: (n: string, o: any) => res.cookies.set({ name: n, value: "", ...o }),
      },
    });
    const { data: { user } } = await supabase.auth.getUser();
    const path = req.nextUrl.pathname;
    if (PROTEGIDAS.some((p) => path.startsWith(p)) && !user) {
      const redir = req.nextUrl.clone();
      redir.pathname = "/";
      redir.searchParams.set("login", "1");
      return NextResponse.redirect(redir);
    }
  } catch (e) {
    // Cualquier fallo del gate NO debe tumbar la app: deja pasar.
    return res;
  }
  return res;
}

export const config = {
  matcher: ["/app/:path*", "/api/mapa-estudio/:path*"],
};
