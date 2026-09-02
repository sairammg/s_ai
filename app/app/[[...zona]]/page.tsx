import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { Aplicacion } from "@/components/app/aplicacion";
// Se importa de `lib/zonas` y NO de `marco`: marco es un módulo de cliente, y
// reexportar desde él no sirve — lo que cruza la frontera sigue siendo una
// referencia de cliente, no la función. Ese fue el «zonaDesdeRuta is not a
// function» que reventó esta página la primera vez.
import { zonaDesdeRuta } from "@/lib/zonas";

/**
 * La app de práctica. Antes la servía `public/app.html` por reescritura.
 *
 * El candado vive aquí, en el servidor: sin sesión no se pinta nada y se
 * regresa al login. La versión de HTML hacía esto en el navegador y al migrar
 * se perdió — la app quedaba visible sin sesión, con todas las pantallas
 * pidiendo contenido que el servidor negaba, que se ve como una app rota.
 *
 * El muro de pago no depende de esto: `/api/contenido` valida por su cuenta.
 * Este candado es para que nadie llegue a una pantalla que no puede usar.
 *
 * ── POR QUÉ ES UNA RUTA ATRAPATODO Y NO OCHO PÁGINAS ──────────────────────
 *
 * Cada zona tiene su dirección —`/app/temario`, `/app/progreso`—, pero las
 * ocho las sirve este mismo archivo. Ocho páginas de verdad obligarían a
 * repartir entre ellas los quince estados que `aplicacion.tsx` comparte —el
 * tema elegido, el modo, el juego abierto, el cuestionario de arranque, el
 * muro— o a perderlos en cada cambio de zona. Con `[[...zona]]` la dirección
 * es real y enlazable, el candado sigue siendo uno solo, y el estado no se
 * toca.
 *
 * El doble corchete es lo que hace que `/app` a secas también entre aquí, sin
 * necesidad de una redirección.
 */
export const dynamic = "force-dynamic";

export default async function Pagina({
  params,
}: {
  params: { zona?: string[] };
}) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  // A «/entrar» y no a «/»: quien llega aquí sin sesión ya sabe a dónde
  // iba, así que se le da la puerta y no la presentación.
  if (!user) redirect("/entrar");

  // Solo el primer segmento: `/app/temario/loquesea` abre Temario y no un 404.
  return <Aplicacion zonaInicial={zonaDesdeRuta(params.zona?.[0])} />;
}
