"use client";

import * as React from "react";
import { calcularDominio, type FilaDominio } from "@/lib/dominio";
import { cargarProgreso, leerProgreso, AVISO_PROGRESO, type Progreso as Registro } from "@/lib/progreso";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";
import { Skeleton } from "@/components/sai";
import { DiagnosticoEnCurso } from "@/components/app/diagnostico-curso";
import { PREGUNTAS, TEMAS, SEGUNDOS_POR_PREGUNTA } from "@/lib/diagnostico";

/**
 * DIAGNÓSTICO · portado de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * ── DÓNDE SE APARTA DEL PROTOTIPO, Y POR QUÉ ──────────────────────────────
 *
 * El prototipo escribe en la tarjeta grande: «Antiarrítmicos, 41%. Es tu tema
 * más débil del bloque Y ARRASTRA A LOS DEMÁS: también fallaste los casos de
 * QT prolongado que dependen de él».
 *
 * Esa segunda mitad no se puede reproducir con datos de verdad: la app guarda
 * `{intentos, aciertos}` POR TEMA, y no hay ninguna relación de dependencia
 * entre temas ni registro de qué reactivo concreto se falló. Escribirla igual
 * sería inventarle al alumno una causa que nadie calculó.
 *
 * Así que la tarjeta dice lo que sí se sabe —el tema más débil, su porcentaje
 * real y cuántos intentos lo sostienen—, que además es la información con la
 * que se decide qué practicar.
 *
 * ── EL REDISEÑO DEL 14 DE OCTUBRE DE 2026 ────────────────────────────────
 *
 * Con la referencia «Crack», como la portada de Practicar: el titular en dos
 * tonos dice el dato («Diagnóstico, / tu tema más débil es X.»), el tema
 * débil va en la tarjeta negra con su acción, una gris enseña los temas en
 * barras, y los resultados son filas con la cifra en un cuadro de degradado
 * —rosa, ámbar o bosque según el estado— y su barra. «Repetir el
 * diagnóstico» y «Cómo se calcula» bajan al panel claro de la derecha, con
 * dos cifras oscuras. Se fue el `hero-soft` en malla pastel.
 */
export function Diagnostico({
  banco,
  filtro,
  onPracticar,
  onPlan,
}: {
  /** El banco de la materia, para el diagnóstico cronometrado. */
  banco: "CASOS" | "CASOS_TEORIA";
  /** El bloque elegido: qué temas y conceptos entran. Sin él, todo. */
  filtro?: { temas: Set<string>; enBloque: (x: { tema: string; concepto?: string }) => boolean };
  onPracticar: (tema?: string) => void;
  onPlan: () => void;
}) {
  /* El diagnóstico CRONOMETRADO vive dentro de esta zona y no en una del riel:
     es lo que alimenta esta pantalla, y separarlos habría dejado el resultado
     en un sitio y la manera de conseguirlo en otro. */
  const [corriendo, setCorriendo] = React.useState(false);

  /* Hasta que el progreso está dentro no se decide qué pantalla es ésta.
     Sin esto, quien lleva diecinueve temas medidos veía un instante la oferta
     de «Hagamos el diagnóstico» —la de quien no ha contestado nada— y encima
     con las cifras grandes. El registro arranca vacío y `filas` con él. */
  const [listo, setListo] = React.useState(false);
  const [registro, setRegistro] = React.useState<Registro>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);

  const cargar = React.useCallback(() => {
    setFallo(null);
    cargarProgreso()
      .then(() => setRegistro(leerProgreso()))
      .catch(() => {})
      .finally(() => setListo(true));
    fetch("/api/contenido")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => setAsesinos(new Set<string>(datos.asesinos ?? [])))
      .catch((e) => setFallo(motivoDeError(e)));
  }, []);

  React.useEffect(() => {
    cargar();
    // El progreso cambia desde otras zonas; sin esto el diagnóstico se queda
    // enseñando el de cuando se montó.
    const alCambiar = () => setRegistro(leerProgreso());
    window.addEventListener(AVISO_PROGRESO, alCambiar);
    return () => window.removeEventListener(AVISO_PROGRESO, alCambiar);
  }, [cargar]);

  /* Solo los temas del bloque: un alumno preparando el segundo parcial no
     necesita ver su dominio de autónomo entre lo urgente. */
  const { filas } = React.useMemo(() => {
    const d = calcularDominio(registro, asesinos);
    return filtro ? { ...d, filas: d.filas.filter((f) => filtro.temas.has(f.tema)) } : d;
  }, [registro, asesinos, filtro]);

  /* La barra crece al entrar, escalonada. En el prototipo lo hace un
     `requestAnimationFrame` con un `setTimeout` por fila; aquí basta con
     pintarla a cero y soltarla en el primer cuadro. */
  const [suelta, setSuelta] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setSuelta(true));
    return () => cancelAnimationFrame(id);
  }, [filas.length]);

  if (corriendo) {
    return (
      <DiagnosticoEnCurso
        banco={banco}
        filtro={filtro?.enBloque}
        /* Salir del diagnóstico devuelve a ESTA pantalla, ya recalculada: el
           `AVISO_PROGRESO` que dispara cada intento la actualizó mientras se
           contestaba. */
        onSalir={() => setCorriendo(false)}
        onPlan={onPlan}
      />
    );
  }

  if (fallo) {
    return (
      <div className="wide">
        <EstadoFallo motivo={fallo} que="tu diagnóstico" onReintentar={cargar} />
      </div>
    );
  }

  if (!listo) {
    return (
      <div className="wide diag-carga">
        <Skeleton /><Skeleton /><Skeleton />
      </div>
    );
  }

  const minutos = Math.round((PREGUNTAS * SEGUNDOS_POR_PREGUNTA) / 60);

  /* Sin nada contestado, esta pantalla no puede enseñar un diagnóstico — pero
     sí puede DARLO, que es mucho mejor respuesta que un estado vacío mandando
     a practicar a ciegas. Las cifras salen de `lib/diagnostico.ts` y no
     escritas a mano: si mañana son 24 preguntas, aquí dirá 24. */
  if (!filas.length) {
    return (
      <div className="sai-diag sai-diag-vacio">
        <div className="sai-diag-principal">
          <div className="view-head">
            <h1 className="sai-dos-tonos">
              <span className="sai-dos-tonos-gris">Diagnóstico,</span>
              <span>todavía sin medir.</span>
            </h1>
            <p>
              Sales con tus temas ordenados por urgencia y el plan de la semana
              ya armado.
            </p>
          </div>

          <div className="sai-diag-destacadas">
            {/* La tarjeta negra con la acción de la pantalla, la única con
                relleno (regla 9). */}
            <div className="sai-tarjeta-noche">
              <span className="sai-tarjeta-noche-k">Hagamos el diagnóstico</span>
              <span className="sai-tarjeta-noche-t">
                {PREGUNTAS} preguntas, unos {minutos} minutos
              </span>
              <span className="sai-tarjeta-noche-sub">
                No se califica: si fallas todo, el plan simplemente empieza más
                abajo. Puedes rehacerlo cuando quieras y el porcentaje se recalcula.
              </span>
              <button type="button" className="btn sai-btn-claro" onClick={() => setCorriendo(true)}>
                Empezar diagnóstico
              </button>
            </div>

            <div className="sai-cifras-oscuras sai-diag-cifras-vacio">
              <div className="sai-cifra-oscura">
                <span className="sai-cifra-oscura-n">{PREGUNTAS}</span>
                <span className="sai-cifra-oscura-k">preguntas</span>
              </div>
              <div className="sai-cifra-oscura">
                <span className="sai-cifra-oscura-n">{minutos}</span>
                <span className="sai-cifra-oscura-k">minutos</span>
              </div>
              <div className="sai-cifra-oscura">
                <span className="sai-cifra-oscura-n">{TEMAS}</span>
                <span className="sai-cifra-oscura-k">temas medidos</span>
              </div>
            </div>
          </div>

          <div className="sai-diag-salida">
            <button type="button" className="btn btn-line" onClick={() => onPracticar()}>
              Ahora no
            </button>
          </div>
        </div>
      </div>
    );
  }

  const debil = filas.reduce((a, b) => (b.pct < a.pct ? b : a));

  /* El dominio general DEL BLOQUE, con la misma ponderación ×1.6 que
     `calcularDominio`. El `general` de ahí mide todos los temas contestados,
     también los de otro parcial, y al lado de esta lista no cuadraría. */
  let suma = 0;
  let peso = 0;
  for (const f of filas) {
    const w = f.asesino ? 1.6 : 1;
    suma += f.aciertos * w;
    peso += f.intentos * w;
  }
  const general = peso ? Math.round((suma / peso) * 100) : null;
  const enAtencion = filas.filter((f) => f.estado === "atencion").length;
  const solidos = filas.filter((f) => f.estado === "solido").length;

  /* Las barras de la tarjeta gris: los temas en el orden de la lista, como
     mucho ocho para que no se monten sobre el texto. El más débil va en tinta. */
  const barras = filas.slice(0, 8);

  return (
    <div className="sai-diag">
      <div className="sai-diag-principal">
        <div className="view-head">
          <h1 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Diagnóstico,</span>
            <span>tu tema más débil es {debil.tema}.</span>
          </h1>
          <p>
            {filas.length} {filas.length === 1 ? "tema medido" : "temas medidos"} con lo
            que llevas contestado.
          </p>
        </div>

        <div className="sai-diag-destacadas">
          {/* LA TARJETA NEGRA: el tema débil y su acción, la primaria de la
              pantalla y la única con relleno (regla 9). */}
          <div className="sai-tarjeta-noche">
            <span className="sai-tarjeta-noche-k">Tu tema más débil</span>
            <span className="sai-tarjeta-noche-t">{debil.tema}</span>
            <span className="sai-tarjeta-noche-sub">
              {debil.pct} %, medido sobre {debil.intentos}{" "}
              {debil.intentos === 1 ? "intento" : "intentos"}
              {debil.asesino ? ". Pesa ×1.6 en el parcial" : ""}.
            </span>
            <button type="button" className="btn sai-btn-claro" onClick={() => onPracticar(debil.tema)}>
              Practicar este tema
            </button>
          </div>

          {/* LA TARJETA GRIS: cómo están los temas, en barras. */}
          <div className="sai-tarjeta-gris">
            <span className="sai-tarjeta-gris-t">Tus temas<br />medidos</span>
            <span className="sai-pildora-borde">
              {solidos} {solidos === 1 ? "sólido" : "sólidos"} de {filas.length}
            </span>
            <span className="sai-barras-mini" aria-hidden="true">
              {barras.map((f) => (
                <span
                  key={f.tema}
                  className="sai-barra-mini"
                  data-hoy={f.tema === debil.tema ? "si" : undefined}
                  style={{ "--sai-alto": f.pct / 100 } as React.CSSProperties}
                />
              ))}
            </span>
          </div>
        </div>

        <div className="sai-diag-cabeza">
          <span className="sai-diag-cifra">{filas.length}<span> {filas.length === 1 ? "tema" : "temas"}</span></span>
          <span className="sai-diag-nota">
            Ordenados por urgencia: primero los que más pesan en el parcial y,
            dentro de ellos, lo más débil.
          </span>
        </div>

        <ul className="sai-diag-filas">
          {filas.map((f) => (
            <FilaTema key={f.tema} fila={f} suelta={suelta} onPracticar={onPracticar} />
          ))}
        </ul>
      </div>

      {/* EL PANEL DE LA DERECHA: las cifras, repetir y cómo se calcula. En el
          teléfono baja debajo de todo. */}
      <aside className="sai-panel-claro sai-diag-panel">
        <div className="sai-cifras-oscuras">
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{general === null ? "—" : `${general}%`}</span>
            <span className="sai-cifra-oscura-k">dominio del bloque</span>
          </div>
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{enAtencion}</span>
            <span className="sai-cifra-oscura-k">bajo 40 %</span>
          </div>
        </div>

        <span className="sai-panel-claro-k">Repetir el diagnóstico</span>
        {/* Este botón MENTÍA: decía «reordena tu plan completo» y abría una
            sesión de práctica normal, porque el diagnóstico cronometrado no
            existía. Ahora abre el diagnóstico, y la frase es cierta —cada
            respuesta mueve el dominio, y el plan se deriva del dominio. */}
        <p className="sai-diag-panel-p">
          {PREGUNTAS} preguntas de {TEMAS} temas, unos {minutos} minutos. Conviene
          rehacerlo cada dos semanas o al cerrar un bloque. Reordena tu plan completo.
        </p>
        {/* Secundario a propósito: la primaria ya es «Practicar este tema», en
            la tarjeta negra. Dos rellenos de acción a la vista es no tener
            ninguno (regla 9). */}
        <button type="button" className="btn btn-line btn-bloque" onClick={() => setCorriendo(true)}>
          Empezar diagnóstico
        </button>

        <span className="sai-panel-claro-k">Cómo se calcula</span>
        <p className="sai-diag-panel-p">
          Cada tema se mide por aciertos sobre intentos. Los temas que más caen
          en el parcial pesan ×1.6 en el dominio general. Bajo 40 % pide
          atención; de 70 % para arriba es sólido.
        </p>
      </aside>
    </div>
  );
}

/** El degradado de cada estado: el color solo lleva la cifra, en blanco. */
const TONO_ESTADO = { atencion: "rosa", repasar: "ambar", solido: "bosque" } as const;
const NOMBRE_ESTADO = { atencion: "pide atención", repasar: "por repasar", solido: "sólido" } as const;

function FilaTema({
  fila, suelta, onPracticar,
}: { fila: FilaDominio; suelta: boolean; onPracticar: (tema: string) => void }) {
  return (
    <li className="sai-diag-fila" data-tono={TONO_ESTADO[fila.estado]}>
      <span className="sai-diag-fila-pct">{fila.pct}%</span>
      <span className="sai-diag-fila-txt">
        <span className="sai-diag-fila-t">{fila.tema}</span>
        <span className="sai-diag-fila-sub">
          {NOMBRE_ESTADO[fila.estado]} · {fila.intentos} {fila.intentos === 1 ? "intento" : "intentos"}
          {fila.asesino ? " · pesa ×1.6" : ""}
        </span>
        {/* La barra crece al entrar: se pinta a cero y se suelta en el primer
            cuadro. El ancho va en variable CSS (regla 1). */}
        <span className="sai-diag-fila-barra" aria-hidden="true">
          <i style={{ "--sai-avance": suelta ? fila.pct : 0 } as React.CSSProperties} />
        </span>
      </span>
      <button type="button" className="btn btn-line btn-sm" onClick={() => onPracticar(fila.tema)}>
        Practicar
      </button>
    </li>
  );
}
