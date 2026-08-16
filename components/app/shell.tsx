"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { Menisco } from "@/components/ui/menisco";
import { Home, GraduationCap, Layers, Palette, FlaskConical } from "lucide-react";

const NAV = [
  { id: "inicio", nombre: "Inicio", icono: Home },
  { id: "practicar", nombre: "Practicar", icono: GraduationCap },
  { id: "flashcards", nombre: "Flashcards", icono: Layers },
  { id: "lab", nombre: "Lab", icono: FlaskConical },
  { id: "apariencia", nombre: "Apariencia", icono: Palette },
];

export function useModo() {
  const [modo, setModo] = React.useState<"claro" | "nocturno">("claro");
  // Sin esta bandera, el efecto que guarda corría en el primer render con el
  // valor por defecto y pisaba la preferencia guardada: el nocturno no
  // sobrevivía a una recarga.
  const [leido, setLeido] = React.useState(false);

  React.useEffect(() => {
    let g: string | null = null;
    try { g = localStorage.getItem("sai-modo"); } catch {}
    setModo(
      g === "nocturno" || g === "claro"
        ? g
        : matchMedia("(prefers-color-scheme: dark)").matches
          ? "nocturno"
          : "claro"
    );
    setLeido(true);
  }, []);

  React.useEffect(() => {
    if (!leido) return;
    if (modo === "nocturno") document.documentElement.setAttribute("data-modo", "nocturno");
    else document.documentElement.removeAttribute("data-modo");
    try { localStorage.setItem("sai-modo", modo); } catch {}
  }, [modo, leido]);

  return { modo, setModo };
}

export function Shell({
  vista, onVista, children,
}: { vista: string; onVista: (v: string) => void; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-superficie">
      {/* Riel lateral en escritorio */}
      <aside className="fixed left-0 top-0 hidden h-screen w-[260px] flex-col border-r border-filo bg-papel p-5 lg:flex">
        <span className="mb-8 flex items-center gap-3">
          <Menisco nivel={65} className="h-6 w-6 text-lavanda-600" />
          <span className="text-titulo font-titulo text-tinta">s.ai lab</span>
        </span>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ id, nombre, icono: I }) => (
            <button
              key={id}
              onClick={() => onVista(id)}
              className={cn(
                "flex min-h-tactil items-center gap-3 rounded-lista px-4 text-cuerpo",
                "transition-colors duration-hover ease-sai",
                vista === id
                  ? "bg-relleno font-titulo text-tinta"
                  : "text-apagado hover:text-tinta"
              )}
            >
              <I className="h-[18px] w-[18px]" />
              {nombre}
            </button>
          ))}
        </nav>
      </aside>

      <main className="lg:pl-[260px]">
        <div className="mx-auto max-w-columna px-5 py-8 pb-[calc(var(--sai-espacio-tactil)+var(--sai-espacio-6))] lg:pb-8">
          {children}
        </div>
      </main>

      {/* Barra inferior en móvil */}
      <nav className="fixed bottom-0 left-0 right-0 flex border-t border-filo bg-papel lg:hidden">
        {NAV.slice(0, 4).map(({ id, nombre, icono: I }) => (
          <button
            key={id}
            onClick={() => onVista(id)}
            className={cn(
              "flex flex-1 flex-col items-center gap-1 py-3 text-cuerpo-s",
              "transition-colors duration-hover ease-sai",
              vista === id ? "text-tinta" : "text-apagado"
            )}
          >
            <I className="h-5 w-5" />
            {nombre}
          </button>
        ))}
      </nav>
    </div>
  );
}
