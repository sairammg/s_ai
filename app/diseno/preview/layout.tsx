import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";

/**
 * EL KIT SE QUEDA, PERO DETRÁS DEL MISMO CANDADO QUE LA APP.
 *
 * ── POR QUÉ SE CONSERVA ───────────────────────────────────────────────────
 * La ruta nació en la Fase 0 como prototipo para aprobar la dirección visual.
 * Podría borrarse ahora, pero vale más viva: es el único sitio donde se ven
 * TODOS los componentes base juntos, con sus estados, sin tener que llegar a
 * la pantalla que casualmente usa cada uno. Cuando alguien —o una sesión
 * futura— tenga que añadir un componente, aquí ve el vocabulario completo en
 * treinta segundos.
 *
 * ── POR QUÉ NO PUEDE SER PÚBLICA ──────────────────────────────────────────
 * Estaba abierta a cualquiera: `/diseno/preview` no pasaba por ningún candado.
 * No filtra nada del banco —usa datos falsos— pero es una página interna
 * enlazable desde fuera, indexable, y que enseña la pinta de la app a quien no
 * ha pagado. El candado es el mismo de `/app`: si no hay sesión, a la puerta.
 *
 * Va en un `layout` y no dentro de la página para que cubra también cualquier
 * ruta que se cuelgue de aquí más adelante.
 */
export const dynamic = "force-dynamic";

export default async function Candado({ children }: { children: React.ReactNode }) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return <>{children}</>;
}
