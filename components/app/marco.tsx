"use client";

import * as React from "react";
import { Wordmark, Sidebar, IconButton, BottomNav } from "@/components/sai";
import { TEMARIO, type Materia } from "@/lib/temario";

/**
 * El marco del producto, siguiendo `ui_kits/producto/AppShell.jsx`: papel plano,
 * sin atmósfera — la luz vive en campaña, no en la pantalla de trabajo.
 *
 * Cambia respecto al kit: las zonas y la columna lateral son las de esta app
 * (dos materias con su temario), no las del prototipo. La estructura, el
 * encabezado de vidrio y el pie de credibilidad se copian tal cual.
 */

/**
 * Cuatro destinos, ni tres ni cinco: es la regla de la barra inferior del
 * sistema. Cuenta no es un destino de la barra — se llega por el botón de
 * icono del encabezado, que existe en los dos tamaños.
 */
export const ZONAS = ["Temario", "Práctica", "Flashcards", "Progreso"] as const;
export type Zona = (typeof ZONAS)[number] | "Cuenta";

export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  banner,
  children,
}: {
  zona: Zona;
  onZona: (z: Zona) => void;
  materia: Materia;
  onMateria: (m: Materia) => void;
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  const materias = (Object.keys(TEMARIO) as Materia[]).map((id) => ({
    id,
    label: TEMARIO[id].nombre,
    meta: `${TEMARIO[id].topicos.length} temas`,
  }));

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          background: "rgba(246,247,248,.86)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid var(--sai-color-borde)",
        }}
      >
        <div
          style={{
            maxWidth: "var(--sai-espacio-columna)",
            margin: "0 auto",
            padding: "0 24px",
            height: 56,
            display: "flex",
            alignItems: "center",
            gap: 20,
          }}
        >
          <Wordmark size={16} />
          {/* En móvil las zonas viven abajo, en la BottomNav. */}
          <nav className="sai-zonas" style={{ gap: 4, marginLeft: 12 }}>
            {ZONAS.map((z) => (
              <button
                key={z}
                onClick={() => onZona(z)}
                style={{
                  border: 0,
                  padding: "0 14px",
                  height: 34,
                  display: "flex",
                  alignItems: "center",
                  borderRadius: "var(--sai-radio-xs)",
                  fontFamily: "var(--sai-tipo-familia)",
                  fontSize: 14,
                  letterSpacing: "-.014em",
                  cursor: "pointer",
                  background: zona === z ? "#F2F5FB" : "transparent",
                  color: zona === z ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
                }}
              >
                {z}
              </button>
            ))}
          </nav>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 14 }}>
            <IconButton
              name="reporte"
              size={34}
              variant={zona === "Cuenta" ? "primaria" : "relleno"}
              label="Cuenta"
              onClick={() => onZona("Cuenta")}
            />
          </div>
        </div>
        {banner}
      </header>

      <main
        style={{
          flex: 1,
          maxWidth: "var(--sai-espacio-columna)",
          width: "100%",
          margin: "0 auto",
          padding: "36px 24px 96px",
          boxSizing: "border-box",
        }}
      >
        <div className="sai-columnas">
          <div className="sai-lateral">
            <Sidebar
              label="Materias"
              value={materia}
              onChange={(id: string) => onMateria(id as Materia)}
              items={materias}
              footer="Parcial: 11 de septiembre"
            />
          </div>
          <div style={{ minWidth: 0 }}>{children}</div>
        </div>
      </main>

      <footer
        style={{
          borderTop: "1px solid var(--sai-color-borde)",
          padding: "22px 24px 88px",
          textAlign: "center",
          fontSize: 11.5,
          color: "var(--sai-color-apagado-claro)",
        }}
      >
        Tu nivel sale de lo que resuelves, no de un porcentaje inventado.
      </footer>

      <div className="sai-movil">
        <BottomNav
          items={ZONAS as unknown as string[]}
          value={zona === "Cuenta" ? "" : zona}
          onChange={(z: string) => onZona(z as Zona)}
        />
      </div>
    </div>
  );
}
