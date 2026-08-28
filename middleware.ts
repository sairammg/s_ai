import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL MIDDLEWARE QUE FALTABA
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── El síntoma ─────────────────────────────────────────────────────────────
 *
 * «Inicia sesión y no pasa nada.» El alumno entra, la pantalla dice «Ya
 * iniciaste sesión como …», toca «Entrar a la app» — y vuelve a la misma
 * pantalla. Una y otra vez, sin ningún error a la vista.
 *
 * ── Por qué ────────────────────────────────────────────────────────────────
 *
 * No fallaba el acceso: fallaba QUIÉN VE LA SESIÓN.
 *
 * El navegador guarda la sesión y sabe refrescarla solo. El servidor la lee de
 * una cookie, y esa cookie caduca con el token de acceso —una hora— y NO se
 * renueva sola. Peor: un Server Component no puede escribir cookies durante el
 * render, así que el `set` de `lib/supabase/server.ts` lanza y su `try/catch`
 * se lo traga en silencio. Nunca hubo un error que ver.
 *
 * Con la cookie vencida, `/app` no encuentra usuario y redirige a `/entrar`.
 * Y `/entrar` pregunta al NAVEGADOR, que sí tiene sesión, así que pinta «ya
 * iniciaste sesión». Bucle cerrado y sin salida: el alumno no puede entrar y
 * tampoco puede volver a escribir su correo, porque el formulario no aparece.
 *
 * ── Qué hace esto ──────────────────────────────────────────────────────────
 *
 * `@supabase/ssr` refresca el token en el middleware y en ningún otro sitio.
 * Aquí sí se pueden escribir cookies, porque estamos en la respuesta y no a
 * media renderización.
 *
 * La llamada a `getUser()` NO es decorativa y no se puede quitar: es la que
 * dispara el refresco. Sin ella, esto es un middleware que no hace nada.
 *
 * ── Cuánto tiempo llevaba roto ─────────────────────────────────────────────
 *
 * Desde siempre: este archivo no existía. Solo se nota cuando el token pasa de
 * una hora, así que quien entraba y estudiaba seguido no lo veía nunca, y
 * quien volvía al día siguiente se quedaba fuera sin saber por qué. Con diez
 * cuentas y dos personas practicando, es una explicación candidata a por qué
 * ocho no volvieron.
 */
export async function middleware(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(porPoner: { name: string; value: string; options?: CookieOptions }[]) {
          // Se escriben en los DOS sitios a propósito: en la petición para que
          // lo que venga después en esta misma pasada ya vea el token nuevo, y
          // en la respuesta para que el navegador se lo quede.
          porPoner.forEach(({ name, value }: { name: string; value: string }) =>
            request.cookies.set(name, value)
          );
          respuesta = NextResponse.next({ request });
          porPoner.forEach(
            ({ name, value, options }: { name: string; value: string; options?: CookieOptions }) =>
              respuesta.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // ESTA LÍNEA ES EL MIDDLEWARE. `getUser` valida el token contra Supabase y,
  // si venció, lo renueva con el de refresco y llama a `setAll`. Quitarla deja
  // el archivo en pie y el fallo intacto.
  await supabase.auth.getUser();

  return respuesta;
}

export const config = {
  /**
   * Todo menos lo que no tiene sesión que refrescar.
   *
   * Los estáticos y las imágenes se excluyen porque cada uno dispararía una
   * llamada a Supabase: en una pantalla con veinte recursos serían veinte
   * validaciones de token para pintar una página.
   */
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?|ttf)$).*)",
  ],
};
