"use client";

import * as React from "react";
import { Badge, Button, Card, Chip, EmptyState, Tabs } from "@/components/sai";
import {
  ATRIBUTOS,
  INTENTOS_MAXIMOS,
  buscarFarmaco,
  compararCelda,
  construirPozo,
  elegirObjetivo,
  type Celda,
} from "@/lib/farmadle";
import type { Farmaco } from "@/lib/farmacos";
import { registrarIntento } from "@/lib/progreso";

/**
 * s-farmadle. Seis intentos para adivinar el fármaco; cada intento devuelve una
 * fila de atributos comparados. Verde es igual, amarillo es de la misma familia
 * o de un sistema emparentado, gris no comparte nada.
 *
 * En v3.6 el color no puede cargar el sentido solo, así que cada celda lleva
 * además su marca: ● igual · ◐ cerca · ○ lejos.
 */

const MARCA: Record<Celda["estado"], string> = { verde: "●", amarillo: "◐", gris: "○" };
/** El color nunca va solo: cada estado lleva su glifo y su palabra (§3 del sistema). */
const PALABRA: Record<Celda["estado"], string> = {
  verde: "igual",
  amarillo: "cerca",
  gris: "distinto",
};
const BORDE: Record<Celda["estado"], string> = {
  verde: "var(--sai-color-menta-600)",
  amarillo: "var(--sai-color-lavanda-600)",
  gris: "transparent",
};
const COLOR: Record<Celda["estado"], string> = {
  verde: "var(--sai-color-menta-600)",
  amarillo: "var(--sai-color-lavanda-600)",
  gris: "var(--sai-color-apagado-claro)",
};
const FONDO: Record<Celda["estado"], string> = {
  verde: "var(--sai-color-menta-050)",
  amarillo: "var(--sai-color-lavanda-050)",
  gris: "var(--sai-color-relleno)",
};

const MODOS = ["Del día", "Libre"] as const;

/**
 * De qué tema del temario cuenta cada sistema del juego.
 *
 * El banco del farmadle tiene su propio vocabulario («Autónomo», «SNC») y el
 * temario el suyo («Sistema autónomo», «Sistema nervioso central»). Sin esta
 * tabla, una partida no le sumaba a nada: ni a la meta del día, ni a la racha,
 * ni al dominio del tema, aunque es una de las tres formas de practicar.
 *
 * La equivalencia es explícita a propósito. Adivinarla por parecido metería
 * intentos en temas que no existen y ensuciaría el dominio, que es el número
 * que el alumno usa para decidir qué estudiar.
 */
const TEMA_DE_SISTEMA: Record<string, string> = {
  "Autónomo": "Sistema autónomo",
  "SNC": "Sistema nervioso central",
  "Dolor/Inflamación": "Dolor e inflamación",
  "Cardiovascular": "Cardiovascular",
  "Sangre": "Sangre y hemostasia",
  "Endocrino": "Endocrino y metabolismo",
  "Respiratorio": "Respiratorio y digestivo",
  "Antimicrobiano": "Antibióticos",
  "Toxicología": "Toxicología general",
};

export function Farmadle() {
  const [modo, setModo] = React.useState<(typeof MODOS)[number]>("Del día");
  const [parcial, setParcial] = React.useState(0);
  const [soloAsesinos, setSoloAsesinos] = React.useState(false);
  const [intentos, setIntentos] = React.useState<Farmaco[]>([]);
  const [valor, setValor] = React.useState("");
  const [objetivo, setObjetivo] = React.useState<Farmaco | null>(null);

  const nuevaPartida = React.useCallback(() => {
    let pozo = construirPozo(parcial, soloAsesinos);
    // Si los filtros dejan el pozo vacío, se sueltan — igual que en producción.
    if (!pozo.length) { setParcial(0); setSoloAsesinos(false); pozo = construirPozo(0, false); }
    setObjetivo(elegirObjetivo(pozo, modo === "Del día" ? "diario" : "libre"));
    setIntentos([]);
    setValor("");
    registrada.current = null;
  }, [modo, parcial, soloAsesinos]);

  React.useEffect(() => { nuevaPartida(); }, [nuevaPartida]);

  const sugerencias = React.useMemo(() => buscarFarmaco(valor, intentos), [valor, intentos]);
  /** Cuántos fármacos caben en los filtros de ahora: el alumno no puede
   *  adivinar si no sabe si el universo son 9 o 27. */
  const pozo = React.useMemo(
    () => construirPozo(parcial, soloAsesinos),
    [parcial, soloAsesinos]
  );
  const gano = !!objetivo && intentos.some((f) => f.nombre === objetivo.nombre);
  const acabado = gano || intentos.length >= INTENTOS_MAXIMOS;

  /**
   * Una partida cuenta como un reactivo del tema del fármaco: acierto si lo
   * sacó, fallo si se le acabaron los seis intentos. Se registra una sola vez,
   * al cerrar la partida, no en cada intento — seis tiros a la misma respuesta
   * no son seis reactivos.
   */
  const registrada = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!acabado || !objetivo) return;
    const firma = `${objetivo.nombre}·${intentos.length}`;
    if (registrada.current === firma) return;
    registrada.current = firma;
    const tema = TEMA_DE_SISTEMA[objetivo.sistema];
    if (tema) registrarIntento(tema, gano);
  }, [acabado, objetivo, gano, intentos.length]);

  function intentar(f: Farmaco) {
    if (acabado) return;
    setIntentos([...intentos, f]);
    setValor("");
  }

  if (!objetivo) return <EmptyState level={0} title="Preparando la partida" />;

  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div className="sai-eyebrow">farmadle</div>
        <h1
          style={{
            margin: "8px 0 0",
            fontFamily: "var(--sai-tipo-familia)",
            fontSize: "var(--sai-tipo-display-m)",
            fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
            letterSpacing: "var(--sai-tipo-interletra-display-m)",
            color: "var(--sai-color-tinta)",
          }}
        >
          Adivina el fármaco
        </h1>
        <p className="sai-medida" style={{ margin: "10px 0 0", fontSize: 14.5, color: "var(--sai-color-apagado)" }}>
          Hay un fármaco secreto. Tira con el que quieras y te digo, atributo por
          atributo, qué tiene en común con él. Con esas pistas vas cerrando el
          cerco: tienes seis tiros.
        </p>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 18 }}>
        <Tabs
          items={MODOS as unknown as string[]}
          value={modo}
          onChange={(m: string) => setModo(m as (typeof MODOS)[number])}
          variant="pildora"
        />
        {/* El contrato de Chip no declara onClick (aunque el .jsx lo propague),
            así que el clic va en la envoltura y el sistema queda sin tocar. */}
        <span style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
          {[0, 1, 2, 3].map((p) => (
            <span key={p} onClick={() => setParcial(p)} style={{ display: "inline-flex" }}>
              <Chip active={parcial === p}>{p === 0 ? "Todos" : `${p}P`}</Chip>
            </span>
          ))}
          <span onClick={() => setSoloAsesinos(!soloAsesinos)} style={{ display: "inline-flex" }}>
            <Chip active={soloAsesinos}>Asesinos</Chip>
          </span>
        </span>
        <span style={{ width: "100%", fontSize: 12.5, color: "var(--sai-color-apagado)" }}>
          {pozo.length} {pozo.length === 1 ? "fármaco posible" : "fármacos posibles"} con
          estos filtros. Puedes tirar con cualquier otro para descartar.
        </span>
      </div>

      {!acabado && (
        <div className="sai-eyebrow" style={{ marginBottom: 8 }}>
          intento {intentos.length + 1} de {INTENTOS_MAXIMOS}
        </div>
      )}

      {!acabado && (
        <div style={{ position: "relative", marginBottom: 18 }}>
          <input
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && sugerencias[0]) { e.preventDefault(); intentar(sugerencias[0]); }
            }}
            placeholder="Escribe un fármaco y elige de la lista"
            autoComplete="off"
            className="sai-campo"
          />
          {sugerencias.length > 0 && (
            <div
              style={{
                position: "absolute",
                top: 56,
                left: 0,
                right: 0,
                zIndex: 10,
                background: "var(--sai-color-papel)",
                borderRadius: "var(--sai-radio-campo)",
                boxShadow: "var(--sai-sombra-3)",
                padding: 6,
                display: "grid",
                gap: 2,
              }}
            >
              {sugerencias.map((f) => (
                <button
                  key={f.nombre}
                  onMouseDown={(e) => { e.preventDefault(); intentar(f); }}
                  style={{
                    border: 0,
                    background: "transparent",
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: "var(--sai-radio-xs)",
                    fontFamily: "var(--sai-tipo-familia)",
                    fontSize: 14,
                    color: "var(--sai-color-tinta)",
                    cursor: "pointer",
                  }}
                >
                  {f.nombre}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* La leyenda vive junto al tablero y no en el encabezado: es donde se
          necesita, mientras se lee una fila. */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 14,
          marginBottom: 10,
          fontSize: 12.5,
          color: "var(--sai-color-apagado)",
        }}
      >
        {(["verde", "amarillo", "gris"] as const).map((e) => (
          <span key={e} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                display: "inline-block",
                width: 22,
                height: 14,
                borderRadius: 4,
                background: FONDO[e],
                border: `1px solid ${
                  BORDE[e] === "transparent" ? "var(--sai-color-filo)" : BORDE[e]
                }`,
              }}
            />
            <span style={{ color: COLOR[e] }}>{MARCA[e]}</span>
            {PALABRA[e]}
            {e === "amarillo" && " (misma familia o sistema vecino)"}
          </span>
        ))}
        <span>↑↓ el secreto es de un parcial posterior o anterior</span>
      </div>

      {/* El tablero se pinta desde el primer render, con los intentos que faltan
          en blanco. Antes solo aparecía después de tirar, así que quien abría
          Farmadle veía una página vacía y no sabía qué se esperaba de él. */}
      <div style={{ overflowX: "auto", marginBottom: 18 }}>
        <div style={{ minWidth: 720, display: "grid", gap: 6 }}>
            <div style={{ display: "grid", gridTemplateColumns: `150px repeat(${ATRIBUTOS.length}, 1fr)`, gap: 6 }}>
              <span className="sai-eyebrow">Fármaco</span>
              {ATRIBUTOS.map(([, etiqueta]) => (
                <span key={etiqueta} className="sai-eyebrow">{etiqueta}</span>
              ))}
            </div>

            {intentos.map((f) => (
              <div
                key={f.nombre}
                style={{ display: "grid", gridTemplateColumns: `150px repeat(${ATRIBUTOS.length}, 1fr)`, gap: 6 }}
              >
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: "var(--sai-radio-fila)",
                    background: "var(--sai-color-relleno)",
                    fontSize: 13.5,
                    fontWeight: 500,
                    color: "var(--sai-color-tinta)",
                  }}
                >
                  {f.nombre}
                </span>
                {ATRIBUTOS.map(([clave]) => {
                  const c = compararCelda(clave, f, objetivo);
                  return (
                    <span
                      key={clave}
                      title={`${PALABRA[c.estado]}: ${c.texto}`}
                      style={{
                        padding: "9px 11px",
                        borderRadius: "var(--sai-radio-fila)",
                        background: FONDO[c.estado],
                        border: `1px solid ${BORDE[c.estado]}`,
                        fontSize: 12,
                        lineHeight: 1.4,
                        color:
                          c.estado === "gris"
                            ? "var(--sai-color-apagado)"
                            : "var(--sai-color-tinta)",
                      }}
                    >
                      <span style={{ color: COLOR[c.estado], marginRight: 6 }}>{MARCA[c.estado]}</span>
                      {c.texto}
                      {c.flecha && <span style={{ marginLeft: 4 }}>{c.flecha}</span>}
                    </span>
                  );
                })}
              </div>
            ))}

            {!acabado && Array.from(
              { length: INTENTOS_MAXIMOS - intentos.length },
              (_, i) => (
                <div
                  key={`vacio-${i}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: `150px repeat(${ATRIBUTOS.length}, 1fr)`,
                    gap: 6,
                  }}
                >
                  {Array.from({ length: ATRIBUTOS.length + 1 }, (_, j) => (
                    <span
                      key={j}
                      style={{
                        height: 38,
                        borderRadius: "var(--sai-radio-fila)",
                        border: "1px dashed var(--sai-color-filo)",
                      }}
                    />
                  ))}
                </div>
              )
            )}
        </div>
      </div>

      {acabado && (
        <Card level={0} padding={24}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <Badge tone={gano ? "verificado" : "revision"} dot>
              {gano ? `Le atinaste en ${intentos.length}` : "Se acabaron los intentos"}
            </Badge>
          </div>
          <p style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
            {objetivo.nombre}
          </p>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--sai-color-apagado)" }}>
            {objetivo.clase} · {objetivo.mecanismo}. {objetivo.indicacion}. Vía {objetivo.via}.
            Reacción adversa: {objetivo.efectoAdverso.toLowerCase()}.
          </p>
          <div style={{ marginTop: 18 }}>
            {/* El del día es uno por día: la única partida nueva es la libre. */}
            <Button
              size="medio"
              onClick={() => (modo === "Del día" ? setModo("Libre") : nuevaPartida())}
            >
              {modo === "Del día" ? "Jugar en modo libre" : "Otra partida"}
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}
