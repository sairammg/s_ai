"use client";

import * as React from "react";
import { Card, LevelSymbol, NumericValue, ProgressBar, Button } from "@/components/sai";
import { Calendario } from "@/components/app/calendario";
import {
  claveDia,
  diasParaParcial,
  leerActividad,
  leerMeta,
  racha,
  type Actividad,
} from "@/lib/agenda";
import { calcularDominio } from "@/lib/dominio";
import { AVISO_PROGRESO, leerProgreso } from "@/lib/progreso";
import { TEMARIO, type Materia, type Topico } from "@/lib/temario";

/**
 * La columna lateral, que antes eran dos materias y mucho vacío.
 *
 * Cuatro cosas, todas con dato real detrás: cuánto falta para el parcial, la
 * racha de días, la meta de hoy y qué tema conviene abrir ahora. La sugerencia
 * sale del dominio: el tema más flojo que todavía tenga reactivos, o el primero
 * sin practicar si no ha empezado.
 */

function Modulo({
  titulo,
  children,
  accion,
}: {
  titulo: string;
  children: React.ReactNode;
  accion?: React.ReactNode;
}) {
  return (
    <Card level={0} padding={18} style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
        <span className="sai-eyebrow">{titulo}</span>
        {accion && <span style={{ marginLeft: "auto" }}>{accion}</span>}
      </div>
      {children}
    </Card>
  );
}

export function Panel({
  materia,
  onPracticar,
  onGuia,
}: {
  materia: Materia;
  onPracticar: (t: Topico) => void;
  onGuia: () => void;
}) {
  const [actividad, setActividad] = React.useState<Actividad>({});
  const [meta, setMeta] = React.useState(10);
  const [sugerido, setSugerido] = React.useState<Topico | null>(null);

  React.useEffect(() => {
    const refrescar = () => {
      setActividad(leerActividad());
      setMeta(leerMeta());
    };
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  // Qué toca ahora: lo más flojo primero; si no ha practicado, el primer tema.
  React.useEffect(() => {
    const progreso = leerProgreso();
    const { filas } = calcularDominio(progreso, new Set<string>());
    const topicos = TEMARIO[materia].topicos;
    const flojo = filas
      .map((f) => topicos.find((t) => t.temas.includes(f.tema)))
      .find(Boolean);
    const sinPracticar = topicos.find((t) => t.temas.every((x) => !progreso[x]));
    setSugerido(flojo ?? sinPracticar ?? topicos[0] ?? null);
  }, [materia, actividad]);

  const dias = diasParaParcial();
  const hoy = actividad[claveDia()] ?? { intentos: 0, aciertos: 0 };
  const diasSeguidos = racha(actividad);
  const cumplida = hoy.intentos >= meta;

  return (
    <>
      <Modulo titulo="parcial">
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <NumericValue value={Math.max(0, dias)} size={30} decimals={0} />
          <span style={{ fontSize: 13, color: "var(--sai-color-apagado)" }}>
            {dias === 1 ? "día" : "días"}
          </span>
        </div>
        <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--sai-color-apagado-claro)" }}>
          {dias > 0 ? "11 de septiembre" : "El parcial ya pasó"}
        </p>
      </Modulo>

      <Modulo titulo="hoy">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
          <LevelSymbol
            level={cumplida ? 100 : hoy.intentos === 0 ? 0 : 50}
            size={26}
            title={`${hoy.intentos} de ${meta} reactivos`}
          />
          <span style={{ fontSize: 13.5, color: "var(--sai-color-tinta)" }}>
            {hoy.intentos} de {meta} reactivos
          </span>
        </div>
        <ProgressBar value={Math.min(100, (hoy.intentos / meta) * 100)} height={3} />
        <p style={{ margin: "10px 0 0", fontSize: 12, color: "var(--sai-color-apagado)" }}>
          {cumplida
            ? "Meta cumplida. Lo demás es ganancia."
            : diasSeguidos > 0
              ? `${diasSeguidos} ${diasSeguidos === 1 ? "día seguido" : "días seguidos"} practicando.`
              : "Empieza hoy y arranca tu racha."}
        </p>
      </Modulo>

      {sugerido && (
        <Modulo titulo="qué sigue">
          <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
            {sugerido.titulo}
          </p>
          <p style={{ margin: "0 0 12px", fontSize: 12, color: "var(--sai-color-apagado)" }}>
            {sugerido.sub}
          </p>
          <Button size="chico" onClick={() => onPracticar(sugerido)}>
            Practicar este
          </Button>
        </Modulo>
      )}

      <Modulo titulo="tus días">
        <Calendario actividad={actividad} />
      </Modulo>

      <Button variant="texto" size="chico" onClick={onGuia}>
        ¿Cómo funciona s.ai?
      </Button>
    </>
  );
}
