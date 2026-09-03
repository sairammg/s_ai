"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { Button, EmptyState, Skeleton } from "@/components/sai";
import { barajar, limitarGratis } from "@/lib/practica";
import { registrarIntento } from "@/lib/progreso";
import { Explicame } from "@/components/app/explicame";

/**
 * s-casos: caso clínico con incisos de opción múltiple. Sirve a los dos bancos
 * porque comparten forma — `CASOS` son los cálculos de lab y `CASOS_TEORIA`
 * los conceptos de teoría.
 *
 * Reglas que se conservan de producción: las opciones se barajan (la correcta
 * no siempre es la A), al fallar se muestra por qué falló la elegida *y* por
 * qué gana la correcta, y el avance se mide en incisos, no en casos.
 */

type Opcion = { t: string; ok?: boolean; why?: string };
type Inciso = { q: string; opts: Opcion[] };
export type CasoMultiple = {
  parcial: string;
  tema: string;
  /** Los temas asesinos pesan ×1.6 en el dominio y en el mazo del repaso. */
  asesino?: boolean;
  vineta: string;
  incisos: Inciso[];
};

type Fase = "cargando" | "sin-casos" | "jugando" | "fin" | "fallo";

export function Casos({
  banco,
  temas,
  titulo,
  onSalir,
  onMuro,
}: {
  banco: "CASOS" | "CASOS_TEORIA";
  temas: string[];
  titulo: string;
  onSalir: () => void;
  /** Se llama al terminar una ronda que el plan gratis recortó. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  /* Qué falló: la sesión o la red. Son dos problemas distintos con dos
     salidas distintas, y ofrecer el botón equivocado cuesta el doble justo
     cuando el alumno ya está molesto. */
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [ronda, setRonda] = React.useState<CasoMultiple[]>([]);
  const [recortada, setRecortada] = React.useState(false);
  const [ci, setCi] = React.useState(0);
  const [ii, setIi] = React.useState(0);
  const [orden, setOrden] = React.useState<Opcion[]>([]);
  const [elegida, setElegida] = React.useState<number | null>(null);
  const [comprobada, setComprobada] = React.useState(false);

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
        const todos: CasoMultiple[] = datos?.contenido?.[banco] ?? [];
        const propios = temas.length ? todos.filter((c) => temas.includes(c.tema)) : todos;
        if (!propios.length) { setFase("sin-casos"); return; }
        const { ronda: r, recortada: rec } = limitarGratis(barajar(propios), !!datos?.deep);
        setRonda(r);
        setRecortada(rec);
        setCi(0);
        setIi(0);
        setFase("jugando");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, [banco, temas]);

  const caso = ronda[ci];
  const inciso = caso?.incisos[ii];

  // Las opciones se barajan una vez por inciso, no en cada render.
  React.useEffect(() => {
    if (inciso) { setOrden(barajar(inciso.opts)); setElegida(null); setComprobada(false); }
  }, [inciso]);

  React.useEffect(() => {
    if (fase === "fin" && recortada) onMuro?.();
  }, [fase, recortada, onMuro]);

  const totalIncisos = ronda.reduce((a, c) => a + c.incisos.length, 0);
  const hechos = ronda.slice(0, ci).reduce((a, c) => a + c.incisos.length, 0) + ii;

  /**
   * DOS PASOS, COMO EL PROTOTIPO: primero se elige, después se comprueba.
   *
   * Antes tocar una opción la contestaba de golpe. El prototipo separa las dos
   * cosas —`.opt.sel` y el botón «Comprobar»— y merece la pena: en un caso
   * clínico de seis renglones un roce con el pulgar te gastaba el intento sin
   * poder cambiar de idea. Ahora se puede cambiar hasta comprobar.
   *
   * El intento se registra al COMPROBAR, no al elegir, que es cuando el alumno
   * de verdad se compromete.
   */
  function elegir(i: number) {
    if (comprobada || !caso) return;
    setElegida(i);
  }

  function comprobar() {
    if (elegida == null || comprobada || !caso) return;
    setComprobada(true);
    registrarIntento(caso.tema, !!orden[elegida].ok);
  }

  /** Saltar cuenta como intento fallado: el caso se vio y no se resolvió. */
  function saltar() {
    if (!caso) return;
    if (!comprobada) registrarIntento(caso.tema, false);
    siguiente();
  }

  function siguiente() {
    if (!caso) return;
    setComprobada(false);
    if (ii < caso.incisos.length - 1) { setIi(ii + 1); return; }
    if (ci < ronda.length - 1) { setCi(ci + 1); setIi(0); return; }
    setFase("fin");
  }

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="este tema" />;

  if (fase === "cargando") {
    return <div style={{ display: "grid", gap: 12 }}><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay casos de este tema"
        description={`${titulo} no tiene casos en tu plan. Prueba otro tema del temario.`}
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  if (fase === "fin" || !caso || !inciso) {
    return (
      <EmptyState
        level={100}
        title={recortada ? "Probaste 5 casos" : "Terminaste la ronda"}
        description={
          recortada
            ? "El plan gratis entrega cinco casos por ronda. El resto del banco está en el plan profundo."
            : `Resolviste ${ronda.length} ${ronda.length === 1 ? "caso" : "casos"} de ${titulo}.`
        }
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  const correcta = orden.findIndex((o) => o.ok);
  const acerto = comprobada && elegida != null && !!orden[elegida]?.ok;
  const ultimoInciso = ii >= caso.incisos.length - 1;
  const ultimoCaso = ci >= ronda.length - 1;
  const avance = Math.round(((hechos + (comprobada ? 1 : 0)) / Math.max(totalIncisos, 1)) * 100);

  return (
    <div className="narrow">
      <div className="view-head">
        <h2 className="h-lg">{titulo}</h2>
        <p>
          Sesión de {ronda.length} {ronda.length === 1 ? "caso" : "casos"}
          {caso.asesino ? ", de un tema que pesa ×1.6 en el parcial" : ""}.
        </p>
      </div>

      <div className="case-head">
        <span className="pill">
          Caso {ci + 1} de {ronda.length}
          {/* El inciso SOLO sale si hay más de uno. Los 553 casos de teoría
              tienen exactamente uno: decir «inciso a)» en todos es un dato que
              nunca cambia y por tanto no informa. Los de lab van de dos a
              cuatro, y ahí sí hace falta — sin él el conteo de casos parece
              atascado mientras avanzas dentro del mismo caso. */}
          {caso.incisos.length > 1 && ` · inciso ${String.fromCharCode(97 + ii)})`}
        </span>
        <div className="case-prog">
          <i style={{ width: `${avance}%` }} />
        </div>
        <span className="tiny">{caso.tema}</span>
      </div>

      {/* LA VIÑETA SE QUEDA QUIETA ENTRE INCISOS. La clave cuelga de `ci`, no
          de `ci-ii`: el caso no cambia al pasar de a) a b) —es el mismo
          paciente, y el alumno lo está releyendo para contestar—. Ver el texto
          que estás leyendo desaparecer y volver a entrar es de las cosas que
          más se sienten mal y menos se saben explicar. */}
      <div className="vignette" key={`v${ci}`}>{caso.vineta}</div>

      <p className="qtext">{inciso.q}</p>

      <div className="opts" key={`${ci}-${ii}`} role="radiogroup" aria-label="Opciones">
        {orden.map((o, i) => {
          const estado = !comprobada
            ? (elegida === i ? "sel" : "")
            : o.ok ? "right" : elegida === i ? "wrong" : "";
          return (
            <button
              type="button"
              key={o.t}
              className={`opt${estado ? " " + estado : ""}`}
              onClick={() => elegir(i)}
              disabled={comprobada}
              role="radio"
              aria-checked={elegida === i}
            >
              <span className="k" aria-hidden>{String.fromCharCode(65 + i)}</span>
              <span>{o.t}</span>
              {estado === "right" && <span className="verdict">correcta</span>}
              {estado === "wrong" && <span className="verdict">esa no</span>}
            </button>
          );
        })}
      </div>

      {/* La explicación crece con `grid-template-rows`, del prototipo: se abre
          sin saltos y sin medir nada en JavaScript. */}
      <div className={`explain${comprobada ? " open" : ""}`}>
        <div>
          <div className="explain-in">
            <h3 className="h-sm">{acerto ? "Por qué" : "Por qué no"}</h3>
            {elegida != null && orden[elegida]?.why && <p>{orden[elegida].why}</p>}
            {!acerto && correcta >= 0 && (
              <div className="why">
                <div>
                  <b>{String.fromCharCode(65 + correcta)}</b>
                  <span>{orden[correcta].t}. {orden[correcta].why ?? ""}</span>
                </div>
              </div>
            )}
            {comprobada && (
              <Explicame
                onMuro={onMuro}
                contexto={{
                  tema: caso.tema,
                  vineta: caso.vineta,
                  pregunta: inciso.q,
                  eligio: elegida != null ? orden[elegida]?.t : "",
                  correcta: orden[correcta]?.t ?? "",
                  explicacion: orden[correcta]?.why,
                }}
              />
            )}
          </div>
        </div>
      </div>

      <div className="case-foot">
        <span className="tiny">
          {comprobada
            ? acerto ? "Correcto." : "Esa no."
            : elegida == null
              ? "Elige una opción para comprobar."
              : "Puedes cambiar de opción hasta comprobar."}
        </span>
        {!comprobada && (
          <>
            <button type="button" className="btn btn-line" onClick={saltar}>Saltar</button>
            <button type="button" className="btn btn-dark" onClick={comprobar} disabled={elegida == null}>
              Comprobar
            </button>
          </>
        )}
        {comprobada && (
          <>
            <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
            <button type="button" className="btn btn-dark" onClick={siguiente}>
              {ultimoInciso && ultimoCaso ? "Terminar" : ultimoInciso ? "Siguiente caso" : "Siguiente inciso"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
