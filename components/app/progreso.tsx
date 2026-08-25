"use client";

import * as React from "react";
import {
  Badge,
  Banner,
  Button,
  Card,
  DomainMap,
  EmptyState,
  ProgressBar,
  Table,
} from "@/components/sai";
import { calcularDominio, type FilaDominio } from "@/lib/dominio";
import { AVISO_PROGRESO, leerDias, leerProgreso, type Progreso as Registro } from "@/lib/progreso";
import { Calendario } from "@/components/app/calendario";
import type { Actividad } from "@/lib/agenda";
import { Arco } from "@/components/app/arco";
import { TEMARIO } from "@/lib/temario";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * Una cifra con su rótulo, como las tarjetas de dos en dos de la referencia.
 * El rótulo va arriba y chico, la cifra grande, y el pie explica de qué es —
 * un número sin denominador no dice nada.
 */
function Cifra({
  rotulo, valor, pie, alerta,
}: { rotulo: string; valor: string; pie: string; alerta?: boolean }) {
  return (
    <Card level={0} padding={20}>
      <div className="sai-eyebrow">{rotulo}</div>
      <div
        style={{
          marginTop: 8,
          fontSize: "var(--sai-tipo-display-m)",
          fontWeight: "var(--sai-tipo-peso-dato)" as unknown as number,
          letterSpacing: "var(--sai-tipo-interletra-dato)",
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
          color: alerta && valor !== "0" ? "var(--sai-color-terracota-900)" : "var(--sai-color-tinta)",
        }}
      >
        {valor}
      </div>
      <div style={{ marginTop: 8, fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
        {pie}
      </div>
    </Card>
  );
}

/**
 * s-result / s-dash: el diagnóstico, pero con lo que el alumno resolvió de
 * verdad. El original inventaba las respuestas cuando no había sesión
 * (`computeDx` simulaba «un patrón realista»); aquí, sin práctica, la pantalla
 * lo dice y no dibuja nada.
 */

const PALABRA: Record<FilaDominio["estado"], string> = {
  atencion: "foco rojo",
  repasar: "a repasar",
  solido: "sólido",
};

const TONO: Record<FilaDominio["estado"], "revision" | "inferido" | "verificado"> = {
  atencion: "revision",
  repasar: "inferido",
  solido: "verificado",
};

type Mapa = {
  titular: string;
  orden: Array<{
    concepto: string;
    prioridad: string;
    porque_truena: string;
    que_estudiar: string[];
    tiempo_sugerido_min: number;
  }>;
  cierre: string;
};

export function Progreso({ onPracticar }: { onPracticar: () => void }) {
  const [registro, setRegistro] = React.useState<Registro>({});
  const [dias, setDias] = React.useState<Actividad>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [mapa, setMapa] = React.useState<Mapa | null>(null);
  const [fuente, setFuente] = React.useState<"ia" | "fallback" | null>(null);
  const [armando, setArmando] = React.useState(false);
  const [avisoMapa, setAvisoMapa] = React.useState<string | null>(null);

  React.useEffect(() => {
    const refrescar = () => { setRegistro({ ...leerProgreso() }); setDias({ ...leerDias() }); };
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  // Qué temas son asesinos lo dice el servidor, sobre el banco completo. Antes
  // se deducía del contenido recibido, que en plan gratis viene recortado: un
  // asesino sin reactivos en la probadita no se marcaba y su ×1.6 no se
  // aplicaba, así que el dominio subía al pagar sin haber contestado nada.
  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo || !datos) return;
        setAsesinos(new Set<string>(datos.asesinos ?? []));
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  const { general, filas } = React.useMemo(
    () => calcularDominio(registro, asesinos),
    [registro, asesinos]
  );

  /**
   * El mapa se arma con el dominio real, no con conceptos de ejemplo. El
   * servidor responde `fuente: "fallback"` cuando no hay llave de Anthropic o
   * la IA tarda: el alumno siempre recibe un plan.
   */
  async function armarMapa() {
    setArmando(true);
    setAvisoMapa(null);
    try {
      const r = await fetch("/api/mapa-estudio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materia: "teoria",
          dominio: general,
          conceptos: filas.map((f) => ({
            concepto: f.tema,
            pct: f.pct,
            estado: f.estado === "atencion" ? "danger" : f.estado === "repasar" ? "warn" : "ok",
            asesino: f.asesino,
          })),
        }),
      });
      if (r.status === 402) { setAvisoMapa("El mapa con IA es del plan profundo."); return; }
      if (r.status === 401) { setAvisoMapa("Inicia sesión para usar la IA."); return; }
      if (!r.ok) { setAvisoMapa("No se pudo armar el mapa. Intenta de nuevo."); return; }
      const d = await r.json();
      setMapa(d.mapa);
      setFuente(d.fuente ?? null);
    } catch {
      setAvisoMapa("No se pudo conectar. Intenta de nuevo.");
    } finally {
      setArmando(false);
    }
  }

  if (general == null) {
    return (
      <EmptyState
        level={0}
        title="Sin práctica todavía"
        description="Tu dominio se arma con lo que resuelves. Abre un tema y contesta unos reactivos: aquí aparece en cuanto haya con qué medirlo."
        action={<Button variant="secundaria" size="medio" onClick={onPracticar}>Ir al temario</Button>}
      />
    );
  }

  // El mapa tiene seis ejes fijos: los seis temas con más práctica.
  const ejes = filas.slice().sort((a, b) => b.intentos - a.intentos).slice(0, 6);
  const faltan = 6 - ejes.length;

  return (
    <>
      {/* El arco y las cifras, en dos columnas: el medidor manda y las cifras
          lo acompañan. En una sola columna el arco se comería la pantalla antes
          de que se vea un solo tema. */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(232px, 1fr))",
          gap: 20,
          marginBottom: 32,
          alignItems: "start",
        }}
      >
        <Card level={0} padding={20}>
          <div className="sai-eyebrow" style={{ marginBottom: 12 }}>tu dominio</div>
          <div style={{ display: "grid", placeItems: "center" }}>
            <Arco valor={general} etiqueta="de lo que has resuelto" />
          </div>
        </Card>

        <div style={{ display: "grid", gap: 12 }}>
          <Cifra
            rotulo="resueltos"
            valor={String(filas.reduce((a, f) => a + f.intentos, 0))}
            pie={`${filas.reduce((a, f) => a + f.aciertos, 0)} correctos`}
          />
          <Cifra
            rotulo="temas con dato"
            valor={String(filas.length)}
            pie={`de ${TEMARIO.teoria.topicos.length} del temario`}
          />
          <Cifra
            rotulo="foco rojo"
            valor={String(filas.filter((f) => f.estado === "atencion").length)}
            pie="por debajo del 50 %"
            alerta
          />
        </div>
      </div>

      {ejes.length >= 3 && (
        <Card level={0} padding={20} style={{ marginBottom: 20 }}>
          {/* El paquete le pone `minWidth: 470` al svg, y `Card` es
              `overflow: hidden`: a 360 px el hexágono se recortaba por la
              derecha sin scroll ni aviso, y el alumno veía medio diagnóstico.
              El `style` se fusiona después, así que gana. El `viewBox` ya
              escala solo. */}
          <DomainMap
            style={{ minWidth: 0 }}
            axes={[
              ...ejes.map((f) => f.tema),
              ...Array.from({ length: Math.max(0, faltan) }, () => "—"),
            ]}
            values={[
              ...ejes.map((f) => f.pct),
              ...Array.from({ length: Math.max(0, faltan) }, () => 0),
            ]}
            kinds={[
              ...ejes.map(() => "motor" as const),
              ...Array.from({ length: Math.max(0, faltan) }, () => "sinDatos" as const),
            ]}
          />
        </Card>
      )}

      <div style={{ display: "grid", gap: 12, marginBottom: 20 }}>
        {filas.map((f) => (
          <div key={f.tema}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <span style={{ fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-tinta)" }}>{f.tema}</span>
              {f.asesino && (
                <span className="sai-eyebrow">
                  asesino · ×1.6
                </span>
              )}
              <span style={{ marginLeft: "auto" }}>
                <Badge tone={TONO[f.estado]} dot plain>{PALABRA[f.estado]}</Badge>
              </span>
            </div>
            <ProgressBar value={f.pct} valueLabel={`${f.pct} %`} height={6} />
          </div>
        ))}
      </div>

      {/* El mes entero. En la columna se cambió por una tira de siete días —35
          celdas de 26 px en 260 px de ancho son relleno—, pero aquí el alumno
          viene justo a mirar su historia y hay ancho de sobra. */}
      <Card level={0} padding={20} style={{ marginBottom: 20 }}>
        <div className="sai-eyebrow" style={{ marginBottom: 12 }}>tus días</div>
        <Calendario actividad={dias} />
      </Card>

      {/* Mapa de estudio con IA: el plan de ataque sobre el dominio real. */}
      <Card level={0} padding={28} style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
          Mapa de estudio
        </h2>
        <p style={{ margin: "8px 0 20px", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
          Qué atacar primero, con tu dominio de ahora.
        </p>

        {!mapa && (
          <BotonVivo
            tamano="medio"
            tono="tinta"
            onClick={armarMapa}
            cargando={armando}
            texto="Armar mi mapa"
          />
        )}
        {avisoMapa && <Banner tone="aviso" style={{ marginTop: 12 }}>{avisoMapa}</Banner>}

        {mapa && (
          <>
            <p style={{ margin: "0 0 4px", fontSize: "var(--sai-tipo-cuerpo-l)", fontWeight: 500, color: "var(--sai-color-tinta)" }}>
              {mapa.titular}
            </p>
            {fuente === "fallback" && (
              <p style={{ margin: "0 0 12px", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado-claro)" }}>
                Plan determinista: la IA no respondió y este se arma con tus números.
              </p>
            )}
            <div style={{ display: "grid", gap: 12, margin: "12px 0" }}>
              {mapa.orden.map((paso) => (
                <div
                  key={paso.concepto}
                  style={{
                    padding: "12px 20px",
                    borderRadius: "var(--sai-radio-fila)",
                    background: "var(--sai-color-relleno)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                    <span style={{ fontSize: "var(--sai-tipo-cuerpo)", fontWeight: 500, color: "var(--sai-color-tinta)" }}>
                      {paso.concepto}
                    </span>
                    <Badge tone={paso.prioridad === "alta" ? "revision" : "inferido"} dot plain>
                      {paso.prioridad}
                    </Badge>
                    <span style={{ marginLeft: "auto", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
                      {paso.tiempo_sugerido_min} min
                    </span>
                  </div>
                  <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--sai-color-apagado)" }}>
                    {paso.porque_truena}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, color: "var(--sai-color-texto-medio)" }}>
                    {paso.que_estudiar.map((q) => <li key={q}>{q}</li>)}
                  </ul>
                </div>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>{mapa.cierre}</p>
          </>
        )}
      </Card>

      {/* La rejilla de cuatro columnas pide ~390 px y a 360 quedan 312. Sin
          este envoltorio empuja el `body` y saca desplazamiento horizontal en
          TODA la página, no solo en la tabla. Es el mismo remedio que ya usa
          el tablero del farmadle. */}
      <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Table
        dense
        columns={[
          { key: "tema", label: "Tema" },
          { key: "aciertos", label: "Aciertos", align: "right" },
          { key: "intentos", label: "Intentos", align: "right" },
          { key: "dominio", label: "Dominio", align: "right" },
        ]}
        rows={filas.map((f) => ({
          id: f.tema,
          tema: f.tema,
          aciertos: f.aciertos,
          intentos: f.intentos,
          dominio: `${f.pct} %`,
        }))}
      />
      </div>
    </>
  );
}
