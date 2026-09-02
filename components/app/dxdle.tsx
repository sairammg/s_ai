"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { Button, EmptyState, Skeleton } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import { JuegoPistas, coincide, type Resultado } from "@/components/app/juego-pistas";
import { casoDelDia, esTratamiento, type CasoDx } from "@/lib/dxdle";
import { registrarIntento } from "@/lib/progreso";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * CASO DEL DÍA — diagnóstico y después tratamiento
 * ══════════════════════════════════════════════════════════════════════════
 *
 * El cuerpo del juego —pistas que se apilan, fallar abre la siguiente— vive en
 * `juego-pistas.tsx`, compartido con el Farmadle. Aquí solo está lo que este
 * juego tiene y el otro no: la segunda fase.
 *
 * ── Por qué son dos fases ─────────────────────────────────────────────────
 *
 * Reconocer la gota y saber que en la crisis va colchicina y NO alopurinol son
 * dos conocimientos distintos, y fallan por separado. El examen pregunta el
 * segundo.
 *
 * ── Quedarse sin pistas no termina el juego ───────────────────────────────
 *
 * Se revela el diagnóstico y se pasa al tratamiento igual. La mitad de
 * farmacología está en la segunda fase, y cerrarla por no reconocer la
 * enfermedad sería castigar semiología en una app de fármacos.
 *
 * ── Solo el tratamiento cuenta para el dominio ────────────────────────────
 *
 * Reconocer una gota es semiología; el dominio de esta app mide farmacología.
 */

type Fase = "cargando" | "sin-casos" | "jugando" | "fallo";

export function Dxdle({ onSalir }: { onSalir: () => void }) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  /* Qué falló: la sesión o la red. Son dos problemas distintos con dos
     salidas distintas, y ofrecer el botón equivocado cuesta el doble justo
     cuando el alumno ya está molesto. */
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [caso, setCaso] = React.useState<CasoDx | null>(null);
  /** Todas las enfermedades del banco: el desplegable sale de aquí. */
  const [nombres, setNombres] = React.useState<string[]>([]);
  const [dx, setDx] = React.useState<Resultado | null>(null);
  const [logrados, setLogrados] = React.useState<string[]>([]);
  const [valor, setValor] = React.useState("");
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [rendido, setRendido] = React.useState(false);
  const campo = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      /* `comprobarRespuesta` en vez de `r.ok ? r.json() : null`: así un 401
         o un 500 LANZAN, y el `catch` de abajo puede distinguir de qué se trata.
         Devolviendo `null` en silencio, un fallo de red acababa pintando el
         estado de vacío — o sea diciéndole al alumno que no hay contenido. */
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => {
        if (!vivo) return;
        const banco: CasoDx[] = datos?.contenido?.CASOS_DX ?? [];
        setNombres(banco.flatMap((c) => [c.enfermedad, ...(c.alias ?? [])]));
        const hoy = casoDelDia(banco);
        if (!hoy) { setFase("sin-casos"); return; }
        setCaso(hoy);
        setFase("jugando");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, []);

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="el juego" />;

  if (fase === "cargando") {
    return <div style={{ display: "grid", gap: 12 }}><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (fase === "sin-casos" || !caso) {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay casos del día"
        description="El banco de casos se escribe a mano, caso por caso. En cuanto haya, aquí sale uno nuevo cada día."
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver</Button>}
      />
    );
  }

  const completo = logrados.length === caso.tratamiento.length;
  const fin = rendido || completo;

  function comprobarTto() {
    const v = valor.trim();
    if (v.length < 3) { setAviso("Escribe un tratamiento."); return; }
    const acierto = esTratamiento(caso!, v);
    if (!acierto) { setAviso("Ese no es de este caso."); setValor(""); return; }
    if (logrados.includes(acierto)) { setAviso("Ese ya lo dijiste."); setValor(""); return; }
    setLogrados([...logrados, acierto]);
    setValor("");
    setAviso(null);
    registrarIntento(caso!.tema, true);
  }

  return (
    <JuegoPistas
      titulo="caso del día"
      entrada="Se abre una pista, escribes el diagnóstico. Si no atinas, se abre la siguiente."
      rotulo={caso.tema}
      pistas={caso.pistas}
      formas={[caso.enfermedad, ...(caso.alias ?? [])]}
      pregunta="¿Qué tiene?"
      marcador="Escribe el diagnóstico"
      candidatos={nombres}
      resuelto={!!dx}
      onResolver={(r) => { setDx(r); setTimeout(() => campo.current?.focus(), 60); }}
      onSalir={onSalir}
    >

      <p className="sai-dx-veredicto" data-acierto={dx?.acerto ? "si" : undefined}>
        {dx?.acerto ? "Le atinaste: " : "Era: "}
        <b>{caso.enfermedad}</b>
        {dx?.acerto && (
          <span className="sai-dx-conteo">
            {" · "}con {dx.pistasUsadas} {dx.pistasUsadas === 1 ? "pista" : "pistas"}
          </span>
        )}
      </p>

      <p className="sai-dx-pregunta">
        ¿Con qué se trata?
        <span className="sai-dx-conteo">
          {" "}({logrados.length} de {caso.tratamiento.length})
        </span>
      </p>

      <ul className="sai-dx-tto">
        {caso.tratamiento.map((t) => {
          const hecho = logrados.includes(t);
          return (
            <li key={t} className="sai-dx-casilla" data-hecho={hecho ? "si" : undefined}>
              {/* Lo que falta no se enseña: se enseña QUE falta. Una raya dice
                  cuántos quedan sin regalar cuáles, y no insinúa el largo del
                  nombre como harían unos puntos suspensivos. */}
              {hecho || fin ? t : <span className="sai-dx-oculto" aria-label="por decir" />}
            </li>
          );
        })}
      </ul>

      {!fin && (
        <>
          <input
            ref={campo}
            className="sai-campo"
            value={valor}
            placeholder="Escribe un tratamiento"
            autoComplete="off"
            onChange={(e) => { setValor(e.target.value); setAviso(null); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); comprobarTto(); } }}
          />
          <div className="sai-dx-acciones">
            <BotonVivo tono="tinta" onClick={comprobarTto} disabled={valor.trim().length < 3} texto="Comprobar" />
            <Button variant="texto" className="sai-boton-quieto" onClick={() => setRendido(true)}>
              Me rindo
            </Button>
          </div>
          {aviso && <p className="sai-dx-aviso" role="status">{aviso}</p>}
        </>
      )}

      {fin && (
        <>
          {caso.trampa && (
            <p className="sai-dx-trampa"><b>Trampa. </b>{caso.trampa}</p>
          )}
          <div className="sai-dx-acciones">
            <BotonVivo tono="tinta" onClick={onSalir} texto="Terminar" />
          </div>
          <p className="sai-dx-manana">Mañana hay otro caso.</p>
        </>
      )}
    </JuegoPistas>
  );
}

/**
 * Lo que solo tiene este juego. El cuerpo —línea de avance, pistas apiladas,
 * campo y fallos— vive en `juego-pistas.tsx`.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
