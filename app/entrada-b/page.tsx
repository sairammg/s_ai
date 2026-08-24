import Entrada from "@/app/page";

/**
 * La misma pantalla de entrada, con la tipografía geométrica.
 *
 * Existe para decidir una sola cosa: si s.ai lab se queda en Suisse Intl —la
 * que Sairam compró con licencia comercial— o se va a una geométrica como la
 * de la referencia. Es media personalidad del diseño y no se puede juzgar
 * describiéndola: hay que ver el mismo diseño con las dos.
 *
 * Por eso reutiliza el componente en vez de copiarlo: si fueran dos archivos,
 * cualquier ajuste a uno haría que la comparación dejara de comparar lo mismo.
 * Aquí lo ÚNICO que cambia es la familia.
 *
 * Es andamio. Se borra en cuanto haya decisión.
 */
export const dynamic = "force-dynamic";

export default function EntradaGeometrica() {
  return (
    <div className="sai-geom">
      <Entrada />
    </div>
  );
}
