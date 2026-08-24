"use client";

import * as React from "react";
import { Card, LevelSymbol, NumericValue, ProgressBar, Button } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import { Calendario } from "@/components/app/calendario";
import {
  claveDia,
  diasParaParcial,
  leerMeta,
  racha,
  type Actividad,
} from "@/lib/agenda";
import { calcularDominio } from "@/lib/dominio";
import { AVISO_PROGRESO, leerDias, leerProgreso } from "@/lib/progreso";
import { TEMARIO, type Materia, type Topico } from "@/lib/temario";

/**
 * La columna lateral, que antes eran dos materias y mucho vacío.
 *
 * Cuatro cosas, todas con dato real detrás: cuánto falta para el parcial, la
 * racha de días, la meta de hoy y qué tema conviene abrir ahora. La sugerencia
 * sale del dominio: el tema más flojo que todavía tenga reactivos, o el primero
 * sin practicar si no ha empezado.
 */

/** Cuántos temas se listan. Más que esto deja de ser una decisión y es un índice. */
const VISIBLES = 4;

function Modulo({
  titulo,
  children,
  accion,
  destaca,
}: {
  titulo: string;
  children: React.ReactNode;
  accion?: React.ReactNode;
  /** El módulo que manda en la columna. Solo uno, o deja de destacar. */
  destaca?: boolean;
}) {
  // Sin elevación: en GineSys la tarjeta es filo de 1 px y nada más, y sobre
  // arena una sombra se lee como mancha. El módulo que manda se distingue por
  // su fondo, no por flotar.
  return (
    <Card
      level={0}
      tone={destaca ? "alta" : "papel"}
      padding={18}
      style={{ marginBottom: 12 }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
        <span className="sai-eyebrow">{titulo}</span>
        {accion && <span style={{ marginLeft: "auto" }}>{accion}</span>}
      </div>
      {children}
    </Card>
  );
}

/**
 * Un tema en la lista de prioridad.
 *
 * La barra no es adorno: mide la prioridad de ESE tema contra la del más
 * urgente, así que se ve de un vistazo si el segundo lugar está pegado al
 * primero o si hay uno solo que arde. Un número suelto —«prioridad 2.4»— no
 * dice eso.
 */
function Fila({
  puesto, topico, prioridad, maxima, pct, asesino, intentos, onIr,
}: {
  puesto: number;
  topico: Topico;
  prioridad: number;
  maxima: number;
  pct: number | null;
  asesino: boolean;
  intentos: number;
  onIr: () => void;
}) {
  const ancho = maxima > 0 ? Math.max(4, Math.round((prioridad / maxima) * 100)) : 0;
  return (
    <button
      type="button"
      onClick={onIr}
      className="sai-prioridad-fila"
      style={{
        display: "block", width: "100%", textAlign: "left", cursor: "pointer",
        background: "none", border: "none", padding: "10px 0",
        borderTop: puesto === 1 ? "none" : "1px solid var(--sai-color-filo-fila)",
      }}
    >
      <span style={{ display: "flex", alignItems: "baseline", gap: 7 }}>
        <span
          style={{
            fontSize: 11, fontVariantNumeric: "tabular-nums",
            color: "var(--sai-color-apagado-claro)", minWidth: 12,
          }}
        >
          {puesto}
        </span>
        <span style={{ flex: 1, fontSize: 13.5, lineHeight: 1.35, color: "var(--sai-color-tinta)" }}>
          {topico.titulo}
        </span>
      </span>

      {/* La barra de prioridad, en trazo y no en relleno pleno. */}
      {/* 6 px y no 3: a un hilo no se le ve la proporción, que es lo único
          que la barra tiene que comunicar. GineSys usa 7 sobre una pista
          gris, y por eso su panel se lee de un vistazo. */}
      <span
        aria-hidden
        style={{
          display: "block", height: 6, marginTop: 9, marginLeft: 19,
          borderRadius: 999, overflow: "hidden",
          background: "var(--sai-color-relleno)",
        }}
      >
        <span
          style={{
            display: "block", height: "100%", width: `${ancho}%`, borderRadius: 999,
            background: asesino ? "var(--sai-color-terracota-600)" : "var(--sai-color-azul-600)",
            transition: "width .4s cubic-bezier(.22,1,.36,1)",
          }}
        />
      </span>

      <span
        style={{
          display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6, marginLeft: 19,
          fontSize: 11, color: "var(--sai-color-apagado)",
        }}
      >
        {pct == null
          ? <span>sin practicar</span>
          : <span>dominio {pct}% · {intentos} {intentos === 1 ? "intento" : "intentos"}</span>}
        {asesino && <span style={{ color: "var(--sai-color-terracota-900)" }}>asesino ×1.6</span>}
      </span>
    </button>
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
  // Qué temas son asesinos lo dice el servidor, sobre el banco completo: el
  // navegador solo ve lo que el muro le dejó ver, y contarlos ahí haría que un
  // alumno gratis viera una prioridad distinta a la real.
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [prioridades, setPrioridades] = React.useState<
    { topico: Topico; prioridad: number; pct: number | null; asesino: boolean; intentos: number }[]
  >([]);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivo && d) setAsesinos(new Set<string>(d.asesinos ?? [])); })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  React.useEffect(() => {
    const refrescar = () => {
      setActividad({ ...leerDias() });
      setMeta(leerMeta());
    };
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  /**
   * El orden de ataque, y por qué.
   *
   * `prioridad = (1 − dominio) × (asesino ? 1.6 : 1)`. No es una fórmula nueva:
   * es exactamente la ponderación que el resto de la app ya usa para el
   * dominio, aplicada a decidir qué abrir. Un tema sin practicar cuenta como
   * dominio 0 —máxima necesidad— porque no saber si lo sabes es la misma
   * urgencia que no saberlo, y se marca aparte para no inventarle un
   * porcentaje que nadie midió.
   */
  React.useEffect(() => {
    const progreso = leerProgreso();
    const topicos = TEMARIO[materia].topicos;

    const filas = topicos.map((topico) => {
      let intentos = 0;
      let aciertos = 0;
      let asesino = false;
      for (const t of topico.temas) {
        const d = progreso[t];
        if (d) { intentos += d.intentos; aciertos += d.aciertos; }
        if (asesinos.has(t)) asesino = true;
      }
      const pct = intentos ? Math.round((aciertos / intentos) * 100) : null;
      const dominio = pct == null ? 0 : pct / 100;
      return { topico, prioridad: (1 - dominio) * (asesino ? 1.6 : 1), pct, asesino, intentos };
    });

    filas.sort((a, b) => b.prioridad - a.prioridad);
    setPrioridades(filas);
    setSugerido(filas[0]?.topico ?? null);
  }, [materia, actividad, asesinos]);

  const dias = diasParaParcial();
  const hoy = actividad[claveDia()] ?? { intentos: 0, aciertos: 0 };
  const diasSeguidos = racha(actividad);
  const cumplida = hoy.intentos >= meta;

  return (
    <>
      <Modulo titulo="parcial" destaca>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <NumericValue value={Math.max(0, dias)} unit={dias === 1 ? "día" : "días"} size={34} decimals={0} />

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

      {prioridades.length > 0 && (
        <Modulo titulo="orden de ataque">
          {prioridades.slice(0, VISIBLES).map((f, i) => (
            <Fila
              key={f.topico.titulo}
              puesto={i + 1}
              topico={f.topico}
              prioridad={f.prioridad}
              maxima={prioridades[0].prioridad}
              pct={f.pct}
              asesino={f.asesino}
              intentos={f.intentos}
              onIr={() => onPracticar(f.topico)}
            />
          ))}
          {/* La única acción de la columna, y la que se quiere que toquen. El
              efecto vive aquí y en ningún otro botón: el sistema pide una
              acción principal por pantalla, y si lo llevara cada botón dejaría
              de señalar cuál importa. */}
          {sugerido && (
            <div style={{ marginTop: 14 }}>
              {/* `medio` son 44 px: es la acción principal de la columna y sería
                  incoherente exigirle ese mínimo a las fichas y dejar en 38 el
                  botón que de verdad se quiere que toquen. */}
              <BotonVivo tamano="medio" onClick={() => onPracticar(sugerido)}>
                Practicar el primero
              </BotonVivo>
            </div>
          )}
          <p style={{ margin: "10px 0 0", fontSize: 11, lineHeight: 1.5, color: "var(--sai-color-apagado-claro)" }}>
            Ordenado por lo que te falta, con los temas asesinos pesando ×1.6.
          </p>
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
