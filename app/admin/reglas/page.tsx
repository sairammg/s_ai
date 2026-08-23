import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { EditorDeReglas } from "@/components/admin/reglas";

/**
 * La memoria de la IA: lo que obedece en TODAS las explicaciones.
 *
 * Vive fuera de `/app` a propósito. Meterla como una zona más obligaría a que
 * cada alumno cargue el editor y a que la navegación tenga una pestaña que
 * casi nadie puede abrir; aquí es una dirección que se sabe o no se sabe.
 *
 * El candado real está en RLS: sin la política de admin, la base rechaza la
 * escritura aunque alguien llegue a esta pantalla. Esto solo evita pintarle un
 * editor a quien no lo puede usar.
 */
export const dynamic = "force-dynamic";

export default async function Pagina() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: esAdmin } = await supabase.rpc("es_admin");
  if (!esAdmin) redirect("/app");

  return <EditorDeReglas />;
}
