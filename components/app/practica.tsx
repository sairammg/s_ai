"use client";

import * as React from "react";
import {
  Button,
  EmptyState,
  FeedbackState,
  Skeleton,
} from "@/components/sai";
import {
  barajar,
  esCorrecta,
  limitarGratis,
  pista,
  sugerencias,
  type Caso,
} from "@/lib/practica";
import { registrarIntento } from "@/lib/progreso";
import { Sugerencias } from "@/components/app/sugerencias";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * s-doctor, modo "escribir": una viñeta clínica por fármaco y el alumno escribe
 * el nombre. Dos intentos — al primer fallo va una pista, al segundo se revela.
 *
 * El banco llega de /api/contenido ya recortado por el muro. Cada respuesta se
 * registra con `registrarIntento`, que es lo que enciende el dominio del
 * temario: hasta ahora no había quién escribiera ese dato.
 */


/**
 * La hoja del caso.
 *
 * Sin comillas invertidas en el contenido: esto es una plantilla literal y una
 * comilla invertida la cerraría a media hoja. Es el error que más veces he
 * cometido en este repo; la convención son las angulares.
 */
const HOJA_CASO = `
.sai-caso { position: relative; }

/* La línea de avance: 2 px, sin números, pegada al ancho completo. */
.sai-caso-avance {
  height: 2px;
  border-radius: 999px;
  background: var(--sai-color-filo);
  overflow: hidden;
  margin-bottom: 72px;
}
.sai-caso-avance > span {
  display: block;
  height: 100%;
  background: var(--sai-color-tinta);
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

/* La columna. Centrada en la pantalla pero con el TEXTO a la izquierda: una
   viñeta clínica centrada obliga a buscar dónde empieza cada renglón. */
.sai-caso-cuerpo {
  max-width: var(--sai-tipo-medida);
  margin-inline: auto;
}

/* ── EL ANCHO LO FIJA LA COLUMNA, NO CADA PÁRRAFO ─────────────────────────
   «ajustes.css» capa todo <p> del contenido a «--sai-tipo-medida» (58ch). Es
   la regla correcta para nueve pantallas que no tienen columna propia — pero
   aquí sí la hay, y como «ch» se mide sobre la letra de CADA párrafo, el
   resultado eran tres anchos distintos apilados: la viñeta a un ancho, la
   pregunta a otro y el conteo a un tercero. Un borde derecho roto en una
   columna de lectura se lee como descuido.

   La columna la fija el contenedor, una sola vez, con la medida de la casa.
   La especificidad sube a dos clases a propósito: empatada con «.sai-contenido
   p» ganaría solo por orden de documento, y eso es un empate que se pierde el
   día que alguien mueva un import. */
.sai-caso .sai-caso-cuerpo p { max-width: none; }

.sai-caso-tema {
  margin: 0 0 20px;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-caso-asesino { color: var(--sai-color-terracota-900); font-weight: var(--sai-tipo-peso-titulo); }

/* La viñeta manda: es el único texto que contiene la respuesta. Sube de
   cuerpo a cuerpo-l porque ahora no compite con nada — se fueron la tarjeta,
   el distintivo y el contador. */
.sai-caso-vineta {
  margin: 0;
  font-size: var(--sai-tipo-cuerpo-l);
  line-height: var(--sai-tipo-cuerpo-l-interlinea);
  color: var(--sai-color-tinta);
}

.sai-caso-pregunta {
  margin: 32px 0 32px;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  color: var(--sai-color-tinta);
}

.sai-caso-conteo {
  margin: 32px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

@media (max-width: 640px) {
  .sai-caso-avance { margin-bottom: 44px; }
}
`;

type Fase = "cargando" | "sin-casos" | "sin-banco" | "jugando" | "resuelto" | "fin";

export function Practica({
  temas,
  titulo,
  onSalir,
  onMuro,
}: {
  temas: string[];
  titulo: string;
  onSalir: () => void;
  /** Se llama al terminar una ronda que el plan gratis recortó. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [ronda, setRonda] = React.useState<Caso[]>([]);
  const [recortada, setRecortada] = React.useState(false);
  const [idx, setIdx] = React.useState(0);
  const [valor, setValor] = React.useState("");
  const [intentos, setIntentos] = React.useState(0);
  const [acerto, setAcerto] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [abierto, setAbierto] = React.useState(false);
  const [motivo, setMotivo] = React.useState<"red" | "sesion">("red");
  const campo = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      // Un 401 y un 500 NO son lo mismo que un tema vacío, y hasta ahora los
      // tres acababan en el mismo mensaje. Se separan aquí, en el único sitio
      // donde todavía se sabe por qué falló.
      .then((r) => {
        if (!r.ok) throw new Error(r.status === 401 ? "sesion" : "red");
        return r.json();
      })
      .then((datos) => {
        if (!vivo) return;
        const banco: Caso[] = datos?.contenido?.DR_CASOS ?? [];
        const propios = banco.filter((c) => temas.includes(c.tema));
        if (!propios.length) { setFase("sin-casos"); return; }
        const { ronda: r, recortada: rec } = limitarGratis(barajar(propios), !!datos?.deep);
        setRonda(r);
        setRecortada(rec);
        setIdx(0);
        setFase("jugando");
      })
      .catch((e: unknown) => {
        if (!vivo) return;
        setMotivo((e as Error)?.message === "sesion" ? "sesion" : "red");
        setFase("sin-banco");
      });
    return () => { vivo = false; };
  }, [temas]);

  // El muro sale al cerrar la ronda, no a media pregunta.
  React.useEffect(() => {
    if (fase === "fin" && recortada) onMuro?.();
  }, [fase, recortada, onMuro]);

  const caso = ronda[idx];
  const opciones = React.useMemo(
    () => (abierto ? sugerencias(valor, ronda) : []),
    [abierto, valor, ronda]
  );

  function comprobar(respuesta?: string) {
    if (!caso || fase !== "jugando") return;
    const val = (respuesta ?? valor).trim();
    if (val.length < 3) { setAviso("Escribe el fármaco."); return; }
    setAbierto(false);

    if (esCorrecta(caso, val)) {
      registrarIntento(caso.tema, true);
      setAcerto(true);
      setFase("resuelto");
      return;
    }
    const n = intentos + 1;
    setIntentos(n);
    if (n >= 2) {
      registrarIntento(caso.tema, false);
      setAcerto(false);
      setFase("resuelto");
    } else {
      setAviso(`Esa no. Te queda 1 intento. ${pista(caso)}`);
    }
  }

  function siguiente() {
    if (idx >= ronda.length - 1) { setFase("fin"); return; }
    setIdx(idx + 1);
    setValor("");
    setIntentos(0);
    setAviso(null);
    setAcerto(false);
    setFase("jugando");
    setTimeout(() => campo.current?.focus(), 60);
  }

  if (fase === "cargando") {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  // NO SE PUDO PREGUNTAR. Distinto de «este tema está vacío»: aquí el banco no
  // contestó. Decirle al alumno que su tema no tiene reactivos cuando lo que se
  // venció fue su sesión lo manda a buscar otro tema en vez de a volver a
  // entrar — y el tema que abandonó sí tenía contenido.
  if (fase === "sin-banco") {
    const sesion = motivo === "sesion";
    return (
      <EmptyState
        level={0}
        title={sesion ? "Tu sesión se venció" : "No se pudo cargar el banco"}
        description={
          sesion
            ? "Vuelve a entrar y sigues en el mismo tema."
            : "El banco no respondió. Revisa tu conexión y vuelve a intentarlo."
        }
        action={
          <Button
            variant="secundaria"
            size="medio"
            onClick={() =>
              sesion ? (window.location.href = "/entrar") : window.location.reload()
            }
          >
            {sesion ? "Entrar de nuevo" : "Reintentar"}
          </Button>
        }
      />
    );
  }

  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay reactivos de este tema"
        description={`${titulo} no tiene casos en tu plan. Prueba otro tema del temario.`}
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  if (fase === "fin") {
    return (
      <EmptyState
        level={100}
        title={recortada ? "Probaste 5 casos" : "Terminaste la ronda"}
        description={
          recortada
            ? "El plan gratis entrega cinco por ronda. El resto del banco está en el plan profundo."
            : `Resolviste ${ronda.length} ${ronda.length === 1 ? "caso" : "casos"} de ${titulo}. Tu dominio ya se movió en el temario.`
        }
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  const resuelto = fase === "resuelto";

  return (
    <div className="sai-caso">
      <style dangerouslySetInnerHTML={{ __html: HOJA_CASO }} />

      {/*
        EL AVANCE ES UNA LÍNEA, NO UN CONTADOR.
        Antes decía «Caso 2 / 5» junto a una barra de 6 px y un distintivo de
        parcial: tres cosas hablando del contexto antes de que el alumno
        leyera una palabra del caso. Saber que vas en el 2 de 5 no cambia
        cómo resuelves este; solo te recuerda cuánto falta, y eso pesa.
        Queda una línea de 2 px sin números. El conteo vuelve al terminar,
        que es cuando sí sirve.
      */}
      <div
        className="sai-caso-avance"
        role="progressbar"
        aria-valuenow={idx + (resuelto ? 1 : 0)}
        aria-valuemin={0}
        aria-valuemax={ronda.length}
        aria-label={`Caso ${idx + 1} de ${ronda.length}`}
      >
        <span style={{ width: `${((idx + (resuelto ? 1 : 0)) / ronda.length) * 100}%` }} />
      </div>

      {/* `key` fuerza el remontaje y con él la entrada. Envuelve solo al caso:
          el campo lleva foco propio y remontarlo tiraría el cursor del alumno
          a media palabra. */}
      <div className="sai-caso-cuerpo">
        <div className="sai-reactivo" key={idx}>
          {/* El tema, en una línea y sin distintivo. Un «badge» aquí era una
              caja de color compitiendo con la viñeta por ser lo primero que
              se mira, y la viñeta es lo que hay que leer. */}
          <p className="sai-caso-tema">
            {caso.tema}
            {caso.asesino && <span className="sai-caso-asesino"> · asesino ×1.6</span>}
          </p>

          {/* La viñeta va en tinta y a medida de lectura. Es el ÚNICO texto de
              la pantalla que contiene la respuesta: el alumno la lee buscando
              el dato que resuelve. Y se capa el ancho aunque el armazón dé
              más: una viñeta a 100 caracteres por línea obliga a rastrear con
              el dedo para no perder el renglón. */}
          <p className="sai-caso-vineta">{caso.vineta}</p>

          {/* La pregunta no compite con la viñeta: no es más texto que leer,
              es el cambio de tarea —de leer a responder. */}
          <p className="sai-caso-pregunta">{caso.q || "¿Qué fármaco corresponde?"}</p>
        </div>

      {!resuelto && (
        <div style={{ position: "relative", marginBottom: 20 }}>
          <input
            ref={campo}
            value={valor}
            disabled={resuelto}
            placeholder="Escribe el fármaco"
            autoComplete="off"
            onChange={(e) => { setValor(e.target.value); setAbierto(true); setAviso(null); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); comprobar(); }
              else if (e.key === "Escape") setAbierto(false);
            }}
            className="sai-campo"
          />
          {opciones.length > 0 && (
            <Sugerencias opciones={opciones} onElegir={(n) => { setValor(n); setAbierto(false); comprobar(n); }} />
          )}
        </div>
      )}

      {aviso && !resuelto && (
        <div className="sai-acuse" data-tono={acerto ? "correcto" : "revisar"}>
          <FeedbackState tone="revisar" hint={aviso} style={{ marginBottom: 20 }}>
            Revisa tu respuesta
          </FeedbackState>
        </div>
      )}

      {resuelto && (
        <FeedbackState
          tone={acerto ? "correcto" : "revisar"}
          hint={caso.exp}
          style={{ marginBottom: 20 }}
        >
          {acerto ? `Correcto: ${caso.ans}` : `La respuesta era ${caso.ans}`}
        </FeedbackState>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        {resuelto ? (
          <BotonVivo
            tono="tinta"
            onClick={siguiente}
            texto={idx >= ronda.length - 1 ? "Terminar" : "Siguiente caso"}
          />
        ) : (
          <BotonVivo
            tono="tinta"
            onClick={() => comprobar()}
            disabled={valor.trim().length < 3}
            texto="Comprobar respuesta"
          />
        )}
        <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
      </div>

      {/* EL CONTEO VUELVE AL TERMINAR. Mientras resuelves estorba; una vez
          resuelto sitúa —«voy en el 2 de 5»— y es lo que decide si sigues. */}
      {resuelto && (
        <p className="sai-caso-conteo">
          Caso {idx + 1} de {ronda.length}
        </p>
      )}
      </div>
    </div>
  );
}
