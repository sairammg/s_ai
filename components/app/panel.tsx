"use client";

import * as React from "react";
import { Mes } from "@/components/app/mes";
import {
  FECHA_PARCIAL,
  claveDia,
  nombreMes,
  restanteParaParcial,
  tramosDeCuenta,
  type Actividad,
  type Restante,
} from "@/lib/agenda";
import { AVISO_PROGRESO, leerDias, leerProgreso, type Progreso } from "@/lib/progreso";
import { TEMARIO, type Materia, type Topico } from "@/lib/temario";
import { leerRepasados, alternarRepasado } from "@/lib/repasados";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * LA COLUMNA LATERAL
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Vuelve, y con otro contenido. Sairam la quitó por la mañana —«quita todos,
 * quiero re ordenar todo»— y la pidió de vuelta con la estructura del panel de
 * GineSys que usa para otra materia: cuenta regresiva, el mes, cuántos temas
 * lleva dominados y la lista.
 *
 * Lo que TENÍA antes y ya no está: «empieza por X» con su botón, los juegos y
 * la ayuda. Los juegos viven en la ruleta de Práctica y el Farmadle tiene su
 * atajo en la barra; repetirlos aquí sería una tercera puerta a lo mismo.
 *
 * ── Qué se puede enseñar y qué no ─────────────────────────────────────────
 *
 * GineSys pone la FECHA DE CLASE de cada tema —«04 AGO · Historia clínica»—.
 * Aquí eso no existe: `Topico` tiene parcial, título, subtítulo y temas del
 * banco, y ninguna fecha. Inventarlas sería escribirle a Sairam un calendario
 * de clases que no es el suyo. La lista va sin fechas hasta que alguien las
 * escriba; el resto de los bloques sale de datos reales.
 */

/**
 * Qué cuenta como «dominado».
 *
 * Dos condiciones, y la de los intentos no es negociable: el propio CLAUDE.md
 * dice que hacen falta MÍNIMO CUATRO por tema, porque «con dos respuestas no
 * hay dominio, hay ruido». Un tema con un acierto de un intento saldría al
 * 100 % y encendería la barra sin que nadie lo domine.
 *
 * El 70 % es un criterio, no una medición, y por eso la pantalla lo escribe.
 */
const MINIMO_INTENTOS = 4;
const UMBRAL = 70;

type Estado = { pct: number | null; intentos: number; dominado: boolean };

function estadoDe(progreso: Progreso, t: Topico): Estado {
  let intentos = 0;
  let aciertos = 0;
  for (const tema of t.temas) {
    const d = progreso[tema];
    if (d) { intentos += d.intentos; aciertos += d.aciertos; }
  }
  const pct = intentos ? Math.round((aciertos / intentos) * 100) : null;
  return { pct, intentos, dominado: intentos >= MINIMO_INTENTOS && (pct ?? 0) >= UMBRAL };
}

/** La palomita. Solo el trazo: el círculo lo pinta el botón. */
function Palomita() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
      <path
        d="M5 13l4.5 4.5L19 7"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Panel({
  materia,
  onDia,
}: {
  materia: Materia;
  /**
   * Qué hacer al tocar un día del mes.
   *
   * El panel no agenda: en 260 px no cabe un formulario, y el destino
   * Calendario ya hace eso con el mes entero. Lo que hace es LLEVARTE allí con
   * el día puesto — que es lo que se espera de tocar un día en un sitio donde
   * no hay dónde escribir.
   *
   * Sin esta función el mes se pinta como texto y no como botones. No es un
   * detalle: un botón que no hace nada es una promesa rota, y el lector de
   * pantalla anunciaría treinta y cinco controles inertes.
   */
  onDia?: (clave: string) => void;
}) {
  const [progreso, setProgreso] = React.useState<Progreso>({});
  const [dias, setDias] = React.useState<Actividad>({});
  const [r, setR] = React.useState<Restante | null>(null);
  const [ancla] = React.useState(() => new Date());

  React.useEffect(() => {
    const refrescar = () => {
      setProgreso({ ...leerProgreso() });
      setDias({ ...leerDias() });
    };
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  React.useEffect(() => {
    // Nada de `Date` durante el render: el servidor y el navegador pintarían
    // horas distintas y React repintaría la raíz entera.
    const leer = () => setR(restanteParaParcial(new Date()));
    leer();
    // Diez segundos, igual que la barra de arriba. Antes iba a sesenta y estaba
    // bien a esa escala. La cuenta volvió a días y horas, pero el último día
    // baja a minutos, y ese día
    // las DOS pantallas pintan la misma cuenta a la vez, y con relojes distintos
    // podían enseñar minutos distintos en la misma ventana. No hay reloj común
    // —eso sería maquinaria para un número que solo tiene que coincidir consigo
    // mismo— pero igualar el paso deja el desacuerdo en diez segundos.
    const t = setInterval(leer, 10_000);
    return () => clearInterval(t);
  }, []);

  const tramos = tramosDeCuenta(r);
  /* Lo que el alumno ha palomeado. Se lee al montar y al cambiar de materia:
     cada una lleva su propia lista. */
  const [repasados, setRepasados] = React.useState<Set<string>>(new Set());
  React.useEffect(() => { setRepasados(leerRepasados(materia)); }, [materia]);

  const hoy = claveDia();
  const topicos = TEMARIO[materia].topicos;
  const estados = topicos.map((t) => ({ t, e: estadoDe(progreso, t) }));
  const dominados = estados.filter((x) => x.e.dominado).length;
  const avance = topicos.length ? (dominados / topicos.length) * 100 : 0;

  return (
    <aside className="sai-panel" aria-label="Tu avance">

      {/* ═══ 1 · CUENTA REGRESIVA ═══════════════════════════════════════════
          La tarjeta oscura es el único bloque con relleno de toda la columna, y
          por eso funciona: si todo tuviera fondo, nada destacaría. Va en la
          banda verde de Zuno —fija en los dos modos— con su texto blanco
          medido a 12.84:1. */}
      <section className="sai-panel-bloque">
        <div className="sai-eyebrow">cuenta regresiva</div>
        <div className="sai-panel-mes-nombre">{nombreMes(ancla)}</div>

        <div className="sai-panel-cuenta">
          <div className="sai-panel-cuenta-rotulo">faltan</div>
          <div className="sai-panel-cuenta-cifra">
            {/* El hueco mide lo que va a medir aunque aún no haya dato: así al
                montar no salta. */}
            <span style={{ visibility: r ? undefined : "hidden" }}>
              {r?.pasado
                ? "El parcial ya pasó"
                : `${tramos.fuerte} · ${tramos.fino}`}
            </span>
          </div>
          <div className="sai-panel-cuenta-pie">El parcial es el 11 de septiembre</div>
        </div>
      </section>

      {/* ═══ 2 · EL MES ═════════════════════════════════════════════════════
          De solo lectura: en 260 px no hay sitio para escribir un evento, y el
          destino Calendario ya hace eso con el mes entero. Aquí solo se mira
          dónde estás. */}
      <section className="sai-panel-bloque">
        <Mes
          compacto
          ancla={ancla}
          onDia={onDia}
          marcas={(clave) => ({
            hoy: clave === hoy,
            parcial: clave === FECHA_PARCIAL,
            practico: (dias[clave]?.intentos ?? 0) > 0,
            etiqueta: [
              onDia ? `Abrir el ${Number(clave.slice(-2))} en el calendario` : null,
              clave === FECHA_PARCIAL ? "el parcial" : null,
              (dias[clave]?.intentos ?? 0) > 0 ? "practicaste" : null,
            ].filter(Boolean).join(". ") || undefined,
          })}
        />
        <div className="sai-panel-leyenda">
          <span><span className="sai-panel-muestra" data-tipo="hoy" aria-hidden /> hoy</span>
          <span><span className="sai-panel-muestra" data-tipo="punto" aria-hidden /> practicaste</span>
          <span><span className="sai-panel-muestra" data-tipo="parcial" aria-hidden /> el parcial</span>
        </div>
      </section>

      {/* ═══ 3 · TEMAS DOMINADOS ════════════════════════════════════════════ */}
      <section className="sai-panel-bloque">
        <div className="sai-panel-titulo">
          <span className="sai-eyebrow">temas dominados</span>
          <span className="sai-panel-fraccion">{dominados}/{topicos.length}</span>
        </div>

        <div
          className="sai-panel-barra"
          role="progressbar"
          aria-valuenow={dominados}
          aria-valuemin={0}
          aria-valuemax={topicos.length}
          aria-label={`${dominados} de ${topicos.length} temas dominados`}
        >
          <span style={{ width: `${avance}%` }} />
        </div>

        {/* ═══ 4 · LA LISTA ═══════════════════════════════════════════════

            DOS SEÑALES POR RENGLÓN, Y NO SIGNIFICAN LO MISMO.

            La PALOMITA la pone el alumno: «esto ya lo repasé». La app no puede
            saberlo — se estudia también en el libro, en clase y en la copia de
            alguien— así que se lo pregunta.

            El PORCENTAJE es lo que la app midió, y ese no lo mueve nadie
            palomeando. El pie de la pantalla promete «tu nivel sale de lo que
            resuelves, no de un porcentaje inventado», y una casilla que
            moviera esa cifra convertiría la frase en mentira.

            Verlas juntas sirve justo cuando NO coinciden: «llevo diez vistos y
            la app me reconoce tres» es lo que hay que saber a doce días. */}
        <ul className="sai-panel-temas">
          {estados.map(({ t, e }) => {
            const repasado = repasados.has(t.titulo);
            return (
              <li
                key={t.titulo}
                className="sai-panel-tema"
                data-dominado={e.dominado ? "si" : undefined}
                data-repasado={repasado ? "si" : undefined}
              >
                {/*
                  Un botón de verdad y no un `div` con `onClick`: se llega con
                  el tabulador, responde a Enter y se anuncia con su estado.
                  `aria-pressed` y no `checked` porque no hay formulario que
                  enviar — es un interruptor.
                */}
                <button
                  type="button"
                  className="sai-panel-palomita sai-tocable"
                  aria-pressed={repasado}
                  aria-label={`${t.titulo}: ${repasado ? "repasado" : "sin repasar"}`}
                  onClick={() => setRepasados(alternarRepasado(materia, t.titulo))}
                >
                  <Palomita />
                </button>
                <span className="sai-panel-tema-nombre">{t.titulo}</span>
                <span className="sai-panel-tema-dato">
                  {e.pct == null ? "—" : `${e.pct} %`}
                </span>
              </li>
            );
          })}
        </ul>

        <p className="sai-panel-nota">
          Palomea lo que ya repasaste. El porcentaje es aparte: sale de lo que
          resuelves, y dominado es {UMBRAL} % o más con al menos{" "}
          {MINIMO_INTENTOS} intentos.
        </p>
      </section>
    </aside>
  );
}

/**
 * La hoja de la columna.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
