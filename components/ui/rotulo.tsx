import { cn } from "@/lib/cn";

/**
 * Marcador de sección. Suisse Intl Light en minúscula, sin versalita ni
 * tracking abierto: la jerarquía la dan el peso y el aire, no el adorno.
 */
export function Rotulo({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("block text-cuerpo font-dato lowercase text-apagado", className)}>
      {children}
    </span>
  );
}
