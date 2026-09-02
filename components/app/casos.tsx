"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { Button, EmptyState, FeedbackState, Skeleton } from "@/components/sai";
import { barajar, limitarGratis } from "@/lib/practica";
import { registrarIntento } from "@/lib/progreso";
import { Explicame } from "@/components/app/explicame";
import { Opciones } from "@/components/app/opcion";
import { BotonVivo } from "@/components/app/boton-vivo";
import { Reactivo, TemaDelCaso } from "@/components/app/reactivo";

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
    if (inciso) { setOrden(barajar(inciso.opts)); setElegida(null); }
  }, [inciso]);

  React.useEffect(() => {
    if (fase === "fin" && recortada) onMuro?.();
  }, [fase, recortada, onMuro]);

  const totalIncisos = ronda.reduce((a, c) => a + c.incisos.length, 0);
  const hechos = ronda.slice(0, ci).reduce((a, c) => a + c.incisos.length, 0) + ii;

  function responder(i: number) {
    if (elegida != null || !caso) return;
    setElegida(i);
    registrarIntento(caso.tema, !!orden[i].ok);
  }

  function siguiente() {
    if (!caso) return;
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
  const acerto = elegida != null && !!orden[elegida]?.ok;
  const ultimoInciso = ii >= caso.incisos.length - 1;
  const ultimoCaso = ci >= ronda.length - 1;

  return (
    <Reactivo
      hechos={hechos + (elegida != null ? 1 : 0)}
      total={totalIncisos}
      etiqueta={`Caso ${ci + 1} de ${ronda.length}, inciso ${String.fromCharCode(97 + ii)}`}
    >
      <TemaDelCaso tema={caso.tema} asesino={caso.asesino} />

      {/*
        LA VIÑETA SE QUEDA QUIETA ENTRE INCISOS, Y ESO ES NUEVO.

        Antes el remontaje colgaba de `${ci}-${ii}`, así que al pasar del
        inciso a) al b) la viñeta ENTERA volvía a entrar animada. Pero el caso
        no cambió: es el mismo paciente y el alumno probablemente está
        releyéndolo para contestar la siguiente pregunta. Ver el texto que
        estás leyendo desaparecer y volver a aparecer es de las cosas que más
        se sienten mal y menos se saben explicar.

        Ahora la viñeta se remonta con `ci` —cambia con el caso— y solo la
        pregunta y las opciones lo hacen con el inciso.
      */}
      <p className="sai-caso-vineta" key={`v${ci}`}>{caso.vineta}</p>

      <div className="sai-reactivo" key={`${ci}-${ii}`}>
        <p className="sai-caso-pregunta">{inciso.q}</p>
        <Opciones opciones={orden} elegida={elegida} onElegir={responder} />
      </div>

      {elegida != null && (
        <div className="sai-acuse" data-tono={acerto ? "correcto" : "revisar"}>
          <FeedbackState
            tone={acerto ? "correcto" : "revisar"}
            hint={
              acerto
                ? orden[elegida].why
                : [orden[elegida].why, `Correcta: ${orden[correcta]?.t}. ${orden[correcta]?.why ?? ""}`]
                    .filter(Boolean)
                    .join(" ")
            }
            style={{ margin: "32px 0 20px" }}
          >
            {acerto ? "Correcto" : "Esa no"}
          </FeedbackState>
        </div>
      )}

      {elegida != null && (
        <Explicame
          onMuro={onMuro}
          contexto={{
            tema: caso.tema,
            vineta: caso.vineta,
            pregunta: inciso.q,
            eligio: orden[elegida]?.t,
            correcta: orden[correcta]?.t ?? "",
            explicacion: orden[correcta]?.why,
          }}
        />
      )}

      <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
        {elegida != null && (
          <BotonVivo
            tono="tinta"
            onClick={siguiente}
            texto={ultimoInciso && ultimoCaso ? "Terminar" : ultimoInciso ? "Siguiente caso" : "Siguiente inciso"}
          />
        )}
        <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
      </div>

      {/* EL CONTEO VUELVE AL RESPONDER. Mientras eliges estorba; una vez
          contestado sitúa —«voy en el 2 de 5»— y es lo que decide si sigues.

          EL INCISO SOLO SALE SI HAY MÁS DE UNO. Lo puse siempre, y al mirar el
          banco resultó que los 553 casos de TEORÍA tienen exactamente un
          inciso: el conteo decía «· inciso a)» en todos, sin excepción, un
          dato que nunca cambia y por tanto no informa de nada. Los de varios
          incisos son los de LAB —de dos a cuatro—, y ahí sí hace falta: un
          caso de cuatro avanza la línea cuatro veces, y sin el dato el conteo
          de casos parecería atascado. */}
      {elegida != null && (
        <p className="sai-caso-conteo">
          Caso {ci + 1} de {ronda.length}
          {caso.incisos.length > 1 && ` · inciso ${String.fromCharCode(97 + ii)})`}
        </p>
      )}
    </Reactivo>
  );
}
