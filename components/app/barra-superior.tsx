"use client";

import * as React from "react";
import { TEMARIO, BLOQUES, type BloqueId } from "@/lib/temario";
import { materiasActivas, type Materia } from "@/lib/temario";
import { useModo } from "@/components/app/shell";
import { ABRIR_BUSCADOR } from "@/lib/buscador";

/**
 * LA BARRA SUPERIOR · portada de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * ── QUÉ SE PORTÓ Y QUÉ NO ─────────────────────────────────────────────────
 *
 * En el prototipo la barra tiene seis piezas y NINGUNA hace nada: el buscador,
 * tres botones de icono (tema, calendario, notificaciones), la píldora de plan
 * y el avatar. Comprobado en su script — no hay un solo manejador para ellos.
 *
 * Aquí se portan las que se pueden cablear a algo que existe:
 *
 *   · EL BUSCADOR busca de verdad, sobre los temas del temario, y al elegir uno
 *     abre una sesión de casos de ese tema. Es la puerta que se perdió al irse
 *     la zona Temario, así que además tapa ese hueco. `⌘K` lo enfoca.
 *   · EL BOTÓN DE TEMA conmuta el modo nocturno, que ya vivía en Cuenta.
 *   · LA PÍLDORA DE PLAN y EL AVATAR llevan a Cuenta.
 *
 * Y las que NO, con su motivo:
 *
 *   · EL BOTÓN DE CALENDARIO. Su zona se fue con el cambio de navegación; un
 *     icono que no lleva a ninguna parte es peor que su ausencia.
 *   · EL DE NOTIFICACIONES. No hay notificaciones en esta app: ni tabla, ni
 *     ruta, ni nada que las genere.
 */
export function BarraSuperior({
  materia,
  onTema,
  onCuenta,
  plan,
  avisos = 0,
  bloque,
  onBloque,
}: {
  materia: Materia;
  /** Abrir una sesión de casos de ese tema. */
  onTema: (tema: string) => void;
  onCuenta: () => void;
  plan?: string | null;
  /** Cuántos avisos sin leer. `0` apaga el punto. */
  avisos?: number;
  /** El examen que se prepara: las pestañas del centro de la barra. */
  bloque: BloqueId;
  onBloque: (b: BloqueId) => void;
}) {
  const { modo, setModo } = useModo();
  const [texto, setTexto] = React.useState("");
  const [abierto, setAbierto] = React.useState(false);
  const campo = React.useRef<HTMLInputElement>(null);
  const caja = React.useRef<HTMLDivElement>(null);

  /* ⌘K / Ctrl+K enfoca el buscador, como dice su propia tecla dibujada. Sin
     esto el `⌘K` de la derecha es un adorno que miente. */
  React.useEffect(() => {
    function alPulsar(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        campo.current?.focus();
      }
      if (e.key === "Escape") setAbierto(false);
    }
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, []);

  /* Cualquier pantalla puede mandar aquí. Lo usa «Escribir el fármaco», que
     pide tema y se quedó sin su puerta cuando Temario salió del riel. */
  React.useEffect(() => {
    function abrir(e: Event) {
      const q = (e as CustomEvent<string>).detail ?? "";
      if (q) setTexto(q);
      setAbierto(true);
      campo.current?.focus();
      campo.current?.select();
    }
    window.addEventListener(ABRIR_BUSCADOR, abrir);
    return () => window.removeEventListener(ABRIR_BUSCADOR, abrir);
  }, []);

  /* Cerrar al tocar fuera. Sin esto la lista se queda abierta encima del
     contenido y hay que volver al campo para deshacerse de ella. */
  React.useEffect(() => {
    function fuera(e: MouseEvent) {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  /* Se busca en las DOS materias, no solo en la puesta: quien escribe
     «warfarina» no está pensando en si eso era teoría o lab.
     Y se busca sobre los TEMAS DEL BANCO, no sobre el título del tópico, que
     es lo que `Casos` sabe filtrar. El título se enseña al lado para situar. */
  /* SIN ACENTOS A LOS DOS LADOS. «antibio» no encontraba «Antibióticos»
     porque el séptimo carácter es «ó» y no «o» — medido en el navegador. Un
     alumno con prisa escribe sin acentos, y un buscador que exige teclearlos
     bien no es un buscador. */
  const plano = (t: string) =>
    t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const resultados = React.useMemo(() => {
    const q = plano(texto.trim());
    if (q.length < 2) return [];
    const out: { tema: string; donde: string }[] = [];
    for (const id of materiasActivas()) {
      for (const topico of TEMARIO[id].topicos) {
        for (const tema of topico.temas) {
          if (plano(tema).includes(q) || plano(topico.titulo).includes(q)) {
            out.push({ tema, donde: `${TEMARIO[id].nombre} · ${topico.titulo}` });
          }
        }
      }
    }
    /* Sin repetidos: un tema puede colgar de más de un tópico. */
    const vistos = new Set<string>();
    return out.filter((r) => !vistos.has(r.tema) && vistos.add(r.tema)).slice(0, 8);
  }, [texto]);

  return (
    <div className="bar">
      <div className="search" ref={caja}>
        <span className="ic" aria-hidden>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          ref={campo}
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setAbierto(true); }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && resultados[0]) {
              onTema(resultados[0].tema);
              setTexto(""); setAbierto(false); campo.current?.blur();
            }
          }}
          placeholder="Buscar un tema…"
          aria-label="Buscar un tema"
          aria-expanded={abierto && resultados.length > 0}
          role="combobox"
          aria-controls="barra-resultados"
        />
        <span className="kbd" aria-hidden>⌘K</span>

        {abierto && resultados.length > 0 && (
          <div className="search-lista" id="barra-resultados" role="listbox">
            {resultados.map((r) => (
              <button
                type="button"
                key={r.tema}
                role="option"
                aria-selected={false}
                onClick={() => { onTema(r.tema); setTexto(""); setAbierto(false); }}
              >
                <span>{r.tema}</span>
                <span className="tiny">{r.donde}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* LOS APARTADOS POR PARCIAL, EN EL CENTRO DE LA BARRA. Sairam, 11 de
          septiembre de 2026: «rediseña el panel superior… ver ahí los
          apartados por parcial». Es la elección que recorta toda la app, y
          la barra es lo único que se ve en todas las zonas. Cuatro pestañas
          con nombre entero; en el teléfono bajan a su propia fila bajo el
          buscador (ver `.bar-bloques` en armazon.css). Con `aria-pressed`,
          como `Pestanas`: es un grupo de botones, no pestañas ARIA. */}
      <div className="bar-bloques tabs" role="group" aria-label="Examen que preparas">
        {BLOQUES.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-pressed={b.id === bloque}
            className={b.id === bloque ? "on" : undefined}
            onClick={() => onBloque(b.id)}
          >
            {/* «parcial» se apaga en el teléfono: con cuatro columnas de 85 px
                «Segundo parcial» no cabe y los rótulos se montaban. */}
            {b.id === "final" ? "Final" : <>{b.nombre.split(" ")[0]}<span className="bar-bloque-cola"> parcial</span></>}
          </button>
        ))}
      </div>

      <div className="right">
        <button
          type="button"
          className="icon-btn"
          aria-label={modo === "nocturno" ? "Pasar a modo claro" : "Pasar a modo nocturno"}
          aria-pressed={modo === "nocturno"}
          onClick={() => setModo(modo === "nocturno" ? "claro" : "nocturno")}
        >
          {modo === "nocturno" ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9 6.3 6.3M17.7 17.7l1.4 1.4M19.1 4.9 17.7 6.3M6.3 17.7l-1.4 1.4" />
            </svg>
          )}
        </button>

        {/* LA CAMPANA VUELVE. Se había quedado fuera en la migración porque no
            había avisos que enseñar; ahora los hay, y sin ella la pestaña de
            Ajustes no la encuentra nadie. El punto solo aparece con algo sin
            leer, y el número va en la etiqueta y no dibujado: un globo con la
            cifra encima de un icono de 18px no se lee. */}
        <button
          type="button"
          /* Es un `.icon-btn` como el conmutador de tema: mismo 36, mismo radio
             y mismo hover. `.campana` solo aporta el punto. */
          className={`icon-btn campana${avisos ? " con-avisos" : ""}`}
          onClick={onCuenta}
          aria-label={avisos ? `Avisos · ${avisos} sin leer` : "Avisos"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
        </button>

        <button type="button" className="plan-pill" onClick={onCuenta}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="3" y="8" width="18" height="12" rx="2" /><path d="M3 12h18M12 8v12" />
          </svg>
          {plan ?? "Tu plan"}
        </button>

        <button type="button" className="avatar" aria-label="Tu cuenta" onClick={onCuenta} />
      </div>
    </div>
  );
}
