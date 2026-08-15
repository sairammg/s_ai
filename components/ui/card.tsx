import { cn } from "@/lib/cn";

/** Superficie base. El filo separa, no la elevación. */
export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card border border-filo bg-superficie-alta p-5 shadow-1", className)} {...p} />;
}
export function CardTitulo({ className, ...p }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-titulo font-titulo text-tinta", className)} {...p} />;
}
export function CardTexto({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-cuerpo-s text-apagado", className)} {...p} />;
}
