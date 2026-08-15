"use client";

import { Menisco, nivelDesde } from "@/components/ui/menisco";
import { cn } from "@/lib/cn";
import { ArrowRight } from "lucide-react";

export type Tema = {
  nombre: string;
  sub: string;
  pct: number | null;
  icono?: React.ReactNode;
};

/**
 * El color de la familia marca el grado de dominio con el mismo significado
 * que en los tokens: menta = verificado y en rango, lavanda = intermedio,
 * terracota = atención. Sin datos, todo queda en neutro.
 */
function tono(pct: number | null) {
  if (pct == null) return "text-apagado-claro";
  if (pct >= 70) return "text-menta-600";
  if (pct >= 45) return "text-lavanda-600";
  return "text-terracota-600";
}

export function TarjetaTema({ tema, onClick }: { tema: Tema; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex w-full flex-col items-start gap-3 text-left",
        "rounded-card border border-filo bg-superficie-alta p-5 shadow-1",
        "transition-colors duration-hover ease-sai hover:border-lavanda-300"
      )}
    >
      <span className={cn("h-6 w-6", tono(tema.pct))}>
        <Menisco nivel={nivelDesde(tema.pct)} className="h-full w-full" />
      </span>

      <span className="text-titulo font-titulo text-tinta">{tema.nombre}</span>
      <span className="text-cuerpo-s text-apagado">{tema.sub}</span>

      <span className="mt-2 flex w-full items-center gap-3">
        <span className="h-[2px] flex-1 rounded-pildora bg-filo-fila">
          <span
            className={cn("block h-full rounded-pildora bg-current transition-[width] duration-entrada ease-sai", tono(tema.pct))}
            style={{ width: `${tema.pct ?? 0}%` }}
          />
        </span>
        <span className="sai-num text-cuerpo-s font-dato text-apagado-claro">
          {tema.pct == null ? "sin practicar" : `${tema.pct}%`}
        </span>
      </span>

      <span className="mt-1 inline-flex items-center gap-2 text-cuerpo-s text-apagado transition-colors duration-hover ease-sai group-hover:text-tinta">
        Practicar <ArrowRight className="h-4 w-4" />
      </span>
    </button>
  );
}
