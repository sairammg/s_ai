import { cn } from "@/lib/cn";

export function Distintivo({
  children, tono = "neutro", className,
}: { children: React.ReactNode; tono?: "neutro" | "bien" | "info" | "atencion"; className?: string }) {
  const borde = {
    neutro: "border-borde text-apagado",
    bien: "border-menta-300 text-menta-900",
    info: "border-lavanda-300 text-lavanda-900",
    atencion: "border-terracota-300 text-terracota-900",
  }[tono];
  return (
    <span className={cn(
      "inline-flex items-center gap-2 rounded-pildora border px-3 py-1",
      "text-cuerpo-s font-dato lowercase", borde, className
    )}>{children}</span>
  );
}
