"use client";

import * as React from "react";
import { barajar } from "@/lib/practica";
import { registrarIntento, cargarProgreso, leerProgreso } from "@/lib/progreso";
import {
  armarDiagnostico,
  reloj,
  SEGUNDOS_POR_PREGUNTA,
  type Pregunta,
} from "@/lib/diagnostico";

/** Lo que trae cada caso del banco, para poder filtrarlo por tema y concepto
 *  antes de armar la ronda. El resto de campos los lee `armarDiagnostico`. */
type CasoConIncisos = Parameters<typeof armarDiagnostico>[0][number];
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { marcarDiagnosticoHecho } from "@/lib/avisos";
import { Skeleton } from "@/components/sai";

/**
 * DIAGNÓSTICO EN CURSO · portado de `sai-lab-pantallas.html`, pantalla 09.
 *
 * Es la pantalla que la app llevaba prometiendo en dos sitios sin que
 * existiera: el vacío de Diagnóstico dice «el diagnóstico se arma con lo que
 * contestas» y el plan de la víspera decía «rehacer diagnóstico». No había
 * ningún diagnóstico que hacer ni rehacer.
 *
 * ── LO QUE LA HACE DISTINTA DE PRACTICAR ──────────────────────────────────
 *
 * No enseña si acertaste. El prototipo lo escribe en la propia pantalla —«en
 * el diagnóstico no se muestran explicaciones; llegan al final, todas
 * juntas»— y es la única decisión que la separa de `casos.tsx`: ver la
 * correcta en la tercera pregunta cambia cómo contestas las diecisiete
 * siguientes, y entonces el porcentaje deja de medir lo que sabías.
 *
 * Por eso el estado de la opción se queda en «sel» y nunca pasa a «right» o
 * «wrong»: mismo marcado que los casos, un camino menos.
 *
 * ── EL INTENTO SE GUARDA IGUAL ────────────────────────────────────────────
 *
 * Cada respuesta pasa por `registrarIntento` con su detalle, como en cualquier
 * otra pantalla. Eso es lo que hace que al terminar el dominio esté movido, el
 * plan de la semana reordenado y los fallos en su cola — sin ninguna tubería
 * propia. Se guarda al pulsar «Siguiente» y no al tocar la opción, porque sin
 * revelar nada se puede cambiar de opinión, y cambiar de opinión no es fallar.
 */

type Fase = "cargando" | "sin-casos" | "fallo" | "corriendo" | "pausa" | "fin";

export function DiagnosticoEnCurso({
  banco,
  filtro,
  onSalir,
  onPlan,
}: {
  banco: "CASOS" | "CASOS_TEORIA";
  /** El bloque elegido —parcial o final— deja pasar solo sus reactivos. */
  filtro?: (x: { tema: string; concepto?: string }) => boolean;
  onSalir: () => void;
  onPlan: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [ronda, setRonda] = React.useState<Pregunta[]>([]);
  const [idx, setIdx] = React.useState(0);
  const [orden, setOrden] = React.useState<Pregunta["opts"]>([]);
  const [elegida, setElegida] = React.useState<number | null>(null);
  const [restante, setRestante] = React.useState<number | null>(null);

  const [aciertos, setAciertos] = React.useState(0);
  const [saltadas, setSaltadas] = React.useState(0);
  /* Los temas que de VERDAD quedaron medidos, que son los de las preguntas
     contestadas y no los de la ronda. Con tres contestadas y diecisiete
     saltadas el cierre decía «6 temas medidos», que es justo la clase de cifra
     inventada que esta app no se permite. */
  const [medidos, setMedidos] = React.useState<string[]>([]);
  const [fallos, setFallos] = React.useState<{ q: string; porque: string }[]>([]);
  const arranque = React.useRef<number | null>(null);

  const cargar = React.useCallback(() => {
    setFase("cargando");
    let vivo = true;
    /* El progreso hace falta ANTES de elegir las preguntas: los temas del
       diagnóstico son los menos medidos, y sin saber qué está medido saldrían
       siempre los mismos seis. */
    Promise.all([
      cargarProgreso().catch(() => {}),
      fetch("/api/contenido").then(comprobarRespuesta).then((r) => r.json()),
    ])
      .then(([, datos]) => {
        if (!vivo) return;
        const todos: CasoConIncisos[] = datos?.contenido?.[banco] ?? [];
        const casos = filtro ? todos.filter((c) => filtro(c as { tema: string; concepto?: string })) : todos;
        const asesinos = new Set<string>(datos?.asesinos ?? []);
        const r = armarDiagnostico(casos, leerProgreso(), asesinos);
        if (!r.length) { setFase("sin-casos"); return; }
        setRonda(r);
        setIdx(0);
        setRestante(r.length * SEGUNDOS_POR_PREGUNTA);
        arranque.current = Date.now();
        setFase("corriendo");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banco]);

  React.useEffect(cargar, [cargar]);

  const pregunta = ronda[idx];

  // Las opciones se barajan una vez por pregunta, no en cada render.
  React.useEffect(() => {
    if (pregunta) { setOrden(barajar(pregunta.opts)); setElegida(null); }
  }, [pregunta]);

  /* El reloj. Se para en pausa, y al llegar a cero cierra con lo que haya:
     un diagnóstico a medias sigue midiendo lo que se contestó. */
  React.useEffect(() => {
    if (fase !== "corriendo") return;
    const id = setInterval(() => {
      setRestante((s) => {
        if (s == null) return s;
        if (s <= 1) { setFase("fin"); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [fase]);

  function avanzar() {
    if (idx >= ronda.length - 1) setFase("fin");
    else setIdx((i) => i + 1);
  }

  /* Queda la fecha, y es lo único que este diagnóstico guarda aparte de los
     intentos: sin ella el aviso «pasaron dos semanas del último» no tendría
     contra qué contar y saldría para siempre. Va en el navegador, como los
     temas palomeados: es una preferencia de recordatorio, no avance. */
  React.useEffect(() => { if (fase === "fin") marcarDiagnosticoHecho(); }, [fase]);

  function siguiente() {
    if (!pregunta || elegida == null) return;
    const opcion = orden[elegida];
    const correcta = orden.find((o) => o.ok);
    const acerto = !!opcion?.ok;

    registrarIntento(pregunta.tema, acerto, {
      pregunta: `${pregunta.vineta}\n\n${pregunta.q}`,
      eligio: opcion.t,
      correcta: correcta?.t ?? "",
      porque: opcion.why ?? correcta?.why,
    });

    setMedidos((t) => (t.includes(pregunta.tema) ? t : [...t, pregunta.tema]));

    if (acerto) setAciertos((n) => n + 1);
    else {
      setFallos((f) => [...f, {
        q: pregunta.q,
        porque: opcion.why ?? (correcta ? `La correcta era «${correcta.t}».` : "Sin explicación en el banco."),
      }]);
    }
    avanzar();
  }

  function saltar() {
    /* Saltada NO se registra. Un intento en blanco bajaría el dominio del tema
       como si lo hubieras fallado, y no saber es distinto de equivocarse —el
       resumen las cuenta aparte por lo mismo. */
    setSaltadas((n) => n + 1);
    avanzar();
  }

  if (fase === "cargando") {
    return (
      <div className="narrow diag-carga">
        <Skeleton /><Skeleton /><Skeleton />
      </div>
    );
  }

  if (fase === "fallo") {
    return (
      <div className="narrow">
        <EstadoFallo motivo={motivo} que="el diagnóstico" onReintentar={cargar} />
      </div>
    );
  }

  if (fase === "sin-casos") {
    return (
      <div className="narrow">
        <div className="view-head">
          <h1 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Diagnóstico,</span>
            <span>sin casos para medir.</span>
          </h1>
          <p>Esta materia todavía no tiene reactivos con los que armar el diagnóstico.</p>
        </div>
        <button type="button" className="btn btn-line boton-suelto" onClick={onSalir}>Volver</button>
      </div>
    );
  }

  if (fase === "fin") {
    const contestadas = aciertos + fallos.length;
    const minutos = arranque.current
      ? Math.max(1, Math.round((Date.now() - arranque.current) / 60000))
      : null;

    return (
      <div className="narrow sai-diag-cierre">
        {/* El cierre, en el lenguaje de la portada: titular en dos tonos con el
            resultado y las tres cifras en tarjetas oscuras. */}
        <div className="view-head">
          <h1 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Diagnóstico terminado,</span>
            <span>{contestadas ? `${aciertos} de ${contestadas} bien.` : "sin respuestas."}</span>
          </h1>
          <p>
            {contestadas
              ? `${medidos.length} ${medidos.length === 1 ? "tema medido" : "temas medidos"}, ${minutos} ${minutos === 1 ? "minuto" : "minutos"}. Tu dominio y tu plan de la semana ya están recalculados.`
              : "No se contestó ninguna pregunta, así que no hay nada que medir todavía."}
          </p>
        </div>

        <div className="sai-cifras-oscuras">
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{aciertos}</span>
            <span className="sai-cifra-oscura-k">correctas</span>
          </div>
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{fallos.length}</span>
            <span className="sai-cifra-oscura-k">a repasar</span>
          </div>
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{saltadas}</span>
            <span className="sai-cifra-oscura-k">sin contestar</span>
          </div>
        </div>

        {/* AQUÍ LLEGAN LAS EXPLICACIONES, todas juntas, que es lo que la
            pantalla prometió mientras se contestaba. */}
        {fallos.length > 0 && (
          <div className="card card-p22 card-sep">
            <h3 className="h-sm titulo-tarjeta">Lo que se fue a tu plan</h3>
            {fallos.map((f, i) => (
              <div className="list-row" key={i}>
                <span className="sai-pildora-borde sai-diag-falla">falló</span>
                <div className="b">
                  <span>{f.q}</span>
                  <p>{f.porque}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="cierre-acciones">
          <button type="button" className="btn btn-line" onClick={onSalir}>Ver mi diagnóstico</button>
          <button type="button" className="btn btn-dark" onClick={onPlan}>Ver mi plan</button>
        </div>
      </div>
    );
  }

  const avance = Math.round((idx / Math.max(ronda.length, 1)) * 100);

  return (
    <div className="narrow">
      <div className="case-head diag-en-curso">
        <span className="sai-pildora-borde">Pregunta {idx + 1} de {ronda.length}</span>
        {/* El avance va en variable CSS (regla 1): `.case-prog i` lo lee. */}
        <div className="case-prog"><i style={{ "--sai-avance": avance } as React.CSSProperties} /></div>
        <span className="tiny diag-reloj">
          {restante != null ? `${reloj(restante)} restantes` : ""}
        </span>
        {/* `btn-line btn-sm`, el chico de la familia. Llevaba `btn-ghost`, que
            es una clase de la pantalla de ACCESO (`pantallas/acceso.css`) y
            aquí solo alcanzaba por casualidad del orden de importación. */}
        <button
          type="button"
          className="btn btn-line btn-sm"
          onClick={() => setFase(fase === "pausa" ? "corriendo" : "pausa")}
        >
          {fase === "pausa" ? "Seguir" : "Pausar"}
        </button>
      </div>

      {fase === "pausa" ? (
        /* En pausa se tapa el reactivo. Un cronómetro parado con la pregunta a
           la vista no es una pausa: es tiempo extra. */
        <div className="card card-p22 diag-pausa">
          <h3 className="h-sm">Diagnóstico en pausa</h3>
          <p className="parrafo-tarjeta parrafo-final">
            El reloj está detenido. La pregunta vuelve cuando sigas.
          </p>
          <button type="button" className="btn btn-dark" onClick={() => setFase("corriendo")}>
            Seguir
          </button>
        </div>
      ) : (
        <>
          {pregunta.vineta && <div className="vignette" key={`v${idx}`}>{pregunta.vineta}</div>}
          <p className="qtext">{pregunta.q}</p>

          <div className="opts" key={idx} role="radiogroup" aria-label="Opciones">
            {orden.map((o, i) => (
              <button
                type="button"
                key={o.t}
                /* Nunca «right» ni «wrong»: aquí no se revela. */
                className={`opt${elegida === i ? " sel" : ""}`}
                onClick={() => setElegida(i)}
                role="radio"
                aria-checked={elegida === i}
              >
                <span className="k" aria-hidden>{String.fromCharCode(65 + i)}</span>
                <span>{o.t}</span>
              </button>
            ))}
          </div>

          <div className="diag-pie">
            <span className="tiny">
              En el diagnóstico no se muestran explicaciones. Llegan al final, todas juntas.
            </span>
            <button type="button" className="btn btn-line" onClick={saltar}>Saltar</button>
            <button type="button" className="btn btn-dark" onClick={siguiente} disabled={elegida == null}>
              {idx >= ronda.length - 1 ? "Terminar" : "Siguiente"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
