import type { CSSProperties } from "react";
import "./preview.css";

/**
 * PROTOTIPO AISLADO · dirección B «Clínica» — Fase 0.
 *
 * No toca producción: datos falsos, sin Supabase, sin `/api/contenido`, y todo
 * el CSS colgado de `.dp`, cuyos tokens sombrean a los globales solo aquí.
 * Ninguna pantalla real importa nada de esta carpeta.
 *
 * La ruta es `/diseno/preview` y no `_diseno/preview`: en el App Router una
 * carpeta que empieza por guion bajo es privada y no genera ruta, así que
 * `_diseno` no se podría abrir en el navegador.
 *
 * FASE 5: se queda como kit interno, detrás del mismo candado de sesión que
 * `/app` — el candado vive en el `layout` de al lado. Vale más vivo que
 * borrado: es el único sitio donde se ven todos los componentes base juntos,
 * con sus estados, sin tener que llegar a la pantalla que casualmente usa cada
 * uno.
 */

export const metadata = { title: "s.ai lab · prototipo de diseño" };

/* ── Datos falsos ───────────────────────────────────────────────────────── */

const TEMAS = [
  { nombre: "Generalidades y farmacocinética", parcial: "1.er parcial", peso: "×1.6", dominio: 0.44 },
  { nombre: "Sistema autónomo", parcial: "1.er parcial", peso: "×1.6", dominio: null },
  { nombre: "Sistema nervioso central", parcial: "1.er parcial", peso: null, dominio: 0.72 },
  { nombre: "Dolor e inflamación", parcial: "2.º parcial", peso: null, dominio: 0.31 },
  { nombre: "Diuréticos", parcial: "2.º parcial", peso: null, dominio: 0.58 },
  { nombre: "Cardiovascular", parcial: "2.º parcial", peso: "×1.6", dominio: 0.5 },
  { nombre: "Sangre y hemostasia", parcial: "2.º parcial", peso: "×1.6", dominio: null },
];

const ZONAS = ["Temario", "Práctica", "Juegos", "Tutor", "Flashcards", "Calendario", "Progreso"];
const MOVIL = ["Temario", "Práctica", "Tutor", "Progreso", "Más"];

/* ── Glifos ─────────────────────────────────────────────────────────────── */

function Glifo({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TRAZOS: Record<string, string> = {
  Temario: "M3 5h14M3 10h14M3 15h9",
  Práctica: "M10 2.5a7.5 7.5 0 100 15 7.5 7.5 0 000-15zm0 4.5a3 3 0 100 6 3 3 0 000-6z",
  Juegos: "M3.5 6.5h13v7h-13zM7 10h.01M13 10h.01",
  Tutor: "M3.5 5.5h13v8h-7l-3.5 3v-3h-2.5z",
  Flashcards: "M6 3.5h10.5v10.5M3.5 6.5h10v10h-10z",
  Calendario: "M3.5 5.5h13v11h-13zM3.5 9h13M7 3.5v3M13 3.5v3",
  Progreso: "M3.5 15.5l4-5 3 2.5 6-8",
  Cuenta: "M10 10a3.25 3.25 0 100-6.5A3.25 3.25 0 0010 10zM4 17a6 6 0 0112 0",
  Más: "M4 10h.01M10 10h.01M16 10h.01",
  Buscar: "M9 15.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM14 14l3.5 3.5",
};

/* ── Piezas ─────────────────────────────────────────────────────────────── */

function Titular({ eyebrow, titulo, contexto }: { eyebrow: string; titulo: string; contexto: string }) {
  return (
    <header className="dp-titular">
      <p className="dp-eyebrow">{eyebrow}</p>
      <h1 className="dp-display">{titulo}</h1>
      <p className="dp-cuerpo">{contexto}</p>
    </header>
  );
}

function FilaTema({ tema }: { tema: (typeof TEMAS)[number] }) {
  const sinDatos = tema.dominio === null;
  return (
    <button type="button" className="dp-tema" data-sin-datos={sinDatos ? "si" : undefined}>
      <span className="dp-tema-nombre">
        <span className="dp-titulo-s">{tema.nombre}</span>
        <span className="dp-tema-meta">
          <span className="dp-cuerpo-s dp-tenue">{tema.parcial}</span>
          {tema.peso && (
            <span className="dp-chip" data-tipo="informativa">
              preguntable {tema.peso}
            </span>
          )}
        </span>
      </span>
      <span className="dp-tema-dominio">
        <span className="dp-cuerpo-s dp-tenue">{sinDatos ? "sin practicar" : `${Math.round(tema.dominio! * 100)} %`}</span>
        {/* Único `style` permitido: un valor realmente dinámico, y como variable
            CSS — nunca como declaración literal. */}
        <span className="dp-barra" style={{ "--dominio": tema.dominio ?? 0 } as CSSProperties} />
      </span>
    </button>
  );
}

/* ── Pantalla ───────────────────────────────────────────────────────────── */

function PantallaTemario() {
  return (
    <div className="dp-armazon">
      <aside className="dp-riel">
        <span className="dp-riel-marca">s.ai</span>
        <nav aria-label="Secciones">
          {ZONAS.map((z) => (
            <button
              key={z}
              type="button"
              className="dp-riel-destino"
              aria-current={z === "Temario" ? "page" : undefined}
              title={z}
            >
              <Glifo d={TRAZOS[z]} />
              <span className="dp-riel-etiqueta">{z}</span>
            </button>
          ))}
        </nav>
        <div className="dp-riel-fondo">
          <button type="button" className="dp-riel-destino" title="Cuenta y ajustes">
            <Glifo d={TRAZOS.Cuenta} />
            <span className="dp-riel-etiqueta">Cuenta</span>
          </button>
        </div>
      </aside>

      <div className="dp-cuerpo">
        {/* «Teoría» aparecía dos veces: como rótulo y en el segmentado. Se queda
            en el segmentado, que es donde además se puede cambiar. */}
        <div className="dp-barra-sup">
          <span className="dp-cuerpo dp-tinta">Farmacología</span>
          <div className="dp-segmentado" role="group" aria-label="Materia">
            <button type="button" aria-pressed="true">Teoría</button>
            <button type="button" aria-pressed="false">Lab</button>
          </div>
          <span className="dp-crece" />
          <button type="button" className="dp-boton dp-oculto-movil" data-variante="secundaria" data-tamano="chico">
            Farmadle
          </button>
          <button type="button" className="dp-boton" data-variante="primaria" data-tamano="chico">
            Iniciar foco
          </button>
        </div>

        <main className="dp-main">
          <div>
            <Titular
              eyebrow="Temario"
              titulo="18 temas, 7 sin practicar"
              contexto="Empieza por los que pesan ×1.6: son los que más caen en el parcial."
            />

            <div className="dp-tarjeta">
              <div className="dp-campo">
                <Glifo d={TRAZOS.Buscar} />
                <input type="search" placeholder="Buscar un tema" aria-label="Buscar un tema" />
                <span className="dp-cuerpo-s dp-tenue">18 de 18</span>
              </div>

              <hr className="dp-sep" />

              {TEMAS.map((t) => (
                <FilaTema key={t.nombre} tema={t} />
              ))}
            </div>
          </div>

          <aside aria-label="Tu avance">
            <div className="dp-cuenta">
              <p className="dp-eyebrow">Cuenta regresiva</p>
              <p className="dp-dato-fila">
                <span className="dp-dato">9</span>
                <span className="dp-dato-unidad">días · 15 h</span>
              </p>
              <p className="dp-cuerpo-s">El parcial es el 11 de septiembre</p>
            </div>

            <div className="dp-tile dp-arriba">
              <p className="dp-eyebrow">Resueltos</p>
              {/* Cifra y píldora comparten línea base. */}
              <p className="dp-dato-fila">
                <span className="dp-dato">44</span>
                <span className="dp-chip" data-tipo="informativa">61 % de acierto</span>
              </p>
              <p className="dp-cuerpo-s dp-tenue">27 correctos</p>
            </div>

            <div className="dp-tile dp-arriba">
              <p className="dp-eyebrow">Foco rojo</p>
              <p className="dp-dato-fila">
                <span className="dp-dato">3</span>
                <span className="dp-chip" data-tipo="atencion">hay que verlos</span>
              </p>
              <p className="dp-cuerpo-s dp-tenue">por debajo del 50 %</p>
            </div>
          </aside>
        </main>
      </div>

      <nav className="dp-movil" aria-label="Secciones">
        {MOVIL.map((z) => (
          <button key={z} type="button" aria-current={z === "Temario" ? "page" : undefined}>
            <Glifo d={TRAZOS[z] ?? TRAZOS.Más} />
            <span>{z}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ── Kit ────────────────────────────────────────────────────────────────── */

const COLORES = [
  ["--sai-papel", "#FFFFFF", "fondo de tarjeta"],
  ["--sai-superficie", "#F4F5F7", "marco de la app"],
  ["--sai-relleno", "#EAEDF1", "control y fila"],
  ["--sai-texto", "#14181D", "17.82 sobre papel"],
  ["--sai-texto-suave", "#3C444D", "9.88 sobre papel"],
  ["--sai-texto-tenue", "#586069", "6.38 sobre papel"],
  ["--sai-accion", "#51702E", "5.64 · texto y trazo"],
  ["--sai-accion-fuerte", "#3C571D", "8.22 sobre papel"],
  ["--sai-accion-relleno", "#D2F0A3", "solo relleno · 1.25"],
  ["--sai-atencion", "#A93F29", "6.12 sobre papel"],
];

function Kit() {
  return (
    <div className="dp-kit">
      <Titular
        eyebrow="Fase 0 · prototipo"
        titulo="Kit de componentes"
        contexto="Dirección B «Clínica». Los ratios están calculados, no estimados."
      />

      <section>
        <h2 className="dp-titulo">Color</h2>
        <div className="dp-rejilla">
          {COLORES.map(([token, valor, nota]) => (
            <div key={token} className="dp-muestra">
              <div className="dp-muestra-color" style={{ "--muestra": valor } as CSSProperties} />
              <div className="dp-muestra-pie">
                <p className="dp-cuerpo-s dp-tinta">{token}</p>
                <p className="dp-cuerpo-s dp-tenue">{valor} · {nota}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="dp-titulo">Tipografía</h2>
        <p className="dp-display-l">Display L · 56 / 300</p>
        <p className="dp-display">Display · 40 / 400</p>
        <p className="dp-titulo">Título · 24 / 500</p>
        <p className="dp-titulo-s">Título S · 20 / 500</p>
        <p className="dp-cuerpo">Cuerpo · 16 / 400 — el tamaño de lectura por defecto sube de 13 a 16 px.</p>
        <p className="dp-cuerpo-s">Cuerpo S · 14 / 400 — metadatos y notas al pie.</p>
        <p className="dp-eyebrow">Eyebrow · 12 / 500 · +0.08em</p>
      </section>

      <section>
        <h2 className="dp-titulo">Botón</h2>
        <div className="dp-fila">
          <button type="button" className="dp-boton" data-variante="primaria">Empezar a practicar</button>
          <button type="button" className="dp-boton" data-variante="secundaria">Opción múltiple</button>
          <button type="button" className="dp-boton" data-variante="fantasma">Ver todo</button>
          <button type="button" className="dp-boton" data-variante="icono" aria-label="Ajustes">
            <Glifo d={TRAZOS.Cuenta} />
          </button>
          <button type="button" className="dp-boton" data-variante="primaria" disabled>Deshabilitado</button>
        </div>
      </section>

      <section>
        <h2 className="dp-titulo">Chip y píldora</h2>
        <div className="dp-fila">
          <button type="button" className="dp-chip" aria-pressed="true">Sistema autónomo</button>
          <button type="button" className="dp-chip" aria-pressed="false">Diuréticos</button>
          <span className="dp-chip" data-tipo="informativa">61 % de acierto</span>
          <span className="dp-chip" data-tipo="atencion">hay que verlos</span>
        </div>
      </section>

      <section>
        <h2 className="dp-titulo">Segmentado</h2>
        <div className="dp-segmentado" role="group" aria-label="Materia">
          <button type="button" aria-pressed="true">Teoría</button>
          <button type="button" aria-pressed="false">Lab</button>
        </div>
      </section>

      <section>
        <h2 className="dp-titulo">Campo</h2>
        <div className="dp-campo">
          <Glifo d={TRAZOS.Buscar} />
          <input type="search" placeholder="Buscar un tema" aria-label="Buscar un tema (kit)" />
        </div>
      </section>

      <section>
        <h2 className="dp-titulo">Dato</h2>
        <div className="dp-fila">
          <div className="dp-tile">
            <p className="dp-eyebrow">Resueltos</p>
            <p className="dp-dato-fila">
              <span className="dp-dato">44</span>
              <span className="dp-chip" data-tipo="informativa">61 % de acierto</span>
            </p>
            <p className="dp-cuerpo-s dp-tenue">27 correctos</p>
          </div>
          <div className="dp-tile">
            <p className="dp-eyebrow">Temas con dato</p>
            <p className="dp-dato-fila">
              <span className="dp-dato">10</span>
              <span className="dp-dato-unidad">/ 31</span>
            </p>
            <p className="dp-cuerpo-s dp-tenue">entre las dos materias</p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="dp-titulo">Estados de una sección</h2>
        <div className="dp-fila">
          <div className="dp-tarjeta">
            <p className="dp-eyebrow">Vacío</p>
            <p className="dp-titulo-s">Todavía no has practicado</p>
            <p className="dp-cuerpo dp-suave">Resuelve cinco preguntas y aquí aparece tu dominio real.</p>
            <p><button type="button" className="dp-boton" data-variante="primaria" data-tamano="chico">Empezar</button></p>
          </div>
          <div className="dp-tarjeta">
            <p className="dp-eyebrow">Error</p>
            <p className="dp-titulo-s">No se pudo cargar tu avance</p>
            <p className="dp-cuerpo dp-suave">Lo que resolviste está guardado. Vuelve a intentarlo.</p>
            <p><button type="button" className="dp-boton" data-variante="secundaria" data-tamano="chico">Reintentar</button></p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function Pagina() {
  return (
    <div className="dp">
      <PantallaTemario />
      <hr className="dp-sep" />
      <Kit />
    </div>
  );
}
