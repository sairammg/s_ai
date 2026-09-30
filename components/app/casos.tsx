"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { EmptyState, Skeleton } from "@/components/sai";
import { barajar, limitarGratis } from "@/lib/practica";
import { bancoAbierto } from "@/lib/materias";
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
  /** El concepto del cronograma que cubre («aines_gota»). Solo en teoría. */
  concepto?: string;
  /** Los temas asesinos pesan ×1.6 en el dominio y en el mazo del repaso. */
  asesino?: boolean;
  vineta: string;
  incisos: Inciso[];
};

type Fase = "cargando" | "sin-casos" | "jugando" | "fin" | "fallo";

export function Casos({
  banco,
  temas,
  conceptos,
  titulo,
  onSalir,
  onMuro,
}: {
  banco: "CASOS" | "CASOS_TEORIA";
  temas: string[];
  /** Los conceptos de la sesión del cronograma; sin ellos, el tema entero. */
  conceptos?: string[];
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

  /**
   * LO QUE SE LLEVA LA SESIÓN, para el resumen del final.
   *
   * Dentro de una sesión SÍ se sabe qué falló y por qué: la opción elegida
   * trae su `why` y la correcta el suyo. Eso no sobrevive al recargar —no se
   * guarda en ninguna parte— pero para la pantalla de cierre basta, y es lo
   * que la hace decir algo de verdad en vez de tres frases de ejemplo.
   *
   * El reloj arranca con la ronda y no con el montaje: cargar el banco tarda,
   * y contar esa espera como estudio infla el número que el alumno lee.
   */
  const [fallos, setFallos] = React.useState<{ q: string; porque: string }[]>([]);
  const [aciertos, setAciertos] = React.useState(0);
  const arranque = React.useRef<number | null>(null);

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
        const porTema = temas.length ? todos.filter((c) => temas.includes(c.tema)) : todos;
        /* La sesión del cronograma recorta al concepto: «Antihipertensivos»
           y no todo Cardiovascular. Si el recorte deja vacío —un banco sin
           `concepto`—, manda el tema, que es mejor que una pantalla vacía. */
        const porConcepto = conceptos?.length ? porTema.filter((c) => c.concepto && conceptos.includes(c.concepto)) : [];
        const propios = porConcepto.length ? porConcepto : porTema;
        if (!propios.length) { setFase("sin-casos"); return; }
        const { ronda: r, recortada: rec } = limitarGratis(barajar(propios), bancoAbierto(datos, banco));
        setRonda(r);
        setRecortada(rec);
        setCi(0);
        setIi(0);
        arranque.current = Date.now();
        setFase("jugando");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (elegida == null || comprobada || !caso || !inciso) return;
    setComprobada(true);
    const ok = !!orden[elegida].ok;
    const buenaOpcion = orden.find((o) => o.ok);
    /* EL DETALLE VIAJA CON EL INTENTO. Es el mismo dato que ya calculaba la
       pantalla de cierre para su lista de fallos — la diferencia es que ahora
       sobrevive a la recarga, que es lo que le faltaba a «Lo fallado» para ser
       la del prototipo. */
    registrarIntento(caso.tema, ok, {
      pregunta: inciso.q,
      eligio: orden[elegida].t,
      correcta: buenaOpcion?.t ?? "",
      porque: orden[elegida].why,
    });
    if (ok) setAciertos((n) => n + 1);
    else {
      const buena = orden.find((o) => o.ok);
      setFallos((f) => [...f, {
        q: inciso.q,
        porque: orden[elegida].why
          ?? (buena ? `La correcta era «${buena.t}». ${buena.why ?? ""}`.trim() : "Sin explicación en el banco."),
      }]);
    }
  }

  /** Saltar cuenta como intento fallado: el caso se vio y no se resolvió. */
  function saltar() {
    if (!caso || !inciso) return;
    if (!comprobada) {
      const buenaOpcion = orden.find((o) => o.ok);
      registrarIntento(caso.tema, false, {
        pregunta: inciso.q,
        eligio: "",
        correcta: buenaOpcion?.t ?? "",
        porque: "Lo saltaste sin contestar.",
      });
      setFallos((f) => [...f, { q: inciso.q, porque: "Lo saltaste sin contestar." }]);
    }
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
    return <div className="casos-cargando"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay casos de este tema"
        description={`${titulo} no tiene casos en tu plan. Prueba otro tema del temario.`}
        action={<button type="button" className="btn btn-line" onClick={onSalir}>Volver al temario</button>}
      />
    );
  }

  if (fase === "fin" || !caso || !inciso) {
    /* LA PANTALLA DE CIERRE del catálogo, con los datos de esta sesión.
       Los minutos se redondean hacia arriba: una sesión de cincuenta segundos
       que dice «0 minutos» se lee como que no contó. */
    const total = aciertos + fallos.length;
    const minutos = arranque.current
      ? Math.max(1, Math.round((Date.now() - arranque.current) / 60000))
      : null;

    return (
      <div className="narrow cierre">
        <div className="cierre-cabeza">
          <span className="pill ok">Sesión terminada</span>
          <h1 className="h-xl">
            {total > 0 ? `${aciertos} de ${total} al primer intento` : "Terminaste la ronda"}
          </h1>
          <p className="mute">
            {titulo}
            {minutos != null && `, ${minutos} ${minutos === 1 ? "minuto" : "minutos"}`}.
            {recortada && " El plan gratis entrega cinco casos por ronda; el resto del banco está en el plan semestral."}
          </p>
        </div>

        <div className="grid3">
          <div className="kpi"><span className="num">{aciertos}</span><p className="tiny">correctos</p></div>
          <div className="kpi"><span className="num">{fallos.length}</span><p className="tiny">a repasar</p></div>
          <div className="kpi"><span className="num">{minutos ?? "—"}</span><p className="tiny">minutos</p></div>
        </div>

        {fallos.length > 0 && (
          <div className="card card-p22 card-sep">
            <span className="h-sm">Lo que se fue a tu plan</span>
            {fallos.map((f, i) => (
              <div className="list-row" key={i}>
                <span className="pill bad">falló</span>
                <div className="b">
                  <span>{f.q}</span>
                  <p>{f.porque}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="cierre-acciones">
          {/* «Preguntarle al tutor» del catálogo no está: desde aquí el tutor
              no recibe el contexto de la sesión —no hay por dónde pasárselo—
              y un botón que abre un chat en blanco después de fallar tres
              casos es peor que no ofrecerlo. Dentro del caso sí existe, con
              su contexto, que es donde sirve. */}
          <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
          <button type="button" className="btn btn-dark" onClick={() => window.location.reload()}>
            Otra sesión
          </button>
        </div>
      </div>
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
          <i style={{ "--sai-avance": avance } as React.CSSProperties} />
        </div>
        <span className="tiny">{caso.tema}</span>
      </div>

      {/* LA VIÑETA SE QUEDA QUIETA ENTRE INCISOS. La clave cuelga de `ci`, no
          de `ci-ii`: el caso no cambia al pasar de a) a b) —es el mismo
          paciente, y el alumno lo está releyendo para contestar—. Ver el texto
          que estás leyendo desaparecer y volver a entrar es de las cosas que
          más se sienten mal y menos se saben explicar. */}
      {/* Sin viñeta no hay tarjeta: las preguntas directas del segundo
          parcial no traen caso, y una caja vacía se lee como que falta algo. */}
      {caso.vineta && <div className="vignette" key={`v${ci}`}>{caso.vineta}</div>}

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
