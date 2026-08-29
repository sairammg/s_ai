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
import { AVISO_PROGRESO, leerDias } from "@/lib/progreso";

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

export function Agenda() {
  const [dias, setDias] = React.useState<Actividad>({});
  const [ancla, setAncla] = React.useState(() => new Date());

  React.useEffect(() => {
    const refrescar = () => setDias({ ...leerDias() });
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  const hoy = claveDia();
  const semanas = React.useMemo(() => semanasDelMes(ancla), [ancla]);
  const faltan = diasParaParcial();
  const seguidos = racha(dias);

  const practicados = semanas
    .flat()
    .filter((c): c is string => !!c && (dias[c]?.intentos ?? 0) > 0).length;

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
        LA REJILLA NO SE LE LEE AL LECTOR DE PANTALLA.
        Son treinta y cinco números sueltos —«1, 2, 3, 4…»— cuya información
        real es si hubo práctica ese día, y eso no cabe en el número. La
        cuadrícula va oculta y debajo se escribe en palabras lo que dice.
      */}
      <div className="sai-agenda-rejilla" aria-hidden>
        {DIAS.map((d, i) => (
          <span key={i} className="sai-agenda-inicial">{d}</span>
        ))}

        {semanas.flat().map((clave, i) => {
          if (!clave) return <span key={`v${i}`} className="sai-agenda-hueco" />;
          const practico = (dias[clave]?.intentos ?? 0) > 0;
          const esHoy = clave === hoy;
          const esParcial = clave === FECHA_PARCIAL;
          return (
            <span
              key={clave}
              className="sai-agenda-dia"
              data-hoy={esHoy ? "si" : undefined}
              data-parcial={esParcial ? "si" : undefined}
            >
              <span className="sai-agenda-num">{Number(clave.slice(-2))}</span>
              {/* El punto va DEBAJO del número y no detrás: en el círculo de
                  hoy, un relleno detrás del número lo taparía. */}
              <span className="sai-agenda-punto" data-visible={practico ? "si" : undefined} />
            </span>
          );
        })}
      </div>

      <p className="sai-agenda-cuenta">
        {practicados === 0
          ? `Ningún día practicado en ${nombreMes(ancla).toLowerCase()}.`
          : `${practicados} ${practicados === 1 ? "día practicado" : "días practicados"} en ${nombreMes(ancla).toLowerCase()}.`}
      </p>

      <div className="sai-agenda-leyenda">
        <span><span className="sai-agenda-muestra" data-tipo="hoy" aria-hidden /> hoy</span>
        <span><span className="sai-agenda-muestra" data-tipo="punto" aria-hidden /> practicaste</span>
        <span><span className="sai-agenda-muestra" data-tipo="parcial" aria-hidden /> el parcial</span>
      </div>
    </div>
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
.sai-agenda {
  max-width: var(--sai-tipo-medida);
  margin-inline: auto;
  font-family: var(--sai-tipo-familia);
}

.sai-agenda-cabecera { margin-bottom: var(--sai-espacio-6); }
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

.sai-agenda-hueco { aspect-ratio: 1; }

/* El día: número grande y centrado, con sitio debajo para el punto. Nada de
   relleno de fondo — la celda solo se pinta cuando es hoy. */
.sai-agenda-dia {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
}
.sai-agenda-num {
  display: grid;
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
.sai-agenda-muestra[data-tipo="parcial"] { box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600); }

@media (max-width: 480px) {
  .sai-agenda-num { width: 34px; height: 34px; }
}

@media (prefers-reduced-motion: reduce) {
  .sai-agenda-mando { transition: none; }
}
`;
