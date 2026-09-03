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
import { Reactivo, TemaDelCaso } from "@/components/app/reactivo";

/**
 * s-doctor, modo "escribir": una viñeta clínica por fármaco y el alumno escribe
 * el nombre. Dos intentos — al primer fallo va una pista, al segundo se revela.
 *
 * El banco llega de /api/contenido ya recortado por el muro. Cada respuesta se
 * registra con `registrarIntento`, que es lo que enciende el dominio del
 * temario: hasta ahora no había quién escribiera ese dato.
 */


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

    /* EL DETALLE POR REACTIVO. Este modo también lo conoce: la pregunta es la
       viñeta con su `q`, lo que se eligió es lo que el alumno escribió, y la
       correcta es `ans`. Sin esto, «Lo fallado» se quedaría vacío para quien
       practica escribiendo, que es el camino por defecto — el que abre el
       buscador de la barra. */
    const detalle = (eligio: string) => ({
      /* LA IDENTIDAD ES LA VIÑETA, no `q`. En este modo la pregunta es siempre
         la misma —«¿Cuál es el fármaco?»— así que hashearla daría la MISMA
         llave para los quinientos reactivos, y «Lo fallado» enseñaría uno solo
         pisando a todos los demás. Lo que distingue a un caso de otro, y lo
         que además el alumno reconoce al releerlo, es la viñeta. */
      pregunta: caso.vineta,
      eligio,
      correcta: caso.ans,
      porque: caso.exp,
    });

    if (esCorrecta(caso, val)) {
      registrarIntento(caso.tema, true, detalle(val));
      setAcerto(true);
      setFase("resuelto");
      return;
    }
    const n = intentos + 1;
    setIntentos(n);
    if (n >= 2) {
      registrarIntento(caso.tema, false, detalle(val));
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
        title="Este tema todavía no está disponible"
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
    <Reactivo
      hechos={idx + (resuelto ? 1 : 0)}
      total={ronda.length}
      etiqueta={`Caso ${idx + 1} de ${ronda.length}`}
    >
      {/* `key` fuerza el remontaje y con él la entrada. Envuelve solo al caso:
          el campo lleva foco propio y remontarlo tiraría el cursor del alumno
          a media palabra. */}
      <div className="sai-reactivo" key={idx}>
        <TemaDelCaso tema={caso.tema} asesino={caso.asesino} />
        <p className="sai-caso-vineta">{caso.vineta}</p>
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
    </Reactivo>
  );
}
