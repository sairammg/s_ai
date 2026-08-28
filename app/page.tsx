"use client";

import { useRouter } from "next/navigation";
import { Landing as Portada } from "@/components/inicio/landing";

/**
 * `/` — la portada, y solo la portada.
 *
 * ── Por qué el login se mudó a `/entrar` ───────────────────────────────────
 *
 * Antes esta ruta era el formulario, y cuando llegó la portada la puse encima:
 * una sola página con la presentación arriba y la entrada abajo. Funcionaba,
 * pero mezclaba dos trabajos —convencer y dejar pasar— en un mismo sitio, y el
 * formulario asomaba al final de la portada aunque nadie lo hubiera pedido.
 *
 * Ahora son dos rutas. Lo que había que revisar antes de separarlas, porque
 * cuatro cosas apuntaban aquí y romper cualquiera deja fuera a quien ya tiene
 * cuenta:
 *
 *   app/app/page.tsx           redirigía a «/» sin sesión   -> «/entrar»
 *   app/admin/reglas/page.tsx  ídem                          -> «/entrar»
 *   app/auth/callback/route.ts mandaba los errores a «/?error» -> «/entrar?error»
 *   la portada                 bajaba con scroll             -> navega
 *
 * Los enlaces de los correos NO tocan esta ruta: van a `/auth/callback`, que
 * vive aparte y no se movió. Ese era el riesgo real —romper el acceso por
 * código a las cuentas que ya existen— y no se corrió.
 */
export default function Portal() {
  const router = useRouter();

  return (
    <Portada
      onEntrar={() => {
        // `push` y no `<a href>`: la portada es cliente y ya tiene el enrutador
        // cargado, así que la navegación es instantánea en vez de recargar la
        // página entera y volver a pedir la hoja de estilos.
        router.push("/entrar");
      }}
    />
  );
}
