"use client";

import * as React from "react";
import { Wordmark, Sidebar, BottomNav, Icon } from "@/components/sai";
import { GlifoCuenta, GlifoFlashcards, GlifoTutor, GlifoTemario } from "@/components/app/glifos";
import { TEMARIO, type Materia } from "@/lib/temario";

/**
 * El marco del producto, siguiendo `ui_kits/producto/AppShell.jsx`: papel plano,
 * sin atmósfera — la luz vive en campaña, no en la pantalla de trabajo.
 *
 * Cambia respecto al kit: las zonas y la columna lateral son las de esta app
 * (dos materias con su temario), no las del prototipo.
 */

/**
 * Cuatro destinos, ni tres ni cinco: es la regla de la barra inferior del
 * sistema. Cuenta va aparte, con su nombre visible en el encabezado — antes era
 * un icono sin etiqueta y no se entendía que ahí se cerraba la sesión.
 */
export const ZONAS = ["Temario", "Práctica", "Tutor", "Flashcards", "Progreso"] as const;
export type Zona = (typeof ZONAS)[number] | "Cuenta";

/** Cada zona con su glifo: los del paquete donde existen, los propios donde no. */
function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  if (zona === "Temario") return <GlifoTemario size={size} />;
  if (zona === "Práctica") return <Icon name="diagnostico" size={size} />;
  if (zona === "Tutor") return <GlifoTutor size={size} />;
  if (zona === "Flashcards") return <GlifoFlashcards size={size} />;
  if (zona === "Progreso") return <Icon name="progreso" size={size} />;
  return <GlifoCuenta size={size} />;
}

export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  banner,
  panel,
  children,
}: {
  zona: Zona;
  onZona: (z: Zona) => void;
  materia: Materia;
  onMateria: (m: Materia) => void;
  banner?: React.ReactNode;
  /** Módulos de la columna lateral: parcial, meta, qué sigue, calendario. */
  panel?: React.ReactNode;
  children: React.ReactNode;
}) {
  const materias = (Object.keys(TEMARIO) as Materia[]).map((id) => ({
    id,
    label: TEMARIO[id].nombre,
    meta: `${TEMARIO[id].topicos.length} temas`,
  }));

  const enlace = (z: Zona, compacto = false): React.CSSProperties => ({
    border: 0,
    display: "flex",
    alignItems: "center",
    gap: 8,
    height: 34,
    padding: compacto ? "0 12px" : "0 14px",
    borderRadius: "var(--sai-radio-xs)",
    fontFamily: "var(--sai-tipo-familia)",
    fontSize: 14,
    letterSpacing: "-.014em",
    cursor: "pointer",
    // Relleno del sistema, no un azul escrito a mano: en nocturno se invierte solo.
    background: zona === z ? "var(--sai-color-relleno)" : "transparent",
    color: zona === z ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
    transition: "background var(--sai-tiempo-hover) var(--sai-curva)",
  });

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="sai-encabezado" style={{ position: "sticky", top: 0, zIndex: 20 }}>
        <div
          style={{
            maxWidth: "var(--sai-espacio-columna)",
            margin: "0 auto",
            padding: "0 24px",
            height: 56,
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <Wordmark size={16} />

          {/* En móvil las zonas viven abajo, en la BottomNav. */}
          <nav className="sai-zonas" style={{ gap: 4, marginLeft: 8 }}>
            {ZONAS.map((z) => (
              <button key={z} onClick={() => onZona(z)} style={enlace(z)}>
                <GlifoZona zona={z} />
                {z}
              </button>
            ))}
          </nav>

          {/* Cuenta se lee siempre, en escritorio y en móvil: es donde se sale. */}
          <button
            onClick={() => onZona("Cuenta")}
            aria-label="Cuenta y ajustes"
            style={{ ...enlace("Cuenta", true), marginLeft: "auto" }}
          >
            <GlifoCuenta size={18} />
            Cuenta
          </button>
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
        <div className="sai-columnas" data-zona={zona}>
          <div className="sai-lateral">
            <Sidebar
              label="Materias"
              value={materia}
              onChange={(id: string) => onMateria(id as Materia)}
              items={materias}
            />
            {panel}
          </div>
          <div className="sai-contenido" style={{ minWidth: 0 }}>{children}</div>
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
