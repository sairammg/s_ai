"use client";

import * as React from "react";
import { Button, EmptyState, Skeleton } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import {
  casoDelDia,
  esDiagnostico,
  esTratamiento,
  type CasoDx,
} from "@/lib/dxdle";
import { registrarIntento } from "@/lib/progreso";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * DXDLE — el caso del día
 * ══════════════════════════════════════════════════════════════════════════
 *
 * La estructura de doctordle: se abre una pista, el alumno escribe un
 * diagnóstico, y si no atina se abre la siguiente. Cuando acierta —o se le
 * acaban las pistas— pasa a decir con qué se trata.
 *
 * ── Las pistas se APILAN, no se sustituyen ────────────────────────────────
 *
 * Cada una se queda en pantalla debajo de la anterior. Un caso clínico se
 * resuelve juntando datos, no viéndolos de uno en uno: quitar la primera al
 * abrir la segunda obligaría a acordarse de la edad del paciente mientras se
 * lee el laboratorio. Lo que se abre es información nueva, no una pantalla
 * nueva.
 *
 * ── Por qué fallar ABRE la siguiente en vez de castigar ───────────────────
 *
 * Es lo que hace que valga la pena arriesgarse pronto. Si fallar solo restara,
 * lo racional sería esperar a tener las cuatro pistas y contestar sobre
 * seguro — y entonces el juego sería leer un párrafo y responder, que es lo
 * que ya hace Práctica. Aquí la apuesta es: ¿le entro con dos pistas?
 *
 * ── Lo que cuenta para el dominio ─────────────────────────────────────────
 *
 * Solo el TRATAMIENTO, y con `registrarIntento` normal. El diagnóstico no: el
 * dominio de esta app mide farmacología, y reconocer una gota es semiología.
 * Meterlo subiría el porcentaje de un tema por algo que el parcial no
 * pregunta.
 */

type Fase = "cargando" | "sin-casos" | "dx" | "tto" | "fin";

export function Dxdle({ onSalir }: { onSalir: () => void }) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [caso, setCaso] = React.useState<CasoDx | null>(null);
  const [abiertas, setAbiertas] = React.useState(1);
  const [fallos, setFallos] = React.useState<string[]>([]);
  const [valor, setValor] = React.useState("");
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [logrados, setLogrados] = React.useState<string[]>([]);
  const [acertoDx, setAcertoDx] = React.useState(false);
  const campo = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        const banco: CasoDx[] = datos?.contenido?.CASOS_DX ?? [];
        const hoy = casoDelDia(banco);
        if (!hoy) { setFase("sin-casos"); return; }
        setCaso(hoy);
        setFase("dx");
      })
      .catch(() => { if (vivo) setFase("sin-casos"); });
    return () => { vivo = false; };
  }, []);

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

  const pistas = caso.pistas.slice(0, abiertas);
  const quedan = caso.pistas.length - abiertas;

  function comprobarDx() {
    const v = valor.trim();
    if (v.length < 3) { setAviso("Escribe un diagnóstico."); return; }

    if (esDiagnostico(caso!, v)) {
      setAcertoDx(true);
      setValor("");
      setAviso(null);
      setFase("tto");
      setTimeout(() => campo.current?.focus(), 60);
      return;
    }

    const nuevos = [...fallos, v];
    setFallos(nuevos);
    setValor("");

    if (abiertas < caso!.pistas.length) {
      setAbiertas(abiertas + 1);
      setAviso("Esa no. Va otra pista.");
    } else {
      // Se acabaron las pistas: se revela y se pasa al tratamiento igual. El
      // juego no termina en el fallo — la mitad de farmacología está en la
      // segunda fase, y cerrarle la puerta por no reconocer la enfermedad
      // sería castigar semiología en una app de fármacos.
      setAcertoDx(false);
      setAviso(null);
      setFase("tto");
      setTimeout(() => campo.current?.focus(), 60);
    }
  }

  function comprobarTto() {
    const v = valor.trim();
    if (v.length < 3) { setAviso("Escribe un tratamiento."); return; }

    const acierto = esTratamiento(caso!, v);
    if (!acierto) { setAviso("Ese no es de este caso."); setValor(""); return; }
    if (logrados.includes(acierto)) { setAviso("Ese ya lo dijiste."); setValor(""); return; }

    const nuevos = [...logrados, acierto];
    setLogrados(nuevos);
    setValor("");
    setAviso(null);
    registrarIntento(caso!.tema, true);

    if (nuevos.length === caso!.tratamiento.length) setFase("fin");
  }

  return (
    <div className="sai-dx">
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* La línea mide PISTAS GASTADAS, no aciertos: es lo que se está
          jugando. Llena del todo significa «ya las viste todas». */}
      <div
        className="sai-dx-avance"
        role="progressbar"
        aria-valuenow={abiertas}
        aria-valuemin={1}
        aria-valuemax={caso.pistas.length}
        aria-label={`Pista ${abiertas} de ${caso.pistas.length}`}
      >
        <span style={{ width: `${(abiertas / caso.pistas.length) * 100}%` }} />
      </div>

      <div className="sai-dx-cuerpo">
        <p className="sai-dx-tema">
          {caso.tema}
          {fase !== "fin" && (
            <span className="sai-dx-quedan">
              {" · "}
              {quedan > 0 ? `quedan ${quedan} ${quedan === 1 ? "pista" : "pistas"}` : "última pista"}
            </span>
          )}
        </p>

        {/* Las pistas apiladas. La región viva anuncia solo la que se abre. */}
        <ol className="sai-dx-pistas">
          {pistas.map((p, i) => (
            <li key={i} className="sai-dx-pista" aria-live={i === abiertas - 1 ? "polite" : undefined}>
              <span className="sai-dx-num" aria-hidden>{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>

        {/* ═══ FASE 1 · el diagnóstico ═════════════════════════════════════ */}
        {fase === "dx" && (
          <>
            <p className="sai-dx-pregunta">¿Qué tiene?</p>
            <Campo
              refCampo={campo}
              valor={valor}
              onValor={(v) => { setValor(v); setAviso(null); }}
              onEnviar={comprobarDx}
              marcador="Escribe el diagnóstico"
            />
            {fallos.length > 0 && (
              <ul className="sai-dx-fallos" aria-label="Lo que ya probaste">
                {fallos.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            )}
            <div className="sai-dx-acciones">
              <BotonVivo tono="tinta" onClick={comprobarDx} disabled={valor.trim().length < 3} texto="Comprobar" />
              <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
            </div>
          </>
        )}

        {/* ═══ FASE 2 · el tratamiento ═════════════════════════════════════ */}
        {(fase === "tto" || fase === "fin") && (
          <>
            <p className="sai-dx-veredicto" data-acierto={acertoDx ? "si" : undefined}>
              {acertoDx ? "Le atinaste: " : "Era: "}
              <b>{caso.enfermedad}</b>
              {acertoDx && (
                <span className="sai-dx-conteo">
                  {" · "}con {abiertas} {abiertas === 1 ? "pista" : "pistas"}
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
                    {/* Lo que falta no se enseña: se enseña que falta. Un
                        renglón en blanco dice cuántos quedan sin regalar cuáles. */}
                    {hecho || fase === "fin" ? t : <span className="sai-dx-oculto" aria-label="por decir" />}
                  </li>
                );
              })}
            </ul>

            {fase === "tto" && (
              <>
                <Campo
                  refCampo={campo}
                  valor={valor}
                  onValor={(v) => { setValor(v); setAviso(null); }}
                  onEnviar={comprobarTto}
                  marcador="Escribe un tratamiento"
                />
                <div className="sai-dx-acciones">
                  <BotonVivo tono="tinta" onClick={comprobarTto} disabled={valor.trim().length < 3} texto="Comprobar" />
                  <Button variant="texto" className="sai-boton-quieto" onClick={() => setFase("fin")}>
                    Me rindo
                  </Button>
                </div>
              </>
            )}
          </>
        )}

        {fase === "fin" && (
          <>
            {caso.trampa && (
              <p className="sai-dx-trampa">
                <b>Trampa. </b>{caso.trampa}
              </p>
            )}
            <div className="sai-dx-acciones">
              <BotonVivo tono="tinta" onClick={onSalir} texto="Terminar" />
            </div>
            <p className="sai-dx-manana">Mañana hay otro caso.</p>
          </>
        )}

        {aviso && <p className="sai-dx-aviso" role="status">{aviso}</p>}
      </div>
    </div>
  );
}

function Campo({
  refCampo, valor, onValor, onEnviar, marcador,
}: {
  refCampo: React.RefObject<HTMLInputElement>;
  valor: string;
  onValor: (v: string) => void;
  onEnviar: () => void;
  marcador: string;
}) {
  return (
    <input
      ref={refCampo}
      className="sai-campo"
      value={valor}
      placeholder={marcador}
      autoComplete="off"
      onChange={(e) => onValor(e.target.value)}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnviar(); } }}
    />
  );
}

/**
 * La hoja.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
const HOJA = `
.sai-dx { position: relative; }

/* La misma línea de 2 px que Práctica y Flashcards. Aquí mide PISTAS
   GASTADAS, que es lo que se está jugando: llena del todo significa «ya no
   queda nada por abrir». */
.sai-dx-avance {
  height: 2px;
  border-radius: 999px;
  background: var(--sai-color-filo);
  overflow: hidden;
  margin-bottom: 72px;
}
.sai-dx-avance > span {
  display: block;
  height: 100%;
  background: var(--sai-color-tinta);
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

.sai-dx-cuerpo { max-width: var(--sai-tipo-medida); margin-inline: auto; }
.sai-dx .sai-dx-cuerpo p { max-width: none; }

.sai-dx-tema {
  margin: 0 0 var(--sai-espacio-4);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-dx-quedan { color: var(--sai-color-apagado-claro); }

/* ── Las pistas ─────────────────────────────────────────────────────────── */
.sai-dx-pistas { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--sai-espacio-3); }
.sai-dx-pista {
  display: grid;
  grid-template-columns: var(--sai-espacio-4) minmax(0, 1fr);
  gap: var(--sai-espacio-3);
  align-items: baseline;
  font-size: var(--sai-tipo-cuerpo-l);
  line-height: var(--sai-tipo-cuerpo-l-interlinea);
  color: var(--sai-color-tinta);
}
/* La que acaba de abrirse entra; las de arriba no se mueven. Ver una pista
   aparecer debajo es lo que hace que se lea como información nueva y no como
   una pantalla distinta. */
@media (prefers-reduced-motion: no-preference) {
  .sai-dx-pista:last-child { animation: sai-dx-entra var(--sai-tiempo-entrada) var(--sai-curva) both; }
}
@keyframes sai-dx-entra {
  from { opacity: 0; transform: translateY(6px) }
  to   { opacity: 1; transform: none }
}
.sai-dx-num {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

.sai-dx-pregunta {
  margin: var(--sai-espacio-6) 0 var(--sai-espacio-4);
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  color: var(--sai-color-tinta);
}
.sai-dx-conteo { font-weight: 400; color: var(--sai-color-apagado); }

/* ── Lo que ya probaste ─────────────────────────────────────────────────── */
/* Tachado y no en rojo: fallar aquí ABRE una pista, no es un error que
   corregir. El terracota es color de estado en el acuse de respuesta y
   gastarlo aquí le quitaría significado allá. */
.sai-dx-fallos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sai-espacio-2);
  margin: var(--sai-espacio-3) 0 0;
  padding: 0;
  list-style: none;
}
.sai-dx-fallos li {
  padding: 4px var(--sai-espacio-3);
  border-radius: 999px;
  background: var(--sai-color-papel);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
  text-decoration: line-through;
}

/* ── El veredicto ───────────────────────────────────────────────────────── */
.sai-dx-veredicto {
  margin: var(--sai-espacio-6) 0 0;
  padding-top: var(--sai-espacio-5);
  border-top: 1px solid var(--sai-color-filo);
  font-size: var(--sai-tipo-cuerpo-l);
  color: var(--sai-color-apagado);
}
.sai-dx-veredicto b { font-weight: var(--sai-tipo-peso-titulo); color: var(--sai-color-tinta); }

/* ── El tratamiento ─────────────────────────────────────────────────────── */
.sai-dx-tto { margin: 0 0 var(--sai-espacio-4); padding: 0; list-style: none; display: grid; gap: var(--sai-espacio-2); }
.sai-dx-casilla {
  min-height: var(--sai-espacio-tactil);
  display: flex;
  align-items: center;
  padding: 0 var(--sai-espacio-4);
  border-radius: var(--sai-radio-fila);
  background: var(--sai-color-papel);
  font-size: var(--sai-tipo-cuerpo);
  color: var(--sai-color-apagado);
}
.sai-dx-casilla[data-hecho="si"] {
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
/* El renglón por decir: se ve que falta uno, no cuál. Es una raya y no unos
   puntos suspensivos porque los puntos insinúan largo y una raya no dice nada
   del nombre que va debajo. */
.sai-dx-oculto {
  display: block;
  width: 96px;
  height: 2px;
  border-radius: 999px;
  background: var(--sai-color-filo);
}

.sai-dx-acciones { display: flex; flex-wrap: wrap; gap: var(--sai-espacio-3); margin-top: var(--sai-espacio-4); }

.sai-dx-trampa {
  margin: var(--sai-espacio-5) 0 0;
  padding: var(--sai-espacio-3) var(--sai-espacio-4);
  border-radius: var(--sai-radio-fila);
  background: var(--sai-color-terracota-fondo);
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-terracota-tinta);
}
.sai-dx-trampa b { font-weight: var(--sai-tipo-peso-titulo); }

.sai-dx-aviso {
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-dx-manana {
  margin: var(--sai-espacio-4) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

@media (max-width: 640px) {
  .sai-dx-avance { margin-bottom: 44px; }
}

@media (prefers-reduced-motion: reduce) {
  .sai-dx-pista:last-child { animation: none; }
  .sai-dx-avance > span { transition: none; }
}
`;
