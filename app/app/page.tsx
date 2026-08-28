import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { Aplicacion } from "@/components/app/aplicacion";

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
 */
export const dynamic = "force-dynamic";

export default async function Pagina() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  // A «/entrar» y no a «/»: quien llega aquí sin sesión ya sabe a dónde
  // iba, así que se le da la puerta y no la presentación.
  if (!user) redirect("/entrar");
  return <Aplicacion />;
}
