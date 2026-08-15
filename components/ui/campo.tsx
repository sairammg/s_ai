"use client";
import * as React from "react";
import { cn } from "@/lib/cn";

export function Campo({
  etiqueta, pista, className, id, ...p
}: React.InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; pista?: string }) {
  const auto = React.useId();
  const iid = id ?? auto;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={iid} className="text-cuerpo-s font-titulo text-tinta">{etiqueta}</label>
      <input
        id={iid}
        className={cn(
          "min-h-tactil appearance-none rounded-campo border border-borde bg-papel px-4",
          "text-cuerpo text-tinta placeholder:text-apagado-claro",
          "transition-colors duration-hover ease-sai hover:border-lavanda-300",
          className
        )}
        {...p}
      />
      {pista && <span className="text-cuerpo-s text-apagado">{pista}</span>}
    </div>
  );
}
