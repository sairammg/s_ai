import { cn } from "@/lib/cn";

/**
 * Menta confirma, terracota pide atención. v3.6 no tiene rojo:
 * terracota señala, nunca alarma.
 */
export function Aviso({
  tono = "atencion", children, className,
}: { tono?: "bien" | "atencion"; children: React.ReactNode; className?: string }) {
  return (
    <p className={cn(
      "rounded-fila border p-4 text-cuerpo-s",
      tono === "bien"
        ? "border-menta-600 bg-menta-50 text-menta-900"
        : "border-terracota-600 bg-terracota-fondo text-terracota-tinta",
      className
    )}>{children}</p>
  );
}
