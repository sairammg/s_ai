"use client";

import * as React from "react";
import {
  FECHA_PARCIAL,
  claveDia,
  diasParaParcial,
  nombreMes,
  racha,
  semanasDelMes,
  type Actividad,
} from "@/lib/agenda";
import { AVISO_PROGRESO, leerDias, leerProgreso } from "@/lib/progreso";
import { TEMARIO, type Materia } from "@/lib/temario";
import {
  AVISO_EVENTOS,
  LIMITE_NOMBRE,
  leerEventos,
  ponerEvento,
  quitarEvento,
  sincronizarEventos,
  type Evento,
} from "@/lib/eventos";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL CALENDARIO — su propio destino
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Vivía dentro de Progreso, en un recuadro con un rótulo «TUS DÍAS» encima.
 * Ahí competía con el dominio ponderado, el mapa de estudio con IA y las
 * cifras del mes; y era lo único de esa pantalla que se mira TODOS los días,
 * no una vez por semana.
 *
 * ── Qué es un calendario aquí, y qué no ───────────────────────────────────
 *
 * No es una agenda de citas: el alumno no apunta nada. Es el registro de lo
 * que hizo, y la cuenta atrás de lo que le queda. Por eso las dos únicas
 * marcas son el día de hoy y el día del parcial, y lo demás es un punto bajo
 * los días que practicó.
 *
 * ── Por qué el mapa de calor se fue ───────────────────────────────────────
 *
 * El calendario de Progreso pintaba cada día con un azul cuya intensidad subía
 * con los reactivos —cinco se veían distinto de treinta—. Es un dato bonito y
 * casi nadie lo lee: para saber si el 14 fue mejor que el 12 hay que comparar
 * dos grises a ojo. Y a cambio, el mes entero quedaba lleno de rectángulos de
 * color y los dos días que de verdad importan —hoy y el parcial— se perdían
 * entre ellos.
 *
 * Un punto bajo el número dice lo único que se decide mirando: practiqué o no
 * practiqué. La cantidad ya está en Progreso, en cifras, que es donde un
 * número se lee.
 */

/** Las iniciales, empezando en domingo como el calendario del sistema. */
const DIAS = ["D", "L", "M", "M", "J", "V", "S"];

/**
 * Cuántos días se apartan para repasar, y por qué esta regla y no otra.
 *
 * Cubrir el temario y repasarlo no son lo mismo: la primera pasada te enseña
 * el tema y la segunda es la que lo fija. Si el plan llena los días hasta el
 * examen con temas nuevos, el último se estudia la noche antes y no se repasa
 * nunca.
 *
 * La regla es un TERCIO del tiempo que queda, con suelo de tres días y techo
 * de la mitad. El tercio no sale de ninguna medición —es un criterio, y por
 * eso la pantalla lo escribe («dejando 4 días para repasar») en vez de aplicar
 * un número que nadie ve—. El suelo existe porque con dos días no hay repaso
 * que valga; el techo, porque a falta de cuatro días no tiene sentido dedicar
 * tres a repasar lo que aún no has visto.
 */
function repartirDias(faltan: number) {
  if (faltan <= 1) return { temario: faltan, repaso: 0 };
  const tercio = Math.round(faltan / 3);
  const repaso = Math.min(Math.max(tercio, 3), Math.floor(faltan / 2));
  return { temario: faltan - repaso, repaso };
}

/** La fecha de dentro de n días, en la clave del registro. */
function dentroDe(n: number): string {
  const f = new Date();
  f.setDate(f.getDate() + n);
  return claveDia(f);
}

/**
 * La fecha de un evento. En CORTO —«vie, 11 sept»— porque la columna de la
 * lista mide 13ch y el mes escrito entero la parte en dos renglones: la
 * segunda línea empuja el nombre del evento y la lista deja de leerse como
 * una columna alineada.
 */
function fechaCorta(clave: string): string {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d)
    .toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });
}

/** La misma fecha con el mes entero, para cuando va dentro de una frase. */
function fechaLarga(clave: string): string {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d)
    .toLocaleDateString("es-MX", { day: "numeric", month: "long" });
}

export function Agenda({ materia = "teoria" }: { materia?: Materia }) {
  const [dias, setDias] = React.useState<Actividad>({});
  const [tocados, setTocados] = React.useState<Set<string>>(new Set());
  const [ancla, setAncla] = React.useState(() => new Date());
  const [mios, setMios] = React.useState<Evento[]>([]);
  const [poniendo, setPoniendo] = React.useState(false);
  const [dia, setDia] = React.useState("");
  const [nombre, setNombre] = React.useState("");

  React.useEffect(() => {
    const refrescar = () => setMios(leerEventos());
    refrescar();
    window.addEventListener(AVISO_EVENTOS, refrescar);
    // Se manda lo pendiente y se trae lo de la cuenta. Si falla, se queda lo
    // local y no pasa nada visible.
    void sincronizarEventos();
    return () => window.removeEventListener(AVISO_EVENTOS, refrescar);
  }, []);

  React.useEffect(() => {
    const refrescar = () => {
      setDias({ ...leerDias() });
      // Un tema «tocado» es uno con al menos un intento. No se mide dominio
      // aquí: la pregunta que contesta el plan es «¿ya lo viste?», no «¿lo
      // dominas?» — eso vive en Progreso y tiene su propia ponderación.
      const p = leerProgreso();
      setTocados(new Set(Object.keys(p).filter((t) => (p[t]?.intentos ?? 0) > 0)));
    };
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  const hoy = claveDia();
  const semanas = React.useMemo(() => semanasDelMes(ancla), [ancla]);
  const faltan = diasParaParcial();
  const seguidos = racha(dias);

  // ── El plan ──────────────────────────────────────────────────────────────
  const topicos = TEMARIO[materia].topicos;
  const pendientes = topicos.filter((t) => !t.temas.some((x) => tocados.has(x))).length;
  const reparto = repartirDias(Math.max(0, faltan));
  const finTemario = dentroDe(reparto.temario);
  const porDia = reparto.temario > 0 ? Math.ceil(pendientes / reparto.temario) : pendientes;

  /** Los dos hitos que la app sabe fechar. No hay eventos escritos a mano. */
  const eventos = [
    ...(pendientes > 0 && faltan > 1
      ? [{
          clave: finTemario,
          nombre: "Acabar el temario",
          pie: `${pendientes} ${pendientes === 1 ? "tema" : "temas"} por tocar · ${porDia} al día`,
          tipo: "meta" as const,
          id: undefined as string | undefined,
        }]
      : []),
    {
      clave: FECHA_PARCIAL,
      // «El parcial de Farmacología» y no el nombre de la materia: ese ya
      // viene compuesto —«Teoría · Farmacología»— y encajado en la frase
      // quedaba «El parcial de Teoría · Farmacología». Además el examen es
      // uno solo para las dos: teoría y lab no tienen fechas distintas.
      nombre: "El parcial de Farmacología",
      pie: faltan > 0 ? `en ${faltan} ${faltan === 1 ? "día" : "días"}` : "hoy",
      tipo: "parcial" as const,
      id: undefined as string | undefined,
    },
    ...mios.map((e) => ({
      clave: e.dia,
      nombre: e.nombre,
      pie: "",
      tipo: "mio" as const,
      id: e.id,
    })),
  ].sort((a, b) => a.clave.localeCompare(b.clave));

  const practicados = semanas
    .flat()
    .filter((c): c is string => !!c && (dias[c]?.intentos ?? 0) > 0).length;

  /**
   * Agendar tocando un día.
   *
   * No abre un cuadro aparte encima del mes: reusa el formulario que ya vive
   * en la columna de al lado, con el día puesto. Un diálogo flotante sería una
   * segunda forma de hacer lo mismo, y en una pantalla de 320 px de columna
   * taparía justo la lista de lo que ya hay ese día.
   *
   * El foco salta al campo del nombre porque el día ya está contestado: quien
   * tocó el 5 de septiembre no quiere volver a escribir «5 de septiembre».
   */
  const campoNombre = React.useRef<HTMLInputElement>(null);

  function agendarEn(clave: string) {
    setDia(clave);
    setNombre("");
    setPoniendo(true);
    // Tras el render: si el formulario estaba cerrado, el campo aún no existe.
    setTimeout(() => campoNombre.current?.focus(), 60);
  }

  function mover(n: number) {
    setAncla((f) => new Date(f.getFullYear(), f.getMonth() + n, 1));
  }

  return (
    <div className="sai-agenda">
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      <header className="sai-agenda-cabecera">
        <div className="sai-eyebrow">tu registro</div>
        <h1 className="sai-agenda-titulo">Calendario</h1>
        <p className="sai-agenda-entrada">
          {faltan > 0
            ? `Faltan ${faltan} ${faltan === 1 ? "día" : "días"} para el parcial.`
            : "El parcial es hoy."}
          {seguidos > 0
            ? ` Llevas ${seguidos} ${seguidos === 1 ? "día seguido" : "días seguidos"}.`
            : " Todavía no arrancas tu racha."}
        </p>
      </header>

      {/*
        DOS COLUMNAS: el mes a la izquierda, lo que viene a la derecha.

        Apiladas, la pantalla medía 1241 px de alto en una ventana de 749: para
        ver «cuántos días me quedan de temario» había que desplazarse por
        debajo del mes entero. Y a la vez sobraban 816 px a la derecha, en
        blanco. Un calendario es lo que menos sentido tiene consultar a
        scroll — se mira de un vistazo o no se mira.

        Es además la forma de cualquier calendario de escritorio: el mes ocupa
        el sitio y la lista de lo que viene vive al lado.
      */}
      <div className="sai-agenda-cuerpo">
      <div className="sai-agenda-columna">
      {/* El mes y sus mandos. El mes es el titular del bloque: un calendario
          que ya escribe «Agosto de 2026» no necesita otro rótulo encima. */}
      <div className="sai-agenda-mes">
        <h2 className="sai-agenda-mes-nombre">{nombreMes(ancla)}</h2>
        <div className="sai-agenda-mandos">
          <button type="button" className="sai-agenda-mando" onClick={() => mover(-1)} aria-label="Mes anterior">
            <Galon vuelta />
          </button>
          <button type="button" className="sai-agenda-mando" onClick={() => mover(1)} aria-label="Mes siguiente">
            <Galon />
          </button>
        </div>
      </div>

      {/*
        LA REJILLA YA NO ESTÁ OCULTA, PORQUE AHORA SE TOCA.

        Iba `aria-hidden` con un motivo bueno: eran treinta y cinco números
        sueltos —«1, 2, 3, 4…»— cuya información real no cabe en el número, y
        leérselos a alguien uno por uno no es informar, es ruido.

        Al volverlos tocables ese razonamiento se cae solo: un botón no puede
        estar oculto, y además ya no hay nada que ocultar — cada día tiene un
        nombre de verdad («Agendar el 5 de septiembre. Practicaste.») porque
        ahora hace algo. Lo que resolvió el problema no fue esconderlo, fue
        darle una razón de existir.

        Las iniciales D-L-M sí siguen ocultas: esas sí son siete letras sueltas
        y la posición de cada columna ya la dice el propio nombre del día.
      */}
      <div className="sai-agenda-rejilla">
        {DIAS.map((d, i) => (
          <span key={i} className="sai-agenda-inicial" aria-hidden>{d}</span>
        ))}

        {semanas.flat().map((clave, i) => {
          if (!clave) return <span key={`v${i}`} className="sai-agenda-hueco" />;
          const practico = (dias[clave]?.intentos ?? 0) > 0;
          const esHoy = clave === hoy;
          const esParcial = clave === FECHA_PARCIAL;
          const esMeta = eventos.some((e) => e.tipo === "meta" && e.clave === clave);
          const esMio = mios.some((e) => e.dia === clave);
          const suyos = mios.filter((e) => e.dia === clave);
          return (
            <button
              key={clave}
              type="button"
              className="sai-agenda-dia"
              data-hoy={esHoy ? "si" : undefined}
              data-parcial={esParcial ? "si" : undefined}
              data-meta={esMeta ? "si" : undefined}
              data-mio={esMio ? "si" : undefined}
              // Mientras se escribe un evento, el día elegido se señala en el
              // mes: sin eso, el formulario dice «jueves 3» y en la rejilla no
              // se ve dónde cae — y el mes está justo al lado.
              data-eligiendo={poniendo && dia === clave ? "si" : undefined}
              // El nombre lo dice todo, porque el número solo no dice nada:
              // qué día es, qué hay puesto y qué pasa si lo tocas.
              aria-label={[
                `Agendar el ${fechaLarga(clave)}`,
                practico ? "practicaste" : null,
                esParcial ? "es el parcial" : null,
                esMeta ? "toca acabar el temario" : null,
                ...suyos.map((e) => e.nombre),
              ].filter(Boolean).join(". ")}
              onClick={() => agendarEn(clave)}
            >
              <span className="sai-agenda-num">{Number(clave.slice(-2))}</span>
              {/* El punto va DEBAJO del número y no detrás: en el círculo de
                  hoy, un relleno detrás del número lo taparía. */}
              <span className="sai-agenda-punto" data-visible={practico ? "si" : undefined} />
            </button>
          );
        })}
      </div>

      <p className="sai-agenda-cuenta">
        {practicados === 0
          ? `Ningún día practicado en ${nombreMes(ancla).toLowerCase()}.`
          : `${practicados} ${practicados === 1 ? "día practicado" : "días practicados"} en ${nombreMes(ancla).toLowerCase()}.`}
      </p>

      {/* La leyenda explica SOLO lo que no está explicado en otro sitio: el
          círculo de hoy y el punto de haber practicado. Los dos aros —acabar
          el temario y el parcial— ya vienen nombrados en «Lo que viene», con
          una pastilla del mismo color al lado; repetirlos aquí era decir dos
          veces lo mismo en la misma pantalla. */}
      <div className="sai-agenda-leyenda">
        <span><span className="sai-agenda-muestra" data-tipo="hoy" aria-hidden /> hoy</span>
        <span><span className="sai-agenda-muestra" data-tipo="punto" aria-hidden /> practicaste</span>
      </div>

      </div>

      <div className="sai-agenda-lado">
      {/* ═══ LO QUE VIENE ══════════════════════════════════════════════════
          Los eventos van EN LISTA y no solo marcados en la rejilla. Un aro
          alrededor de un número dice «aquí pasa algo» pero no qué: para
          saberlo habría que acordarse de la leyenda, que está al lado pero
          igual hay que cruzarla. La lista lo escribe. */}
      <section className="sai-agenda-bloque">
        <h2 className="sai-agenda-sub">Lo que viene</h2>
        <ul className="sai-agenda-eventos">
          {eventos.map((e) => (
            <li key={e.id ?? e.tipo} className="sai-agenda-evento" data-tipo={e.tipo}>
              <span className="sai-agenda-evento-fecha">{fechaCorta(e.clave)}</span>
              <span className="sai-agenda-evento-nombre">{e.nombre}</span>
              {e.pie && <span className="sai-agenda-evento-pie">{e.pie}</span>}
              {/* Solo se borra lo que puso el alumno. El parcial y la fecha de
                  acabar el temario se CALCULAN: quitarlas no las quitaría,
                  volverían al siguiente render, y un botón que no hace lo que
                  dice es peor que no tener botón. */}
              {e.id && (
                <button
                  type="button"
                  className="sai-agenda-quitar"
                  onClick={() => quitarEvento(e.id!)}
                  aria-label={`Quitar «${e.nombre}»`}
                  title="Quitar"
                >
                  <Aspa />
                </button>
              )}
            </li>
          ))}
        </ul>

        {/*
          AÑADIR. El formulario no está siempre abierto: en una columna de
          320 px, dos campos y un botón desplegados pesan más que la lista que
          los acompaña, y lo que se viene a hacer aquí casi siempre es MIRAR.
        */}
        {!poniendo ? (
          <button type="button" className="sai-agenda-anadir" onClick={() => {
            setPoniendo(true);
            // Arranca en hoy: la mayoría de lo que se apunta es de esta
            // semana, y un campo de fecha en blanco obliga a teclear el año.
            setDia(claveDia());
            setNombre("");
          }}>
            + Añadir un evento
          </button>
        ) : (
          <form
            className="sai-agenda-forma"
            onSubmit={(ev) => {
              ev.preventDefault();
              const limpio = nombre.trim();
              if (!limpio || !dia) return;
              ponerEvento(dia, limpio);
              setNombre("");
              setPoniendo(false);
            }}
          >
            {/*
              EL DÍA NO ES UN CAMPO, ES EL MES DE AL LADO.

              Aquí había un `<input type="date">`, y al tocarlo Chrome abría su
              propio calendario: azul, con su tipografía, sus flechas y sus
              botones «Borrar» y «Hoy» en inglés de sistema. Un segundo
              calendario encima del calendario, con otro aspecto, para elegir
              un día en una pantalla que YA es un mes entero.

              El selector de fecha es la rejilla. Aquí solo se enseña qué día
              está elegido y se dice cómo cambiarlo. Un campo menos que
              rellenar, y ningún widget prestado.
            */}
            <div className="sai-agenda-elegido">
              <span className="sai-agenda-etiqueta">Día</span>
              <strong>{dia ? fechaLarga(dia) : "toca un día en el mes"}</strong>
              <span className="sai-agenda-pista">Toca otro día para cambiarlo.</span>
            </div>
            <label className="sai-agenda-campo">
              <span className="sai-agenda-etiqueta">Qué es</span>
              <input
                ref={campoNombre}
                type="text"
                value={nombre}
                onChange={(ev) => setNombre(ev.target.value)}
                placeholder="Entrega del caso clínico"
                maxLength={LIMITE_NOMBRE}
                autoFocus
                required
              />
            </label>
            <div className="sai-agenda-forma-pie">
              <button type="submit" className="sai-agenda-guardar" disabled={!nombre.trim() || !dia}>
                Guardar
              </button>
              <button type="button" className="sai-agenda-cancelar" onClick={() => setPoniendo(false)}>
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>

      {/* ═══ EL REPARTO ════════════════════════════════════════════════════
          Cuántos de los días que quedan van a temario y cuántos a repaso. La
          barra son los mismos dos números que la frase de abajo, y está para
          que la proporción se vea sin leerla: si el tramo de repaso es una
          rendija, se nota antes de contar.

          El tercio que se aparta NO es una medición, es un criterio — por eso
          la frase lo dice con todas sus letras en vez de aplicarlo callando. */}
      {faltan > 0 && (
        <section className="sai-agenda-bloque">
          <h2 className="sai-agenda-sub">Cómo repartir lo que queda</h2>

          <div
            className="sai-agenda-barra"
            role="img"
            aria-label={`${reparto.temario} de ${faltan} días para cubrir el temario y ${reparto.repaso} para repasar`}
          >
            <span
              className="sai-agenda-tramo"
              data-tramo="temario"
              style={{ flexGrow: reparto.temario }}
            />
            <span
              className="sai-agenda-tramo"
              data-tramo="repaso"
              style={{ flexGrow: reparto.repaso }}
            />
          </div>

          <div className="sai-agenda-reparto">
            <span className="sai-agenda-parte" data-tramo="temario">
              <span className="sai-agenda-parte-num">{reparto.temario}</span>
              <span className="sai-agenda-parte-pie">
                {reparto.temario === 1 ? "día de temario" : "días de temario"}
              </span>
            </span>
            <span className="sai-agenda-parte" data-tramo="repaso">
              <span className="sai-agenda-parte-num">{reparto.repaso}</span>
              <span className="sai-agenda-parte-pie">
                {reparto.repaso === 1 ? "día de repaso" : "días de repaso"}
              </span>
            </span>
          </div>

          <p className="sai-agenda-nota">
            {pendientes === 0
              ? `Ya tocaste los ${topicos.length} temas. Lo que queda es repaso.`
              : `Te faltan ${pendientes} ${pendientes === 1 ? "tema" : "temas"} por tocar: ${porDia} al día para acabar el ${fechaLarga(finTemario)}, dejando ${reparto.repaso} ${reparto.repaso === 1 ? "día" : "días"} para repasar.`}
          </p>
        </section>
      )}
      </div>
      </div>
    </div>
  );
}

/** El aspa de quitar. Pequeña y apagada: es una salida, no una acción. */
function Aspa() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function Galon({ vuelta }: { vuelta?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round"
         style={vuelta ? { transform: "rotate(180deg)" } : undefined}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/**
 * La hoja.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
const HOJA = `
/* No va a la medida de LECTURA: aquí no se lee, se consulta una rejilla. 1000
   es donde el mes cabe cómodo con la columna de al lado sin que el ojo tenga
   que cruzar media pantalla entre una y otra. */
.sai-agenda {
  max-width: 1000px;
  margin-inline: auto;
  font-family: var(--sai-tipo-familia);
}

.sai-agenda-cuerpo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 320px);
  gap: var(--sai-espacio-7);
  align-items: start;
}
.sai-agenda-columna, .sai-agenda-lado { min-width: 0; }

/* En la columna lateral el primer bloque NO lleva filo arriba: ahí no separa
   dos bloques, va pegado al borde superior y se lee como un subrayado suelto.
   El de abajo sí, que es el que de verdad separa. */
.sai-agenda-lado > .sai-agenda-bloque:first-child {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}

.sai-agenda-cabecera { margin-bottom: var(--sai-espacio-5); }
.sai-agenda-titulo {
  margin: var(--sai-espacio-2) 0 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
  color: var(--sai-color-tinta);
}
.sai-agenda .sai-agenda-entrada {
  max-width: none;
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-apagado);
}

/* ── El mes ─────────────────────────────────────────────────────────────── */
.sai-agenda-mes {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sai-espacio-3);
  margin-bottom: var(--sai-espacio-4);
}
.sai-agenda-mes-nombre {
  margin: 0;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}
.sai-agenda-mandos { display: flex; gap: var(--sai-espacio-1); }
/* 44×44 y no 18×20: son los únicos controles de la pantalla y el mínimo
   táctil es 44. */
.sai-agenda-mando {
  display: grid;
  place-items: center;
  width: var(--sai-espacio-tactil);
  height: var(--sai-espacio-tactil);
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  color: var(--sai-color-texto-medio);
  transition: background var(--sai-tiempo-hover) var(--sai-curva), color var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-agenda-mando:hover { background: var(--sai-color-papel); color: var(--sai-color-tinta); }
}
.sai-agenda-mando:active { background: var(--sai-color-relleno); }

/* ── La rejilla ─────────────────────────────────────────────────────────── */
.sai-agenda-rejilla {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: var(--sai-espacio-2);
}

.sai-agenda-inicial {
  display: grid;
  place-items: center;
  padding-bottom: var(--sai-espacio-3);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

/* ALTO FIJO, NO CUADRADO. Con «aspect-ratio: 1» en una columna de 575 px cada
   celda medía 82×82 y el mes entero 858 px de alto: no cabía en la ventana y
   había que desplazarse para ver la última semana de un mes que se consulta
   de un vistazo. Con 52 px de alto el mes mide 340 y se ve entero. */
.sai-agenda-hueco { height: 52px; }

/* El día: número grande y centrado, con sitio debajo para el punto. Nada de
   relleno de fondo — la celda solo se pinta cuando es hoy. */
/* Ahora es un botón: hay que quitarle lo que el navegador le pone y devolverle
   el aspecto de celda. El área tocable es la celda ENTERA —52 px de alto por
   una séptima parte del ancho— y no solo el círculo del número: apuntar a un
   disco de 38 px con el pulgar en un teléfono es pedir puntería. */
.sai-agenda-dia {
  position: relative;
  display: grid;
  place-items: center;
  height: 52px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  -webkit-tap-highlight-color: transparent;
}

/* El círculo se insinúa al pasar por encima: es lo que dice «esto se toca»
   antes de tocarlo. En el día de hoy no cambia nada, que ya está relleno. */
@media (hover: hover) and (pointer: fine) {
  .sai-agenda-dia:hover .sai-agenda-num { background: var(--sai-color-papel); }
  .sai-agenda-dia[data-hoy="si"]:hover .sai-agenda-num { background: var(--sai-color-tinta); }
}
.sai-agenda-dia:active .sai-agenda-num { background: var(--sai-color-relleno); }
.sai-agenda-dia[data-hoy="si"]:active .sai-agenda-num { background: var(--sai-color-tinta); }
.sai-agenda-num {
  display: grid;
  transition: background var(--sai-tiempo-hover) var(--sai-curva);
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  font-size: var(--sai-tipo-cuerpo);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}

/* HOY: círculo relleno, como el día actual del calendario del sistema. Va en
   tinta y no en lima: la lima da 1.25:1 contra blanco y el número encima
   tendría que ser oscuro, con lo que el círculo dejaría de leerse como
   relleno. En tinta, el número invierte a papel y da 10.4:1. */
.sai-agenda-dia[data-hoy="si"] .sai-agenda-num {
  background: var(--sai-color-tinta);
  color: var(--sai-color-papel);
}

/* EL PARCIAL: un aro, no un relleno. Dos rellenos en el mismo mes compiten, y
   el parcial no es un día que hiciste: es uno que viene. */
.sai-agenda-dia[data-parcial="si"] .sai-agenda-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600);
}

/* ACABAR EL TEMARIO: aro, como el parcial, pero en el acento. Los dos son
   fechas que vienen, así que comparten forma; lo que los separa es el color,
   y el acento es el de «esto lo pones tú» frente al terracota del examen, que
   es una fecha que no negocia nadie.

   Aro y no relleno: el relleno ya es hoy, y dos rellenos en el mismo mes
   obligan a mirar dos veces para saber cuál es cuál. */
.sai-agenda-dia[data-meta="si"] .sai-agenda-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-azul-600);
}

/* Un evento propio marca el día con un aro apagado. Va DESPUÉS de los otros
   dos en la hoja para que, si coincide con el parcial o con la meta, gane el
   aro de la fecha del curso: la del alumno la puso él y se acuerda. */
.sai-agenda-dia[data-mio="si"] .sai-agenda-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-borde);
}
.sai-agenda-dia[data-meta="si"][data-mio="si"] .sai-agenda-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-azul-600);
}
.sai-agenda-dia[data-parcial="si"][data-mio="si"] .sai-agenda-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600);
}

/* EL DÍA QUE SE ESTÁ AGENDANDO gana el aro más grueso de todos, y gana a
   cualquier otro: mientras el formulario está abierto, lo único que importa
   saber es dónde va a caer lo que estás escribiendo. */
.sai-agenda-dia[data-eligiendo="si"] .sai-agenda-num {
  box-shadow: inset 0 0 0 2px var(--sai-color-tinta);
}
.sai-agenda-dia[data-hoy="si"][data-eligiendo="si"] .sai-agenda-num {
  background: var(--sai-color-tinta);
  box-shadow: 0 0 0 2px var(--sai-color-superficie), 0 0 0 4px var(--sai-color-tinta);
}

.sai-agenda-punto {
  position: absolute;
  bottom: 2px;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: transparent;
}
.sai-agenda-punto[data-visible="si"] { background: var(--sai-color-azul-600); }
/* Sobre el círculo relleno de hoy, el punto sube a papel para que se vea. */
.sai-agenda-dia[data-hoy="si"] .sai-agenda-punto[data-visible="si"] {
  background: var(--sai-color-azul-100);
}

/* ── El pie ─────────────────────────────────────────────────────────────── */
.sai-agenda .sai-agenda-cuenta {
  max-width: none;
  margin: var(--sai-espacio-5) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}

.sai-agenda-leyenda {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sai-espacio-4);
  margin-top: var(--sai-espacio-2);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}
.sai-agenda-leyenda span { display: inline-flex; align-items: center; gap: 6px; }
.sai-agenda-muestra { width: 10px; height: 10px; border-radius: 999px; }
.sai-agenda-muestra[data-tipo="hoy"] { background: var(--sai-color-tinta); }
.sai-agenda-muestra[data-tipo="punto"] { width: 5px; height: 5px; background: var(--sai-color-azul-600); }

/* ── Los bloques de abajo ───────────────────────────────────────────────── */
/* Separados por un filo y no metidos en tarjetas: es la misma gramática que
   Cuenta y que el panel. */
.sai-agenda-bloque {
  margin-top: var(--sai-espacio-6);
  padding-top: var(--sai-espacio-5);
  border-top: 1px solid var(--sai-color-filo);
}
.sai-agenda-sub {
  margin: 0 0 var(--sai-espacio-4);
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}

/* ── Lo que viene ───────────────────────────────────────────────────────── */
.sai-agenda-eventos { margin: 0; padding: 0; list-style: none; }
/* La fecha en su columna y el nombre en la suya: alineadas, la vista baja por
   los nombres sin tropezar con fechas de distinto largo. */
/* El evento va APILADO —fecha encima, nombre debajo— y no en dos columnas.
   En la columna lateral hay 320 px: con la fecha ocupando 13ch al lado, al
   nombre le quedaban 200 y «El parcial de Farmacología» se partía en tres
   renglones. Apilado es además como lo escribe cualquier lista de eventos. */
.sai-agenda-evento {
  display: grid;
  gap: 2px;
  padding: var(--sai-espacio-3) 0;
}
.sai-agenda-evento + .sai-agenda-evento { border-top: 1px solid var(--sai-color-filo); }
.sai-agenda-evento-fecha {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado);
}
/* La pastilla de color va a la IZQUIERDA del nombre, con el mismo tono que el
   aro de su día en la rejilla: es lo que une la lista con el mes. */
.sai-agenda-evento-nombre {
  position: relative;
  padding-left: var(--sai-espacio-3);
  font-size: var(--sai-tipo-cuerpo);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}
.sai-agenda-evento-nombre::before {
  content: "";
  position: absolute;
  left: 0;
  top: .25em;
  width: 3px;
  height: 1em;
  border-radius: 999px;
}
.sai-agenda-evento[data-tipo="meta"] .sai-agenda-evento-nombre::before { background: var(--sai-color-azul-600); }
.sai-agenda-evento[data-tipo="parcial"] .sai-agenda-evento-nombre::before { background: var(--sai-color-terracota-600); }
/* Los del alumno en apagado: los dos calculados son fechas del curso y los
   suyos son suyos. Distinguirlos por color y no por rótulo evita una etiqueta
   «mío» en cada renglón de una columna de 320 px. */
.sai-agenda-evento[data-tipo="mio"] .sai-agenda-evento-nombre::before { background: var(--sai-color-apagado); }

/* El aspa aparece con el cursor y siempre en táctil, donde no hay cursor que
   la revele. Ocupa su sitio desde el principio: si apareciera al pasar por
   encima, el nombre se movería justo cuando vas a leerlo. */
.sai-agenda-evento { position: relative; padding-right: var(--sai-espacio-6); }
.sai-agenda-quitar {
  position: absolute;
  top: var(--sai-espacio-2);
  right: 0;
  display: grid;
  place-items: center;
  width: var(--sai-espacio-tactil);
  height: var(--sai-espacio-tactil);
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  color: var(--sai-color-apagado-claro);
  opacity: 1;
  transition: color var(--sai-tiempo-hover) var(--sai-curva), background var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-agenda-quitar { opacity: 0; }
  .sai-agenda-evento:hover .sai-agenda-quitar,
  .sai-agenda-quitar:focus-visible { opacity: 1; }
  .sai-agenda-quitar:hover { background: var(--sai-color-papel); color: var(--sai-color-tinta); }
}

/* ── Añadir ─────────────────────────────────────────────────────────────── */
.sai-agenda-anadir {
  margin-top: var(--sai-espacio-3);
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-3);
  margin-left: calc(var(--sai-espacio-3) * -1);
  border: 0;
  border-radius: var(--sai-radio-fila);
  background: transparent;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-texto-medio);
  transition: background var(--sai-tiempo-hover) var(--sai-curva), color var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-agenda-anadir:hover { background: var(--sai-color-papel); color: var(--sai-color-tinta); }
}

.sai-agenda-forma {
  display: grid;
  gap: var(--sai-espacio-3);
  margin-top: var(--sai-espacio-4);
  padding-top: var(--sai-espacio-4);
  border-top: 1px solid var(--sai-color-filo);
}
.sai-agenda-campo { display: grid; gap: 6px; }

/* El día elegido, en texto. No es un control: se cambia tocando el mes. */
.sai-agenda-elegido { display: grid; gap: 2px; }
.sai-agenda-elegido strong {
  font-size: var(--sai-tipo-cuerpo);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}
.sai-agenda-pista {
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}
.sai-agenda-etiqueta {
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-agenda-forma input {
  box-sizing: border-box;
  width: 100%;
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-3);
  border: 1px solid var(--sai-color-filo);
  border-radius: var(--sai-radio-fila);
  background: var(--sai-color-superficie);
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo);
  color: var(--sai-color-tinta);
}
/* El foco lleva el acento SÓLIDO: la 1.4.11 pide 3:1 para el indicador y un
   borde translúcido sobre campo blanco no llega. */
.sai-agenda-forma input:focus-visible {
  border-color: var(--sai-color-azul-600);
  box-shadow: var(--sai-sombra-foco);
  outline: none;
}

.sai-agenda-forma-pie { display: flex; gap: var(--sai-espacio-2); }
.sai-agenda-guardar {
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-4);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
.sai-agenda-guardar:disabled { opacity: .5; cursor: default; }
.sai-agenda-cancelar {
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-3);
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-texto-medio);
}
.sai-agenda-evento-pie {
  padding-left: var(--sai-espacio-3);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}

/* ── El reparto ─────────────────────────────────────────────────────────── */
.sai-agenda-barra {
  display: flex;
  gap: 3px;
  height: 8px;
  margin-bottom: var(--sai-espacio-4);
}
.sai-agenda-tramo { border-radius: 999px; min-width: 3px; }
.sai-agenda-tramo[data-tramo="temario"] { background: var(--sai-color-tinta); }
/* El repaso en relleno y no en acento: el acento ya es el hito de acabar el
   temario, y usarlo aquí para otra cosa lo gasta. */
.sai-agenda-tramo[data-tramo="repaso"] { background: var(--sai-color-relleno); box-shadow: inset 0 0 0 1px var(--sai-color-filo); }

.sai-agenda-reparto { display: flex; gap: var(--sai-espacio-6); }
.sai-agenda-parte { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.sai-agenda-parte-num {
  font-size: var(--sai-tipo-dato);
  font-weight: 300;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-agenda-parte-pie {
  flex-basis: 100%;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

.sai-agenda .sai-agenda-nota {
  max-width: none;
  margin: var(--sai-espacio-4) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

/* Por debajo de 900 no caben dos columnas sin dejar el mes en 300 px: se
   apilan, y el primer bloque del lado recupera su filo porque ahí sí separa. */
@media (max-width: 900px) {
  .sai-agenda-cuerpo { grid-template-columns: 1fr; gap: 0; }
  .sai-agenda-lado > .sai-agenda-bloque:first-child {
    margin-top: var(--sai-espacio-6);
    padding-top: var(--sai-espacio-5);
    border-top: 1px solid var(--sai-color-filo);
  }
}

@media (max-width: 480px) {
  .sai-agenda-num { width: 34px; height: 34px; }
  .sai-agenda-dia, .sai-agenda-hueco { height: 46px; }
}

@media (prefers-reduced-motion: reduce) {
  .sai-agenda-mando, .sai-agenda-num { transition: none; }
}
`;
