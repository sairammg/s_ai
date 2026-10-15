"use client";

import * as React from "react";
import { ICONOS } from "@/components/app/marco";
import {
  TEMARIO, materiasActivas, temasDelBloque, bloque as datosBloque,
  type Materia, type BloqueId, type Topico,
} from "@/lib/temario";
import { dominio, leerProgreso, leerDias, type Progreso } from "@/lib/progreso";
import { claveDia, racha } from "@/lib/agenda";
import type { Zona } from "@/lib/zonas";

/**
 * LA PORTADA DE PRACTICAR.
 *
 * Sairam, 14 de octubre de 2026, con la referencia «Crack» (Behance 174133993)
 * delante: «quiero ese diseño, más intuitivo, cards de los temas de cada
 * parcial seleccionado». Y después, con un widget de recordatorios: «diséñame
 * también cards así».
 *
 * De «Crack» viene la estructura: el titular en dos tonos, la fecha con su
 * cifra volada, una tarjeta negra con lo que toca y una gris con las barras de
 * la semana, y a la derecha un panel con el saludo, dos cifras oscuras y una
 * lista. Del widget vienen las tarjetas de TEMA: franja de color arriba, hoja
 * clara encima, la lista con palomitas y el botón redondo.
 *
 * Los colores no son los de ninguna de las dos: son los de s.ai lab. La franja
 * usa los degradados oscuros (`--sai-degradado-*`) con letra blanca, la tarjeta
 * negra `--sai-noche`, la gris
 * `--sai-crema-honda`, y la única acción con relleno es el botón de la
 * tarjeta negra (regla 9).
 *
 * Los temas son los del parcial elegido arriba (`temasDelBloque`): cambiar de
 * pestaña en la barra cambia las tarjetas.
 */

type Tema = Topico & { conceptos?: string[] };

/** Los seis degradados de tarjeta (`--sai-degradado-*`); cada tarjeta toma el suyo. */
const TONOS = ["bosque", "cielo", "ambar", "pizarra", "rosa", "oliva"] as const;

/* Las tres metas de la lista de cada tarjeta. Son DATOS, no adorno: cada una
   se palomea con el dominio real del tema. Sin intentos no hay ninguna. */
const METAS = [
  { texto: "Primer intento", hecho: (d: number | null) => d !== null },
  { texto: "Más de la mitad bien", hecho: (d: number | null) => d !== null && d >= 50 },
  { texto: "Dominado (75 % o más)", hecho: (d: number | null) => d !== null && d >= 75 },
];

const MODOS: { zona: Zona; sub: string }[] = [
  { zona: "Diagnóstico", sub: "20 reactivos con tiempo" },
  { zona: "Exámenes Simulacros", sub: "examen completo, como el día" },
  { zona: "Casos", sub: "repaso, contrarreloj y más" },
  { zona: "Juegos", sub: "Farmadle, Caso del día, Memorama" },
  { zona: "Lo fallado", sub: "lo que no te salió" },
];

function intentosDe(progreso: Progreso, temas: string[]): number {
  return temas.reduce((n, t) => n + (progreso[t]?.intentos ?? 0), 0);
}

/** El tema que toca: el más débil de los practicados, o el primero sin tocar. */
function temaQueToca(temas: Tema[], progreso: Progreso): Tema | null {
  let peor: { t: Tema; d: number } | null = null;
  for (const t of temas) {
    const d = dominio(progreso, t.temas);
    if (d !== null && d < 75 && (!peor || d < peor.d)) peor = { t, d };
  }
  if (peor) return peor.t;
  return temas.find((t) => dominio(progreso, t.temas) === null) ?? temas[0] ?? null;
}

function diasHasta(examen: string): number {
  const [a, m, d] = examen.split("-").map(Number);
  const hoy = new Date();
  const cero = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((new Date(a, m - 1, d).getTime() - cero.getTime()) / 86400000);
}

function Palomita({ hecho }: { hecho: boolean }) {
  return hecho ? (
    <svg className="sai-meta-ic" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M6 10.2l2.6 2.6L14 7.4" fill="none" stroke="var(--sai-lienzo)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg className="sai-meta-ic" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function Practicar({
  onElegir,
  onTema,
  materia,
  onMateria,
  bloque,
  nombre,
}: {
  onElegir: (z: Zona) => void;
  /** Practicar un tema: abre Casos con ese tema puesto. */
  onTema: (t: Tema) => void;
  materia: Materia;
  onMateria: (m: Materia) => void;
  bloque: BloqueId;
  nombre?: string | null;
}) {
  /* `leerProgreso` y `leerDias` leen la copia en memoria de `lib/progreso`,
     que en el servidor está vacía. Leerlos en el primer render rompía la
     hidratación: el servidor elegía «Hoy te toca: Medicamento, veneno y
     dosis» y el navegador «Simpaticomiméticos». Así que se leen después de
     montar, y hasta entonces la portada no se pinta. */
  const [listo, setListo] = React.useState(false);
  React.useEffect(() => setListo(true), []);
  const progreso = listo ? leerProgreso() : {};
  const dias = React.useMemo(() => (listo ? leerDias() : {}), [listo]);
  const { listas: temas, proximamente } = React.useMemo(() => temasDelBloque(materia, bloque), [materia, bloque]);
  const datos = datosBloque(bloque);
  const faltan = diasHasta(datos.examen);
  const toca = temaQueToca(temas, progreso);
  const dToca = toca ? dominio(progreso, toca.temas) : null;

  /* La semana: lunes a domingo, y cuántas respuestas hubo cada día. */
  const semana = React.useMemo(() => {
    const hoy = new Date();
    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const f = new Date(lunes);
      f.setDate(lunes.getDate() + i);
      return { letra: "LMMJVSD"[i], n: dias[claveDia(f)]?.intentos ?? 0, hoy: claveDia(f) === claveDia(hoy) };
    });
  }, [dias]);
  const maxSemana = Math.max(1, ...semana.map((d) => d.n));
  const respuestasSemana = semana.reduce((n, d) => n + d.n, 0);
  const diasActivos = semana.filter((d) => d.n > 0).length;

  const general = dominio(progreso, temas.flatMap((t) => t.temas));
  const dominados = temas.filter((t) => (dominio(progreso, t.temas) ?? 0) >= 75).length;

  const hoy = new Date();
  const dia = hoy.toLocaleDateString("es-MX", { weekday: "long" });
  const fecha = `${dia[0].toUpperCase()}${dia.slice(1)}, ${hoy.getDate()}`;

  const ids = materiasActivas();
  const otra = ids[(ids.indexOf(materia) + 1) % ids.length];

  if (!listo) return <div className="sai-portada" aria-busy="true" />;

  return (
    <div className="sai-portada">
      <div className="sai-portada-principal">
        {/* EL TITULAR EN DOS TONOS: lo que preparas en gris, lo que importa en
            tinta. Es la primera cosa que se lee de la pantalla. */}
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">{datos.nombre},</span>
          <span>
            {faltan > 1 ? `faltan ${faltan} días.` : faltan === 1 ? "es mañana." : faltan === 0 ? "es hoy." : "ya pasó."}
          </span>
        </h1>

        {otra !== materia && (
          <button type="button" className="sai-portada-materia" onClick={() => onMateria(otra)}>
            <span className="sai-portada-materia-k">Materia · {TEMARIO[materia].nombre}</span>
            <span>Cambiar a {TEMARIO[otra].nombre}</span>
          </button>
        )}

        <div className="sai-fecha">
          <span>{fecha}</span>
          {/* La cifra volada de la referencia, con dato: días practicados esta
              semana. No es `<sup>`: la regla 4 midió que encoge a 9 px. */}
          <span className="sai-fecha-volada" title="Días que practicaste esta semana">{diasActivos}/7</span>
        </div>

        <div className="sai-destacadas">
          {/* LA TARJETA NEGRA: lo que toca. Su botón es la acción de la
              pantalla, la única con relleno (regla 9): claro sobre noche. */}
          {toca && (
            <div className="sai-tarjeta-noche">
              <span className="sai-tarjeta-noche-k">Hoy te toca</span>
              <span className="sai-tarjeta-noche-t">{toca.titulo}</span>
              <span className="sai-tarjeta-noche-sub">
                {dToca === null ? "Sin practicar todavía" : `${Math.round(dToca)} % de dominio`}
              </span>
              <button type="button" className="btn sai-btn-claro" onClick={() => onTema(toca)}>
                Practicar
              </button>
            </div>
          )}

          {/* LA TARJETA GRIS: la semana en barras. Una barra por día, alta según
              cuántas respuestas hubo; la de hoy en tinta. */}
          <button type="button" className="sai-tarjeta-gris" onClick={() => onElegir("Progreso")}>
            <span className="sai-tarjeta-gris-t">Esta<br />semana</span>
            <span className="sai-pildora-borde">{respuestasSemana} {respuestasSemana === 1 ? "respuesta" : "respuestas"}</span>
            <span className="sai-barras-mini" aria-hidden="true">
              {semana.map((d, i) => (
                <span
                  key={i}
                  className="sai-barra-mini"
                  data-hoy={d.hoy ? "si" : undefined}
                  style={{ "--sai-alto": d.n / maxSemana } as React.CSSProperties}
                />
              ))}
            </span>
          </button>
        </div>

        <div className="sai-seccion-cabeza">
          <span className="sai-cifra-seccion">{temas.length}<span> temas</span></span>
          <span className="sai-seccion-nota">
            {dominados > 0
              ? `Llevas ${dominados} ${dominados === 1 ? "dominado" : "dominados"}. Toca una tarjeta para practicar ese tema.`
              : "Toca una tarjeta para practicar ese tema."}
          </span>
        </div>

        {/* LAS TARJETAS DE TEMA, en estilo widget. */}
        <div className="sai-temas">
          {temas.map((t, i) => {
            const d = dominio(progreso, t.temas);
            const n = intentosDe(progreso, t.temas);
            return (
              <button
                type="button"
                key={t.titulo}
                className="sai-widget"
                data-tono={TONOS[i % TONOS.length]}
                onClick={() => onTema(t)}
              >
                <span className="sai-widget-franja">
                  <span>
                    <span className="sai-widget-k">{t.sub || datos.nombre}</span>
                    <span className="sai-widget-meta">{n} {n === 1 ? "respuesta" : "respuestas"}</span>
                  </span>
                  <span className="sai-widget-pildora">{d === null ? "nuevo" : `${Math.round(d)} %`}</span>
                </span>
                <span className="sai-widget-hoja">
                  <span className="sai-widget-t">{t.titulo}</span>
                  <span className="sai-widget-metas">
                    {METAS.map((m) => {
                      const hecho = m.hecho(d);
                      return (
                        <span key={m.texto} className="sai-meta" data-hecho={hecho ? "si" : undefined}>
                          <Palomita hecho={hecho} />
                          {m.texto}
                        </span>
                      );
                    })}
                  </span>
                  <span className="sai-widget-mas" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {proximamente.length > 0 && (
          <div className="sai-proximos">
            <span className="sai-proximos-k">Próximamente en {datos.nombre.toLowerCase()}</span>
            <ul>
              {proximamente.map((s) => <li key={s.titulo} className="sai-pildora-borde">{s.titulo}</li>)}
            </ul>
          </div>
        )}
      </div>

      {/* EL PANEL DE LA DERECHA: el saludo, dos cifras y las otras formas de
          practicar. En el teléfono baja debajo de todo. */}
      <aside className="sai-panel-claro">
        <p className="sai-saludo">
          <span className="sai-dos-tonos-gris">Hola,</span>
          <span>{nombre?.trim() || "de nuevo"}</span>
        </p>

        <div className="sai-cifras-oscuras">
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{general === null ? "—" : `${Math.round(general)}%`}</span>
            <span className="sai-cifra-oscura-k">dominio</span>
          </div>
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{racha(dias)}</span>
            <span className="sai-cifra-oscura-k">días de racha</span>
          </div>
        </div>

        <span className="sai-panel-claro-k">Otras formas de practicar</span>
        <ul className="sai-lista-filas">
          {MODOS.map((m) => (
            <li key={m.zona}>
              <button type="button" className="sai-lista-fila" onClick={() => onElegir(m.zona)}>
                <span className="sai-lista-fila-ic" aria-hidden="true">{ICONOS[m.zona]({ size: 18 })}</span>
                <span className="sai-lista-fila-txt">
                  <span className="sai-lista-fila-t">{m.zona}</span>
                  <span className="sai-lista-fila-sub">{m.sub}</span>
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
