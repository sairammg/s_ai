"use client";

import * as React from "react";
import { Card, LevelSymbol, NumericValue, ProgressBar, Button } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import { Calendario } from "@/components/app/calendario";
import { Reloj } from "@/components/app/reloj";
import {
  claveDia,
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

/**
 * Los tres modos que cruzan el temario entero.
 *
 * Viven aquí, a la vista, y no escondidos tras una pestaña: eran lo único de
 * la app que había que saber que existía para encontrarlo. El glifo es una
 * letra y no un icono a propósito — tres iconos abstractos en una columna de
 * 260 px se vuelven tres manchas iguales.
 */
export type IdJuego = "repaso" | "contrarreloj" | "farmadle";

const JUEGOS: { id: IdJuego; nombre: string; que: string; glifo: string }[] = [
  { id: "repaso",       nombre: "Repaso",       que: "20 reactivos de todo el temario", glifo: "R" },
  { id: "contrarreloj", nombre: "Contrarreloj", que: "90 segundos, los que puedas",     glifo: "90" },
  { id: "farmadle",     nombre: "Farmadle",     que: "adivina el fármaco del día",      glifo: "F" },
];

function Modulo({
  titulo,
  children,
  accion,
  destaca,
  primero,
}: {
  titulo: string;
  children: React.ReactNode;
  accion?: React.ReactNode;
  /** El módulo que manda en la columna. Solo uno, o deja de destacar. */
  destaca?: boolean;
  /** El primero no lleva filo arriba: sería un filo contra el borde de la card. */
  primero?: boolean;
}) {
  /**
   * Un tramo de la columna, no una tarjeta.
   *
   * Eran cinco cajas con filo propio apiladas con 12 px entre ellas, y eso se
   * lee como cinco cosas sueltas en vez de un panel. Ahora todas viven dentro
   * de una sola superficie y se separan con un filo: el ojo ve UNA columna con
   * secciones, que es lo que es.
   *
   * El que manda se tiñe en vez de flotar — dentro de una superficie común no
   * hay a dónde elevarse, y teñir es además lo que hace GineSys.
   */
  return (
    <section
      style={{
        padding: 20,
        borderTop: primero ? "none" : "1px solid var(--sai-color-filo-fila)",
        background: destaca ? "var(--sai-color-superficie-alta)" : "transparent",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
        <span className="sai-eyebrow">{titulo}</span>
        {accion && <span style={{ marginLeft: "auto" }}>{accion}</span>}
      </div>
      {children}
    </section>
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
          display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8, marginLeft: 19,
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
  onJuego,
}: {
  materia: Materia;
  onPracticar: (t: Topico) => void;
  onGuia: () => void;
  onJuego?: (j: IdJuego) => void;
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

  const hoy = actividad[claveDia()] ?? { intentos: 0, aciertos: 0 };
  const diasSeguidos = racha(actividad);
  const cumplida = hoy.intentos >= meta;

  return (
    // `padding={0}`: el aire lo pone cada tramo, para que el filo que los
    // separa llegue de borde a borde. Con relleno en la tarjeta, cada filo
    // quedaría flotando con 20 px de nada a los lados.
    <Card level={0} padding={0} style={{ overflow: "hidden", marginBottom: 12 }}>
      <Modulo titulo="parcial" destaca primero>
        <Reloj />
      </Modulo>

      <Modulo titulo="hoy">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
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
            <div style={{ marginTop: 12 }}>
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

      {onJuego && (
        <Modulo titulo="juegos">
          <div style={{ display: "grid", gap: 8 }}>
            {JUEGOS.map((j) => (
              <button
                key={j.id}
                type="button"
                className="sai-juego"
                onClick={() => onJuego(j.id)}
              >
                <span className="sai-juego-glifo" aria-hidden>{j.glifo}</span>
                <span style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: "block",
                      fontSize: "var(--sai-tipo-cuerpo)",
                      color: "var(--sai-color-tinta)",
                    }}
                  >
                    {j.nombre}
                  </span>
                  <span
                    style={{
                      display: "block", marginTop: 2,
                      fontSize: "var(--sai-tipo-cuerpo-s)",
                      lineHeight: 1.4,
                      color: "var(--sai-color-apagado)",
                    }}
                  >
                    {j.que}
                  </span>
                </span>
                <span className="sai-juego-flecha" aria-hidden>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" strokeWidth="2"
                       strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </button>
            ))}
          </div>
        </Modulo>
      )}

      <Modulo titulo="tus días">
        <Calendario actividad={actividad} />
      </Modulo>

      <div style={{ padding: "0 20px 20px" }}>
        <Button variant="texto" size="chico" onClick={onGuia}>
          ¿Cómo funciona s.ai?
        </Button>
      </div>
    </Card>
  );
}
