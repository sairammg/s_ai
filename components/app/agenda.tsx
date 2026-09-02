"use client";

import * as React from "react";
import { TituloSeccion } from "@/components/app/titular";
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
import { Mes } from "@/components/app/mes";
import {
  AVISO_EVENTOS,
  LIMITE_NOMBRE,
  leerEventos,
  ponerEvento,
  editarEvento,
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

export function Agenda({
  materia = "teoria",
  diaInicial,
}: {
  materia?: Materia;
  /** Si vienes de tocar un día en el panel, se abre con ese día puesto. */
  diaInicial?: string | null;
}) {
  const [dias, setDias] = React.useState<Actividad>({});
  const [tocados, setTocados] = React.useState<Set<string>>(new Set());
  const [ancla, setAncla] = React.useState(() => new Date());
  const [mios, setMios] = React.useState<Evento[]>([]);
  const [poniendo, setPoniendo] = React.useState(false);
  /** El id que se está editando, o null si es uno nuevo. */
  const [editando, setEditando] = React.useState<string | null>(null);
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
    // Si estabas editando, tocar otro día CAMBIA LA FECHA de ese evento; no
    // empieza uno nuevo. Borrar lo escrito aquí sería tirar el nombre de algo
    // que ya existe solo por haber querido moverlo de día.
    if (!editando) setNombre("");
    setPoniendo(true);
    // Tras el render: si el formulario estaba cerrado, el campo aún no existe.
    setTimeout(() => campoNombre.current?.focus(), 60);
  }

  /** Abre un evento existente en el formulario. */
  function editarEn(id: string, clave: string, texto: string) {
    setEditando(id);
    setDia(clave);
    setNombre(texto);
    setPoniendo(true);
    setTimeout(() => campoNombre.current?.focus(), 60);
  }

  function cerrarForma() {
    setPoniendo(false);
    setEditando(null);
    setNombre("");
  }

  /**
   * Abrir el día que llega del panel.
   *
   * `diaInicial` cambia de identidad cada vez que se toca un día allí —lleva la
   * clave del día— así que el efecto se dispara una vez por toque. Si el
   * alumno vuelve a tocar el MISMO día, la clave no cambia y esto no corre:
   * es correcto, porque el formulario ya está abierto en ese día.
   */
  React.useEffect(() => {
    if (!diaInicial) return;
    // El mes visible salta al del día elegido: el panel solo enseña el mes en
    // curso, pero si algún día enseñara otro, llegar aquí y no ver el día
    // marcado sería desconcertante.
    setAncla(new Date(Number(diaInicial.slice(0, 4)), Number(diaInicial.slice(5, 7)) - 1, 1));
    setDia(diaInicial);
    setNombre("");
    setEditando(null);
    setPoniendo(true);
    setTimeout(() => campoNombre.current?.focus(), 80);
  }, [diaInicial]);

  function mover(n: number) {
    setAncla((f) => new Date(f.getFullYear(), f.getMonth() + n, 1));
  }

  return (
    <div className="sai-agenda">

      <TituloSeccion
        rotulo="Tu registro"
        titulo="Calendario"
        contexto={
          (faltan > 0
            ? `Faltan ${faltan} ${faltan === 1 ? "día" : "días"} para el parcial.`
            : "El parcial es hoy.") +
          (seguidos > 0
            ? ` Llevas ${seguidos} ${seguidos === 1 ? "día seguido" : "días seguidos"}.`
            : " Todavía no arrancas tu racha.")
        }
      />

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
      <Mes
        ancla={ancla}
        onDia={agendarEn}
        marcas={(clave) => {
          const practico = (dias[clave]?.intentos ?? 0) > 0;
          const esParcial = clave === FECHA_PARCIAL;
          const esMeta = eventos.some((e) => e.tipo === "meta" && e.clave === clave);
          const suyos = mios.filter((e) => e.dia === clave);
          return {
            hoy: clave === hoy,
            parcial: esParcial,
            meta: esMeta,
            mio: suyos.length > 0,
            eligiendo: poniendo && dia === clave,
            practico,
            // El nombre lo dice todo, porque el número solo no dice nada: qué
            // día es, qué hay puesto y qué pasa si lo tocas.
            etiqueta: [
              `Agendar el ${fechaLarga(clave)}`,
              practico ? "practicaste" : null,
              esParcial ? "es el parcial" : null,
              esMeta ? "toca acabar el temario" : null,
              ...suyos.map((e) => e.nombre),
            ].filter(Boolean).join(". "),
          };
        }}
      />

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
              {/* Los tuyos se tocan para editarlos; los dos calculados no,
                  porque no hay nada que cambiarles: sus fechas salen de la del
                  examen y de lo que llevas practicado. */}
              {e.id ? (
                <button
                  type="button"
                  className="sai-agenda-evento-nombre sai-agenda-editar"
                  onClick={() => editarEn(e.id!, e.clave, e.nombre)}
                  aria-label={`Editar «${e.nombre}»`}
                >
                  {e.nombre}
                </button>
              ) : (
                <span className="sai-agenda-evento-nombre">{e.nombre}</span>
              )}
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
            setEditando(null);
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
              if (editando) editarEvento(editando, dia, limpio);
              else ponerEvento(dia, limpio);
              cerrarForma();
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
                {editando ? "Guardar cambios" : "Guardar"}
              </button>
              <button type="button" className="sai-agenda-cancelar" onClick={cerrarForma}>
                Cancelar
              </button>
              {/* Borrar vive también aquí, no solo en el aspa de la lista: si
                  abriste el evento para cambiarlo y lo que querías era
                  quitarlo, tener que cerrar y buscar la ×  es un rodeo. */}
              {editando && (
                <button
                  type="button"
                  className="sai-agenda-borrar"
                  onClick={() => { quitarEvento(editando); cerrarForma(); }}
                >
                  Borrar
                </button>
              )}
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
