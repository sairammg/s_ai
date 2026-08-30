"use client";

import * as React from "react";
import { Mes, HOJA_MES } from "@/components/app/mes";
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
    // bien: se mostraban días y horas. Ahora que la cifra baja hasta el minuto,
    // las DOS pantallas pintan la misma cuenta a la vez, y con relojes distintos
    // podían enseñar minutos distintos en la misma ventana. No hay reloj común
    // —eso sería maquinaria para un número que solo tiene que coincidir consigo
    // mismo— pero igualar el paso deja el desacuerdo en diez segundos.
    const t = setInterval(leer, 10_000);
    return () => clearInterval(t);
  }, []);

  const tramos = tramosDeCuenta(r);
  const hoy = claveDia();
  const topicos = TEMARIO[materia].topicos;
  const estados = topicos.map((t) => ({ t, e: estadoDe(progreso, t) }));
  const dominados = estados.filter((x) => x.e.dominado).length;
  const avance = topicos.length ? (dominados / topicos.length) * 100 : 0;

  return (
    <aside className="sai-panel" aria-label="Tu avance">
      <style dangerouslySetInnerHTML={{ __html: HOJA_MES + HOJA }} />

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
            El círculo no se palomea a mano: se llena solo cuando el dominio
            real lo dice. Una casilla que el alumno marca es una promesa que se
            hace a sí mismo; el dominio es lo que de verdad contestó. */}
        <ul className="sai-panel-temas">
          {estados.map(({ t, e }) => (
            <li key={t.titulo} className="sai-panel-tema" data-dominado={e.dominado ? "si" : undefined}>
              <span className="sai-panel-marca" aria-hidden />
              <span className="sai-panel-tema-nombre">{t.titulo}</span>
              <span className="sai-panel-tema-dato">
                {e.pct == null ? "—" : `${e.pct} %`}
              </span>
            </li>
          ))}
        </ul>

        <p className="sai-panel-nota">
          Dominado es {UMBRAL} % o más con al menos {MINIMO_INTENTOS} intentos.
          Con menos no hay dominio, hay ruido.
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
const HOJA = `
.sai-panel { font-family: var(--sai-tipo-familia); }

/* Los bloques se separan por AIRE y un filo, como en Cuenta y en el
   calendario. Nada de tarjetas: en 260 px, cuatro cajas apiladas son cuatro
   marcos comiéndose el ancho que necesita el contenido. */
.sai-panel-bloque + .sai-panel-bloque {
  margin-top: var(--sai-espacio-5);
  padding-top: var(--sai-espacio-5);
  border-top: 1px solid var(--sai-color-filo);
}

.sai-panel-mes-nombre {
  margin-top: var(--sai-espacio-1);
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}

/* ── La cuenta regresiva ─────────────────────────────────────────────────
   EL ÚNICO BLOQUE CON RELLENO DE TODA LA COLUMNA, y por eso funciona: si
   todos tuvieran fondo, ninguno destacaría. Va en la banda verde de Zuno, que
   es fija en los dos modos —el mismo par de tokens que la ruleta— con su texto
   medido a 12.84:1. */
.sai-panel-cuenta {
  margin-top: var(--sai-espacio-4);
  padding: var(--sai-espacio-4);
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-banda);
}
.sai-panel-cuenta-rotulo {
  font-size: var(--sai-tipo-eyebrow);
  letter-spacing: var(--sai-tipo-interletra-eyebrow);
  text-transform: uppercase;
  color: color-mix(in srgb, var(--sai-color-sobre-banda) 70%, transparent);
}
.sai-panel-cuenta-cifra {
  margin-top: var(--sai-espacio-2);
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-sobre-banda);
}
.sai-panel-cuenta-pie {
  margin-top: var(--sai-espacio-2);
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: color-mix(in srgb, var(--sai-color-sobre-banda) 70%, transparent);
}

/* ── La leyenda del mes ──────────────────────────────────────────────────── */
.sai-panel-leyenda {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sai-espacio-3);
  margin-top: var(--sai-espacio-3);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}
.sai-panel-leyenda span { display: inline-flex; align-items: center; gap: 5px; }
.sai-panel-muestra { width: 9px; height: 9px; border-radius: 999px; }
.sai-panel-muestra[data-tipo="hoy"] { background: var(--sai-color-tinta); }
.sai-panel-muestra[data-tipo="punto"] { width: 4px; height: 4px; background: var(--sai-color-azul-600); }
.sai-panel-muestra[data-tipo="parcial"] { box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600); }

/* ── Temas dominados ─────────────────────────────────────────────────────── */
.sai-panel-titulo {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sai-espacio-2);
}
.sai-panel-fraccion {
  font-size: var(--sai-tipo-cuerpo);
  font-weight: var(--sai-tipo-peso-titulo);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}

.sai-panel-barra {
  height: 4px;
  margin-top: var(--sai-espacio-3);
  border-radius: 999px;
  background: var(--sai-color-relleno);
  overflow: hidden;
}
.sai-panel-barra > span {
  display: block;
  height: 100%;
  background: var(--sai-color-tinta);
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

/* ── La lista ────────────────────────────────────────────────────────────── */
.sai-panel-temas {
  margin: var(--sai-espacio-4) 0 0;
  padding: 0;
  list-style: none;
}
.sai-panel-tema {
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--sai-espacio-2);
  padding: var(--sai-espacio-2) 0;
}
.sai-panel-tema + .sai-panel-tema { border-top: 1px solid var(--sai-color-filo); }

/* El círculo se llena solo, con el dominio real. No es una casilla que se
   palomea: una casilla es una promesa que el alumno se hace a sí mismo, y el
   dominio es lo que de verdad contestó. */
.sai-panel-marca {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px var(--sai-color-borde);
}
.sai-panel-tema[data-dominado="si"] .sai-panel-marca {
  background: var(--sai-color-tinta);
  box-shadow: none;
}

.sai-panel-tema-nombre {
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}
.sai-panel-tema[data-dominado="si"] .sai-panel-tema-nombre { color: var(--sai-color-tinta); }

.sai-panel-tema-dato {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

.sai-panel-nota {
  margin: var(--sai-espacio-4) 0 0;
  max-width: none;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado-claro);
}

@media (prefers-reduced-motion: reduce) {
  .sai-panel-barra > span { transition: none; }
}
`;
