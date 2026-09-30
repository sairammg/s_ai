"use client";

import * as React from "react";
import { EmptyState, Skeleton } from "@/components/sai";
import {
  barajar,
  esCorrecta,
  limitarGratis,
  pista,
  sugerencias,
  type Caso,
} from "@/lib/practica";
import { registrarIntento } from "@/lib/progreso";
import { bancoAbierto } from "@/lib/materias";
import { Sugerencias } from "@/components/app/sugerencias";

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

  /* Lo que se lleva la sesión, para la pantalla de cierre. Mismo criterio que
     `casos.tsx`: dentro de una sesión SÍ se sabe qué falló y por qué. El reloj
     arranca con la ronda y no con el montaje — cargar el banco tarda, y contar
     esa espera como estudio infla el número que el alumno lee. */
  const [aciertos, setAciertos] = React.useState(0);
  const [fallos, setFallos] = React.useState<{ q: string; porque: string }[]>([]);
  const arranque = React.useRef<number | null>(null);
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
        const { ronda: r, recortada: rec } = limitarGratis(barajar(propios), bancoAbierto(datos, "DR_CASOS"));
        setRonda(r);
        setRecortada(rec);
        setIdx(0);
        arranque.current = Date.now();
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
      setAciertos((n) => n + 1);
      setAcerto(true);
      setFase("resuelto");
      return;
    }
    const n = intentos + 1;
    setIntentos(n);
    if (n >= 2) {
      registrarIntento(caso.tema, false, detalle(val));
      setFallos((f) => [...f, {
        q: caso.vineta,
        porque: caso.exp ?? `La respuesta era ${caso.ans}.`,
      }]);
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
      <div className="casos-cargando">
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
          <button
            type="button"
            className="btn btn-line"
            onClick={() =>
              sesion ? (window.location.href = "/entrar") : window.location.reload()
            }
          >
            {sesion ? "Entrar de nuevo" : "Reintentar"}
          </button>
        }
      />
    );
  }

  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Este tema todavía no está disponible"
        description={`${titulo} no tiene casos en tu plan. Busca otro tema en la barra de arriba.`}
        action={<button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>}
      />
    );
  }

  if (fase === "fin") {
    /* LA MISMA PANTALLA DE CIERRE QUE `casos.tsx`, del catálogo: la píldora,
       el «7 de 10 al primer intento» y las tres cifras. Este modo llevaba un
       `EmptyState` con una sola frase, y son la misma sesión contada dos veces
       de forma distinta según por qué puerta entraste. */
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
            {recortada && " El plan gratis entrega cinco por ronda; el resto del banco está en el plan semestral."}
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
                <div className="b"><span>{f.q}</span><p>{f.porque}</p></div>
              </div>
            ))}
          </div>
        )}
        <div className="cierre-acciones">
          <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
          <button type="button" className="btn btn-dark" onClick={() => window.location.reload()}>
            Otra sesión
          </button>
        </div>
      </div>
    );
  }

  const resuelto = fase === "resuelto";
  const avance = Math.round(((idx + (resuelto ? 1 : 0)) / Math.max(ronda.length, 1)) * 100);

  return (
    <div className="narrow">
      <div className="view-head">
        <h2 className="h-lg">{titulo}</h2>
        <p>
          Escribe el fármaco. Tienes dos intentos por caso; el segundo llega con
          una pista.
        </p>
      </div>

      <div className="case-head">
        <span className="pill">Caso {idx + 1} de {ronda.length}</span>
        <div className="case-prog"><i style={{ "--sai-avance": avance } as React.CSSProperties} /></div>
        <span className="tiny">{caso.tema}</span>
      </div>

      {/* La viñeta se remonta con el caso: cada uno es un paciente distinto,
          así que aquí sí entra animada. El campo va FUERA de la clave —lleva
          foco propio y remontarlo tiraría el cursor a media palabra. */}
      {caso.vineta && <div className="vignette" key={idx}>{caso.vineta}</div>}
      <p className="qtext">{caso.q || "¿Qué fármaco corresponde?"}</p>

      {!resuelto && (
        <div className="escribir-campo">
          <input
            ref={campo}
            className="field"
            value={valor}
            placeholder="Escribe el fármaco"
            autoComplete="off"
            aria-label="Escribe el fármaco"
            onChange={(e) => { setValor(e.target.value); setAbierto(true); setAviso(null); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); comprobar(); }
              else if (e.key === "Escape") setAbierto(false);
            }}
          />
          {opciones.length > 0 && (
            <Sugerencias opciones={opciones} onElegir={(n) => { setValor(n); setAbierto(false); comprobar(n); }} />
          )}
        </div>
      )}

      {/* La explicación usa el mismo acordeón que los casos con opciones: se
          abre creciendo, sin saltos y sin medir nada en JavaScript. */}
      <div className={`explain${resuelto ? " open" : ""}`}>
        <div>
          <div className="explain-in">
            <h3 className="h-sm">{acerto ? "Correcto" : "La respuesta era"}</h3>
            <p><strong>{caso.ans}</strong>{caso.exp ? `. ${caso.exp}` : ""}</p>
          </div>
        </div>
      </div>

      <div className="case-foot">
        <span className="tiny">
          {resuelto
            ? acerto ? "Correcto." : `Era ${caso.ans}.`
            : aviso ?? "Escribe el fármaco y comprueba."}
        </span>
        {resuelto ? (
          <>
            <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
            <button type="button" className="btn btn-dark" onClick={siguiente}>
              {idx >= ronda.length - 1 ? "Terminar" : "Siguiente caso"}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
            <button type="button" className="btn btn-dark" onClick={() => comprobar()}
                    disabled={valor.trim().length < 3}>
              Comprobar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
