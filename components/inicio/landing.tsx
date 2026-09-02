"use client";

import * as React from "react";
import { restanteParaParcial, tramosDeCuenta, type Restante } from "@/lib/agenda";
import Link from "next/link";
import { Apartar } from "@/components/inicio/apartar";
import { ASESINOS, CASOS_CLINICOS, FLASHCARDS, PREGUNTAS, TEMAS, masDe } from "@/lib/banco";
import { LevelSymbol } from "@/components/sai";
import { Planes } from "@/components/app/planes";
import { PLANES, precioLargo } from "@/lib/planes";

/**
 * La portada de s.ai lab, con la maqueta de la plantilla que compró Sairam.
 *
 * ── El ritmo, leído de los marcos de Figma ─────────────────────────────────
 *
 *   ficha → titular centrado → bloque de imagen → párrafo → bloques de
 *   característica → los números → planes → cierre → banda de color al pie
 *
 * Lo que hace fuerte esa maqueta no es ninguna sección por separado: es que
 * TODO va centrado en una columna estrecha, que las secciones se separan por
 * aire y no por rayas, y que remata con una banda a sangre —lo único que rompe
 * el blanco en toda la página.
 *
 * ── El movimiento de las tarjetas es MÍO, y hay que decirlo ────────────────
 *
 * Fui a medirlo al sitio publicado de la plantilla, porque el Figma no trae
 * animaciones. Resultado: sus tarjetas tienen `transition-duration: 0s`, sin
 * sombra y sin transformación, y su opacidad es 1 tanto antes como después de
 * entrar en pantalla. NO SE MUEVEN. Lo que se percibe como vida ahí son los
 * desplegables del menú y el desplazamiento suave.
 *
 * Así que esto no es una réplica: es movimiento nuevo, construido con los
 * tiempos y la curva que el sistema ya define. Entrada escalonada al aparecer,
 * y al pasar el cursor una elevación corta con el número del bloque
 * adelantándose. Nada supera los 400 ms.
 *
 * ── Lo que NO se copió, y no es por pereza ─────────────────────────────────
 *
 * La plantilla lleva una franja de reseñas con nota media y testimonios
 * firmados. Aquí no existe: s.ai lab tiene diez cuentas y dos personas
 * practicando. Inventar testimonios en la página que cobra es la forma más
 * rápida de perder a alguien que después entra y ve la verdad. En su lugar van
 * los números del banco, que salen de `lib/banco.ts` y son comprobables.
 */

/** El chip de arriba: cuánto falta, en vivo. */
function ChipParcial() {
  // Nada de `Date` durante el render: el servidor y el navegador pintarían
  // horas distintas y React repintaría la raíz. Mismo cuidado que `reloj.tsx`.
  const [r, setR] = React.useState<Restante | null>(null);
  React.useEffect(() => {
    const leer = () => setR(restanteParaParcial(new Date()));
    leer();
    // Diez segundos, como las otras dos. El último día la cuenta baja a minutos y
    // quien llega a comprar puede tener abierta también la app: dos relojes
    // distintos para la misma cuenta se contradicen a la vista.
    const t = setInterval(leer, 10_000);
    return () => clearInterval(t);
  }, []);
  const tramos = tramosDeCuenta(r);
  return (
    <span className="sai-lp-chip">
      <span className="sai-lp-punto" aria-hidden />
      <span style={{ visibility: r ? undefined : "hidden" }}>
        {r?.pasado
          ? "El parcial ya pasó"
          : `Faltan ${tramos.fuerte} · ${tramos.fino} para el parcial`}
      </span>
    </span>
  );
}

/**
 * Revela a sus hijos cuando entran en pantalla.
 *
 * `IntersectionObserver` y no un escuchador de scroll: el escuchador se dispara
 * decenas de veces por segundo y obliga a medir en cada una.
 *
 * Arranca VISIBLE si el navegador no lo trae o si se pidió menos movimiento:
 * una animación rota no puede convertirse en una página en blanco.
 */
function Revelar({ children, retraso = 0 }: { children: React.ReactNode; retraso?: number }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setVisible(true); return; }
    const ob = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); ob.disconnect(); } },
      { rootMargin: "0px 0px -10% 0px" }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return (
    <div ref={ref} className="sai-lp-revela" data-visible={visible ? "si" : undefined}
         style={{ transitionDelay: `${retraso}ms` }}>
      {children}
    </div>
  );
}

/**
 * Texto que se revela PALABRA POR PALABRA.
 *
 * El truco no es el desplazamiento: es que cada palabra entra con su propio
 * retraso. Todas a la vez es un fundido; una tras otra se lee como si la frase
 * se escribiera sola. Y llega ENFOCÁNDOSE, que es lo que lo separa de una
 * simple aparición.
 *
 * El ESPACIO entre palabras va fuera del span animado: dentro, al desplazarse
 * arrastra el hueco y la frase se abre de más a media animación. Y el texto
 * sigue siendo una sola frase para un lector de pantalla.
 */
function Palabras({
  texto, className, retrasoBase = 0, paso = 40,
}: { texto: string; className?: string; retrasoBase?: number; paso?: number }) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const [dentro, setDentro] = React.useState(false);
  const [quieto, setQuieto] = React.useState(false);
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setQuieto(true); setDentro(true); return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setDentro(true); return; }
    const ob = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setDentro(true); ob.disconnect(); } },
      { rootMargin: "0px 0px -12% 0px" }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  const palabras = texto.split(" ");
  return (
    <span ref={ref} className={className}>
      {palabras.map((w, i) => (
        <React.Fragment key={`${w}-${i}`}>
          <span
            className="sai-lp-palabra"
            data-dentro={dentro ? "si" : undefined}
            style={quieto ? undefined : { transitionDelay: `${retrasoBase + i * paso}ms` }}
          >
            {w}
          </span>
          {i < palabras.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  );
}


/**
 * La tira de oferta, arriba del todo.
 *
 * ── Cómo se hace un bucle sin costura ──────────────────────────────────────
 *
 * El grupo de mensajes se pinta DOS VECES y la pista se desplaza exactamente
 * un −50 %. Cuando la primera copia termina de salir, la segunda está justo
 * donde arrancó la primera, así que el salto de vuelta al origen cae en un
 * fotograma idéntico y no se ve. Con una sola copia habría un hueco; con un
 * porcentaje que no sea 50 hay un tirón.
 *
 * ── Lo que hay que cuidar y casi nunca se cuida ────────────────────────────
 *
 * La segunda copia es un DUPLICADO VISUAL, así que va con `aria-hidden`. Sin
 * eso, un lector de pantalla lee la oferta dos veces seguidas.
 *
 * Y se detiene al pasar el cursor: un texto que se mueve no se puede leer, y
 * si además es el que trae el precio, mover el ratón para leerlo y que siga
 * huyendo es una forma rara de vender.
 *
 * ── Los precios no se escriben aquí ────────────────────────────────────────
 *
 * Salen de `lib/planes.ts`, como en todas partes. Una tira que anuncia un
 * precio distinto del que cobra el panel es peor que no tener tira.
 */
function Tira() {
  const manda = PLANES.find((p) => p.manda) ?? PLANES[0];
  const mensajes = [
    { fuerte: "Oferta de apertura", suave: `${precioLargo(manda)} por el ${manda.nombre.toLowerCase()}` },
    { fuerte: "Un pago", suave: "sin renovación y sin suscripción" },
    { fuerte: "Tu parcial", suave: "es el 11 de septiembre" },
    { fuerte: "El banco entero", suave: "los tres parciales y el ordinario" },
  ];
  const grupo = (
    <span className="sai-lp-tira-grupo">
      {mensajes.map((m, i) => (
        <span className="sai-lp-tira-item" key={i}>
          <span className="sai-lp-tira-punto" aria-hidden />
          <strong>{m.fuerte}</strong>
          <span className="sai-lp-tira-suave">{m.suave}</span>
        </span>
      ))}
    </span>
  );
  return (
    <div className="sai-lp-tira">
      <div className="sai-lp-tira-pista">
        {grupo}
        {/* El duplicado que cierra el bucle. No se lee. */}
        <span aria-hidden>{grupo}</span>
      </div>
    </div>
  );
}

/** Los bloques de característica. Los cuatro están comprobados en el código. */
const LOQUEHACE = [
  {
    icono: "ic-01",
    titulo: "Te dice qué traes débil",
    cuerpo:
      "El dominio se calcula con lo que resuelves, tema por tema. Los que más pesan en el parcial cuentan ×1.6, así que fallar ahí baja más — igual que en el examen.",
    dato: `${TEMAS} temas medidos`,
  },
  {
    icono: "ic-02",
    titulo: "Casos clínicos, no definiciones",
    cuerpo:
      "Una viñeta con el paciente delante y tú decides el fármaco. Es la forma en que lo van a preguntar, y la única que entrena lo que de verdad se evalúa.",
    dato: `${masDe(CASOS_CLINICOS)} casos`,
  },
  {
    icono: "ic-03",
    titulo: "Un tutor que no inventa",
    cuerpo:
      "Cuando fallas, la IA recibe la viñeta, lo que elegiste y la explicación del banco. Reformula lo que se le da: no recuerda farmacología de memoria.",
    dato: "sin alucinar",
  },
  {
    icono: "ic-04",
    titulo: "Las trampas de redacción",
    cuerpo:
      "Varias flashcards traen marcado dónde el propio banco de la facultad se contradice. Eso no lo tiene ningún resumen ni ningún compañero.",
    dato: `${FLASHCARDS} flashcards`,
  },
];

export function Landing({ onEntrar }: { onEntrar?: () => void }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />
      {/* A sangre y FUERA de «.sai-lp»: ese contenedor tiene ancho máximo y
          rieles, así que la tira metida dentro quedaría recortada a la columna
          en vez de cruzar la pantalla. */}
      <Tira />
      <div className="sai-lp">

      {/* La píldora flotante, centrada como en la plantilla. `sticky` y no
          `fixed`: `fixed` la saca del flujo y se le monta al titular al
          hacer zoom. */}
      <nav className="sai-lp-nav" aria-label="Portada">
        <div className="sai-lp-nav-caja">
          <span className="sai-lp-marca">
            <span className="sai-lp-isotipo" aria-hidden><LevelSymbol level={65} size={18} /></span>
            s.ai lab
          </span>
          <a className="sai-lp-nav-enlace sai-tocable" href="#que-hace">Qué hace</a>
          <a className="sai-lp-nav-enlace sai-tocable" href="#planes">Planes</a>
          <button type="button" className="sai-lp-nav-cta sai-tocable" onClick={onEntrar}>
            Entrar
          </button>
        </div>
      </nav>

      {/* ── Héroe ───────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion sai-lp-centro">
        <Revelar>
          <ChipParcial />
          <h1 className="sai-lp-titular">
            <Palabras className="sai-lp-tono-bajo" texto="Deja de estudiar" />
            <Palabras className="sai-lp-tono-alto" texto="lo que ya te sabes." retrasoBase={120} />
          </h1>
        </Revelar>

        {/* EL HUECO DE LA IMAGEN.
            Se dibuja como marco a la espera —con su proporción y su radio— y no
            como una caja rota. Para llenarlo: deja el archivo en
            `public/assets/portada.jpg` y cambia este bloque por un <img>. */}
        <Revelar retraso={80}>
          <div className="sai-lp-imagen" role="img" aria-label="Imagen de portada, pendiente">
            <span className="sai-lp-imagen-nota">
              Aquí va tu imagen
              <span>public/assets/portada.jpg</span>
            </span>
          </div>
        </Revelar>

        <Revelar retraso={120}>
          <p className="sai-lp-entrada">
            <strong>s.ai lab diagnostica tu farmacología y te dice por dónde
            empezar.</strong> Casos clínicos con viñeta, preguntas de examen y un
            tutor que te explica el reactivo que fallaste.
          </p>
          <div className="sai-lp-acciones">
            <button type="button" className="sai-lp-boton sai-tocable" onClick={onEntrar}>
              Entrar o crear cuenta
            </button>
            <a className="sai-lp-enlace sai-tocable" href="#planes">Ver los planes</a>
          </div>
          <p className="sai-lp-pie">Farmacología · sexto semestre · Facultad de Medicina, UANL</p>
        </Revelar>
      </section>

      {/* ── Qué hace ────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion" id="que-hace">
        <Revelar>
          <div className="sai-lp-centro">
            <span className="sai-lp-ficha">Qué hace</span>
            <h2 className="sai-lp-titulo">
              <Palabras className="sai-lp-tono-bajo" texto="No es un resumen." />
              <Palabras className="sai-lp-tono-alto" texto="Es un diagnóstico." retrasoBase={120} />
            </h2>
          </div>
        </Revelar>

        <div className="sai-lp-bloques">
          {LOQUEHACE.map((f, i) => (
            <Revelar key={f.titulo} retraso={i * 60}>
              <article className="sai-lp-bloque">
                {/* MÁSCARA y no <img>: una imagen no hereda el color, y estos
                    iconos vienen del exportador de Figma con el trazo fijo.
                    Enmascarando, el color lo pone `background` y sale de la
                    tinta del sistema — así funcionan igual de día y de noche.
                    El SVG ya se normalizó a `currentColor` y sin
                    `preserveAspectRatio="none"`, que lo deformaba. */}
                <span
                  className="sai-lp-bloque-icono"
                  aria-hidden
                  style={{ ["--icono" as string]: `url(/assets/iconos/${f.icono}.svg)` }}
                />
                <div className="sai-lp-bloque-cuerpo">
                  <h3 className="sai-lp-bloque-titulo">{f.titulo}</h3>
                  <p className="sai-lp-bloque-texto">{f.cuerpo}</p>
                </div>
                <span className="sai-lp-bloque-dato">{f.dato}</span>
              </article>
            </Revelar>
          ))}
        </div>
      </section>

      {/* ── Lo que hay dentro ───────────────────────────────────────────── */}
      <section className="sai-lp-seccion">
        <Revelar>
          <div className="sai-lp-centro">
            <span className="sai-lp-ficha">Lo que hay dentro</span>
            <h2 className="sai-lp-titulo">
              <Palabras className="sai-lp-tono-alto" texto="El banco completo." />
            </h2>
          </div>
          <div className="sai-lp-numeros">
            {[
              { n: String(PREGUNTAS), q: "preguntas de examen" },
              { n: masDe(CASOS_CLINICOS), q: "casos clínicos con viñeta" },
              { n: String(FLASHCARDS), q: "flashcards, varias con su trampa" },
              { n: String(ASESINOS), q: "reactivos de temas preguntables" },
            ].map((x) => (
              <div key={x.q} className="sai-lp-numero">
                <div className="sai-lp-cifra">{x.n}</div>
                <div className="sai-lp-cifra-pie">{x.q}</div>
              </div>
            ))}
          </div>
        </Revelar>
      </section>

      {/* ── Planes ──────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion" id="planes">
        <Revelar>
          <Planes
            titulo="Elige hasta dónde quieres llegar"
            entrada="Un pago, sin renovación. El acceso entra por código y no vence antes del parcial."
          />
        </Revelar>
      </section>

      {/* ── Apartar lugar ───────────────────────────────────────────────
          Va PEGADO a los planes y no al final. Quien acaba de leer el precio
          está en el único momento en que la pregunta «¿lo quiero?» ya tiene
          respuesta; mandarlo a bajar dos secciones más para poder decir que sí
          es perder a quien ya había decidido. */}
      <section className="sai-lp-seccion" id="apartar">
        <Revelar>
          <Apartar />
        </Revelar>
      </section>

      {/* ── Cierre ──────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion">
        <Revelar>
          <div className="sai-lp-cierre">
            <span className="sai-lp-ficha">¿Empezamos?</span>
            <h2 className="sai-lp-titulo">
              <Palabras className="sai-lp-tono-alto" texto="Abre tu primer tema hoy." />
            </h2>
            <p className="sai-lp-cierre-pie">
              El plan gratis no pide tarjeta. Unos reactivos por tema, para que
              veas cómo se siente antes de decidir.
            </p>
            <button type="button" className="sai-lp-boton sai-tocable" onClick={onEntrar}>
              Entrar o crear cuenta
            </button>
          </div>
        </Revelar>
      </section>

      {/* ── La banda de color ───────────────────────────────────────────── */}
      {/* El remate de la plantilla, y el único momento en que el color ocupa la
          pantalla entera. La marca gigante se recorta por abajo a propósito:
          media letra fuera del marco es lo que la hace leer como borde del
          sitio y no como otra sección más. */}
      <footer className="sai-lp-banda">
        <span className="sai-lp-banda-marca" aria-hidden>s.ai lab</span>
        <div className="sai-lp-banda-caja">
          <span className="sai-lp-banda-titulo">s.ai lab</span>
          <p className="sai-lp-banda-texto">
            Farmacología para sexto semestre · Facultad de Medicina, UANL
          </p>
          {/* Los legales, a la vista. No es adorno de pie de página: el
              formulario de arriba enlaza al aviso de privacidad, y hasta hoy
              esa ruta respondía 404 en esta aplicación. */}
          <p className="sai-lp-banda-legal">
            <Link href="/privacidad">Aviso de privacidad</Link>
            <span aria-hidden> · </span>
            <Link href="/terminos">Términos y condiciones</Link>
          </p>
        </div>
      </footer>
      </div>
    </>
  );
}

const HOJA = `
/* ── La tira de oferta ──────────────────────────────────────────────────────
   Negra a sangre, arriba del todo. Es lo único de la página que se mueve solo,
   así que lleva las tres salvaguardas: se detiene al pasar el cursor, se apaga
   entera con «prefers-reduced-motion», y el duplicado que cierra el bucle no
   se lee. */
.sai-lp-tira {
  background: #14201E;
  overflow: hidden;
  /* «flex» y no «block»: la pista mide lo que miden sus dos copias juntas, y
     con «block» el ancho se caparía al del contenedor. */
  display: flex;
  border-bottom: 1px solid rgba(242, 245, 243, .10);
}
.sai-lp-tira-pista {
  display: flex;
  flex: none;
  /* Dos copias, desplazamiento de exactamente −50 %: cuando la primera acaba
     de salir, la segunda está donde arrancó la primera. El salto de vuelta al
     origen cae en un fotograma idéntico y no se ve. */
  animation: sai-lp-tira 42s linear infinite;
}
@keyframes sai-lp-tira {
  from { transform: translateX(0) }
  to   { transform: translateX(-50%) }
}
@media (hover: hover) and (pointer: fine) {
  /* Un texto que se mueve no se puede leer, y este trae el precio. */
  .sai-lp-tira:hover .sai-lp-tira-pista { animation-play-state: paused; }
}
@media (prefers-reduced-motion: reduce) {
  .sai-lp-tira-pista { animation: none; }
  /* Sin movimiento la segunda copia sobra y solo alarga la fila. */
  .sai-lp-tira-pista > [aria-hidden] { display: none; }
}
.sai-lp-tira-grupo { display: flex; align-items: center; flex: none; }
.sai-lp-tira-item {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 10px 24px;
  white-space: nowrap;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  color: rgba(242, 245, 243, .62);
}
.sai-lp-tira-item strong { font-weight: var(--sai-tipo-peso-titulo); color: #F2F5F3; }
.sai-lp-tira-suave { color: rgba(242, 245, 243, .62); }
/* El punto de la lima, que es lo único de color en la tira. */
.sai-lp-tira-punto { width: 5px; height: 5px; border-radius: 999px; background: var(--sai-color-accion-relleno); flex: none; }

.sai-lp {
  max-width: var(--sai-ancho-contenido);
  margin: 0 auto;
  box-sizing: border-box;
  overflow-x: clip;
}
/* La plantilla separa por AIRE y nada más: ni rieles verticales ni rayas entre
   secciones. Los rieles venían de la OTRA referencia y aquí sobraban — con el
   fondo en blanco, dos líneas verticales no enmarcan, solo estrechan. */
.sai-lp-seccion { padding: 96px 32px; }
.sai-lp-centro { text-align: center; max-width: 760px; margin-inline: auto; }

/* ── La píldora flotante ────────────────────────────────────────────────── */
.sai-lp-nav { position: sticky; top: 12px; z-index: 30; display: flex; justify-content: center; padding: 12px 20px 0; pointer-events: none; }
.sai-lp-nav-caja {
  pointer-events: auto;
  display: flex; align-items: center; gap: 20px;
  padding: 6px 6px 6px 20px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--sai-color-papel) 72%, transparent);
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
  box-shadow: 0 0 0 1px var(--sai-color-filo), var(--sai-sombra-2);
}
.sai-lp-marca { display: inline-flex; align-items: center; gap: 8px; font-family: var(--sai-tipo-familia); font-size: var(--sai-tipo-cuerpo); font-weight: var(--sai-tipo-peso-titulo); color: var(--sai-color-tinta); white-space: nowrap; }
.sai-lp-isotipo { display: block; width: 18px; height: 18px; color: var(--sai-color-tinta); }
.sai-lp-isotipo svg { width: 100%; height: 100%; display: block; }
.sai-lp-nav-enlace { display: inline-flex; align-items: center; min-height: 40px; padding: 0 12px; border-radius: 999px; text-decoration: none; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-texto-medio); transition: color var(--sai-tiempo-hover) var(--sai-curva); }
@media (hover: hover) and (pointer: fine) { .sai-lp-nav-enlace:hover { color: var(--sai-color-tinta); } }
.sai-lp-nav-cta { min-height: 40px; padding: 0 20px; border: 0; border-radius: 999px; cursor: pointer; font-family: var(--sai-tipo-familia); font-size: var(--sai-tipo-cuerpo-s); background: var(--sai-color-accion-relleno); color: var(--sai-color-accion-texto); }
@media (max-width: 560px) { .sai-lp-nav-enlace { display: none; } }

/* ── Revelaciones ───────────────────────────────────────────────────────── */
.sai-lp-revela { opacity: 0; transform: translateY(12px); transition: opacity var(--sai-tiempo-entrada) var(--sai-curva), transform var(--sai-tiempo-entrada) var(--sai-curva); }
.sai-lp-revela[data-visible=si] { opacity: 1; transform: none; }
.sai-lp-palabra {
  display: inline-block;
  /* «pre» para que la palabra no se parta, y el espacio queda FUERA del span
     animado: dentro arrastraría el hueco al desplazarse. */
  white-space: pre;
  opacity: 0;
  transform: translateY(.36em);
  /* El desenfoque es lo que separa esto de un fundido: la palabra llega
     enfocándose. Corre en el compositor, igual que el desplazamiento. */
  filter: blur(6px);
  transition: opacity var(--sai-tiempo-entrada) var(--sai-curva), transform var(--sai-tiempo-entrada) var(--sai-curva), filter var(--sai-tiempo-entrada) var(--sai-curva);
}
.sai-lp-palabra[data-dentro=si] { opacity: 1; transform: none; filter: none; }

/* ── Fichas y chips ─────────────────────────────────────────────────────── */
.sai-lp-chip, .sai-lp-ficha {
  display: inline-flex; align-items: center; gap: 8px;
  height: 32px; padding: 0 12px; border-radius: 999px;
  background: var(--sai-color-relleno);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-texto-medio);
  /* Cifras de ancho fijo. Es una píldora que se ajusta a su texto, y desde que
     la cuenta baja al minuto el número cambia solo: sin esto el 1 es más
     angosto que el 8 y la píldora respiraría sola en mitad de la portada. */
  font-variant-numeric: tabular-nums;
}
.sai-lp-punto { width: 8px; height: 8px; border-radius: 999px; background: var(--sai-color-verificado-600); flex: none; }
@media (prefers-reduced-motion: no-preference) { .sai-lp-punto { animation: sai-lp-late 2.4s ease-in-out infinite; } }
@keyframes sai-lp-late { 0%,100% { opacity: 1 } 50% { opacity: .45 } }

/* ── Titulares ──────────────────────────────────────────────────────────── */
.sai-lp-titular, .sai-lp-titulo {
  margin: 24px 0 0; display: grid;
  font-family: var(--sai-tipo-familia);
  /* Peso 500 e interlínea NEGATIVA: el renglón mide menos que la letra, y eso
     es lo que hace que las líneas se toquen y el titular se lea como bloque. */
  font-weight: 500; line-height: .95; letter-spacing: -.03em;
  text-wrap: balance;
}
.sai-lp-titular { font-size: clamp(38px, 6.4vw, 68px); }
.sai-lp-titulo  { font-size: clamp(30px, 4.2vw, 46px); }
.sai-lp-tono-bajo { color: var(--sai-color-apagado); }
.sai-lp-tono-alto { color: var(--sai-color-tinta); }

.sai-lp-entrada { margin: 32px auto 0; max-width: 60ch; font-size: var(--sai-tipo-cuerpo-l); line-height: var(--sai-tipo-cuerpo-l-interlinea); color: var(--sai-color-texto-medio); text-align: center; }
.sai-lp-entrada strong { color: var(--sai-color-tinta); font-weight: var(--sai-tipo-peso-titulo); }
.sai-lp-acciones { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; margin-top: 32px; }
.sai-lp-pie { margin: 20px 0 0; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); text-align: center; }

/* La lima es PLANA y lleva texto oscuro por obligación: contra blanco da
   1.25:1, así que no puede ser trazo ni texto. Solo relleno. */
.sai-lp-boton { min-height: 52px; padding: 0 32px; border: 0; border-radius: 999px; cursor: pointer; font-family: var(--sai-tipo-familia); font-size: var(--sai-tipo-cuerpo); background: var(--sai-color-accion-relleno); color: var(--sai-color-accion-texto); transition: transform var(--sai-tiempo-presion) var(--sai-curva); }
@media (hover: hover) and (pointer: fine) { .sai-lp-boton:hover { transform: translateY(-1px); } }
.sai-lp-boton:active { transform: translateY(0) scale(.995); }
.sai-lp-enlace { display: inline-flex; align-items: center; min-height: 52px; padding: 0 20px; border-radius: 999px; color: var(--sai-color-tinta); text-decoration: none; font-size: var(--sai-tipo-cuerpo); box-shadow: 0 0 0 1px var(--sai-color-borde); }

/* ── El hueco de la imagen ──────────────────────────────────────────────── */
.sai-lp-imagen {
  margin: 44px auto 0; max-width: 900px; aspect-ratio: 16 / 10;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-superficie-alta);
  box-shadow: inset 0 0 0 1px var(--sai-color-filo);
  display: grid; place-items: center;
}
.sai-lp-imagen-nota { display: grid; gap: 4px; text-align: center; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }
.sai-lp-imagen-nota span { font-size: var(--sai-tipo-eyebrow); }

/* ── Los bloques de característica, CON MOVIMIENTO ──────────────────────── */
.sai-lp-bloques { display: grid; gap: 12px; margin-top: 44px; }
.sai-lp-bloque {
  display: grid; grid-template-columns: auto 1fr auto; gap: 24px;
  align-items: start; padding: 32px;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-superficie-alta);
  /* En reposo no lleva sombra: la sombra ES el estado de cursor, y si ya
     estuviera puesta no habría a dónde subir. */
  box-shadow: 0 0 0 1px transparent;
  transition:
    transform var(--sai-tiempo-hover) var(--sai-curva),
    box-shadow var(--sai-tiempo-hover) var(--sai-curva),
    background var(--sai-tiempo-hover) var(--sai-curva);
}
/* El movimiento va detrás de la consulta de medio: sin ella, en táctil el
   estado se queda pegado después de tocar, porque el navegador finge un hover
   que nadie retira hasta el siguiente toque. */
@media (hover: hover) and (pointer: fine) {
  .sai-lp-bloque:hover {
    transform: translateY(-3px);
    background: var(--sai-color-papel);
    box-shadow: 0 0 0 1px var(--sai-color-filo), var(--sai-sombra-2);
  }
  /* El número se adelanta un pelo. Es lo que hace que el bloque se lea como
     una pieza que reacciona y no como un rectángulo que sube: dos cosas
     moviéndose a distinta velocidad dan profundidad. */
  .sai-lp-bloque:hover .sai-lp-bloque-icono { transform: translateX(-4px); background: var(--sai-color-tinta); }
  .sai-lp-bloque:hover .sai-lp-bloque-dato { transform: translateX(4px); }
}
.sai-lp-bloque:active { transform: translateY(0) scale(.997); }

.sai-lp-bloque-icono {
  width: 22px; height: 22px;
  flex: none;
  margin-top: 2px;
  /* El color lo pinta el fondo y la forma la recorta la máscara. Es lo que
     permite que un SVG con el trazo fijo tome el color del sistema. */
  background: var(--sai-color-apagado);
  -webkit-mask: var(--icono) center / contain no-repeat;
  mask: var(--icono) center / contain no-repeat;
  transition: transform var(--sai-tiempo-hover) var(--sai-curva), background var(--sai-tiempo-hover) var(--sai-curva);
}
.sai-lp-bloque-titulo { margin: 0; font-size: var(--sai-tipo-titulo); font-weight: var(--sai-tipo-peso-titulo); letter-spacing: var(--sai-tipo-interletra-titulo); color: var(--sai-color-tinta); }
.sai-lp-bloque-texto { margin: 12px 0 0; max-width: 62ch; font-size: var(--sai-tipo-cuerpo-s); line-height: var(--sai-tipo-cuerpo-s-interlinea); color: var(--sai-color-texto-medio); }
.sai-lp-bloque-dato {
  align-self: center; white-space: nowrap;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-senal-900); background: var(--sai-color-senal-050);
  padding: 6px 12px; border-radius: 999px;
  transition: transform var(--sai-tiempo-hover) var(--sai-curva);
}

/* ── Los números ────────────────────────────────────────────────────────── */
.sai-lp-numeros { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 32px; margin-top: 44px; text-align: center; }
.sai-lp-cifra { font-size: var(--sai-tipo-display-l); font-weight: var(--sai-tipo-peso-dato); letter-spacing: var(--sai-tipo-interletra-dato); line-height: 1; font-variant-numeric: tabular-nums; color: var(--sai-color-tinta); }
.sai-lp-cifra-pie { margin-top: 12px; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }

/* ── El cierre ──────────────────────────────────────────────────────────── */
.sai-lp-cierre { text-align: center; padding: 72px 32px; border-radius: var(--sai-radio-card); background: var(--sai-color-superficie-alta); }
.sai-lp-cierre-pie { margin: 20px auto 32px; max-width: 52ch; font-size: var(--sai-tipo-cuerpo); line-height: var(--sai-tipo-cuerpo-interlinea); color: var(--sai-color-texto-medio); }

/* ── Apartar lugar ──────────────────────────────────────────────────────────
   Misma caja que el cierre —fondo alto y esquina de tarjeta— porque son las
   dos únicas piezas de la página que piden algo. Que se parezcan es la señal
   de que las dos son el final del recorrido, no dos secciones más. */
.sai-lp-apartar { padding: 56px 32px; border-radius: var(--sai-radio-card); background: var(--sai-color-superficie-alta); text-align: center; }
.sai-lp-apartar-pie { margin: 16px auto 32px; max-width: 46ch; font-size: var(--sai-tipo-cuerpo); line-height: var(--sai-tipo-cuerpo-interlinea); color: var(--sai-color-texto-medio); }

/* La columna del formulario es ESTRECHA a propósito. Un campo de texto de
   ochocientos píxeles de ancho para escribir un teléfono de diez dígitos se
   lee como un error de maquetación, y además obliga al ojo a saltar del
   rótulo al cursor. */
.sai-lp-forma { max-width: 30rem; margin: 0 auto; text-align: left; display: flex; flex-direction: column; gap: 20px; }
.sai-lp-campo { display: flex; flex-direction: column; gap: 8px; }
.sai-lp-campo label { font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-tinta); }
.sai-lp-campo input {
  min-height: 52px; padding: 0 16px;
  border: 1px solid var(--sai-color-borde);
  border-radius: var(--sai-radio-campo);
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo);
}
/* El foco se VE. Es un formulario de venta: quien lo recorre con teclado tiene
   que saber en qué campo está sin adivinarlo. */
.sai-lp-campo input:focus-visible { outline: none; border-color: var(--sai-color-senal-600); box-shadow: var(--sai-sombra-foco); }
.sai-lp-pista { font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }

.sai-lp-forma .sai-lp-boton { width: 100%; }
.sai-lp-forma .sai-lp-boton:disabled { opacity: .65; cursor: default; transform: none; }

.sai-lp-aviso { margin: 0; padding: 14px 16px; border-radius: var(--sai-radio-tile); font-size: var(--sai-tipo-cuerpo-s); line-height: var(--sai-tipo-cuerpo-interlinea); }
/* El acuse va en el menta de «correcto» y el fallo en terracota, que es lo que
   el sistema usa para «atención». No hay rojo en v3.6, y un formulario que no
   se mandó es atención, no alarma. */
/* Los filos van en el 600 y el texto en el 900, que es la regla de la casa:
   un objeto gráfico necesita 3:1 y el texto 4.5:1. Escribí «terracota-300» de
   memoria y ese corte NO EXISTE —la familia tiene 050, 100, 600 y 900—, así
   que el filo se habría caído a «currentColor» sin que nada avisara. */
.sai-lp-aviso-bien { max-width: 30rem; margin: 0 auto; background: var(--sai-color-verificado-050); color: var(--sai-color-verificado-900); border: 1px solid var(--sai-color-verificado-600); }
.sai-lp-aviso-mal { background: var(--sai-color-atencion-050); color: var(--sai-color-atencion-900); border: 1px solid var(--sai-color-atencion-600); }

.sai-lp-legal { margin: 0; font-size: var(--sai-tipo-cuerpo-s); line-height: var(--sai-tipo-cuerpo-interlinea); color: var(--sai-color-apagado); }
/* SUBRAYADO EXPLÍCITO. Algo del reajuste global pone «text-decoration: none» a
   todos los enlaces, y aquí el color no salva la diferencia: medido, el enlace
   quedaba en rgb(90,97,105) sobre un párrafo en rgb(98,104,102) — el mismo gris
   a ojo. Un enlace que no se ve como enlace, en la línea donde el alumno acepta
   el aviso de privacidad, es un consentimiento que nadie puede leer antes de
   darlo. */
.sai-lp-legal a { color: var(--sai-color-apagado); text-decoration: underline; text-underline-offset: 3px; }

.sai-lp-banda-legal { margin: 16px 0 0; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-senal-600); }
.sai-lp-banda-legal a { color: var(--sai-color-senal-600); text-decoration: none; }
.sai-lp-banda-legal a:hover { color: var(--sai-color-papel); text-decoration: underline; }

@media (max-width: 640px) {
  .sai-lp-apartar { padding: 40px 20px; }
}

/* ── La banda de color ──────────────────────────────────────────────────── */
.sai-lp-banda { position: relative; overflow: hidden; background: var(--sai-color-senal-900); padding: 120px 32px 44px; margin-inline: -1px; }
/* La marca gigante, recortada por abajo. Es adorno, así que va con
   «aria-hidden» y el nombre legible vive en el bloque de al lado. */
.sai-lp-banda-marca {
  position: absolute; left: 50%; bottom: -.28em;
  transform: translateX(-50%);
  font-family: var(--sai-tipo-familia);
  font-size: clamp(96px, 22vw, 320px);
  font-weight: 500; letter-spacing: -.05em; line-height: 1;
  white-space: nowrap;
  color: var(--sai-color-accion-relleno);
  pointer-events: none; user-select: none;
}
.sai-lp-banda-caja { position: relative; z-index: 1; text-align: center; }
.sai-lp-banda-titulo { font-family: var(--sai-tipo-familia); font-size: var(--sai-tipo-titulo); font-weight: var(--sai-tipo-peso-titulo); color: var(--sai-color-papel); }
.sai-lp-banda-texto { margin: 12px 0 0; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-senal-600); }

/* Todo el movimiento se apaga junto. Una sola regla y no una por bloque: con
   ocho reglas separadas, la novena se olvida. */
@media (prefers-reduced-motion: reduce) {
  .sai-lp-revela, .sai-lp-palabra { opacity: 1; transform: none; filter: none; transition: none; }
  .sai-lp-bloque, .sai-lp-bloque-icono, .sai-lp-bloque-dato, .sai-lp-boton { transition: none; }
  .sai-lp-bloque:hover, .sai-lp-bloque:active { transform: none; }
}

@media (max-width: 720px) {
  .sai-lp-seccion { padding: 56px 20px; }
  .sai-lp-bloque { grid-template-columns: auto 1fr; gap: 16px; padding: 24px; }
  /* El dato pasa debajo del texto: en un teléfono, tres columnas dejan la del
     medio en menos de 150 px y las palabras se parten letra a letra. */
  .sai-lp-bloque-dato { grid-column: 2; justify-self: start; margin-top: 12px; }
  .sai-lp-cierre { padding: 44px 20px; }
  .sai-lp-banda { padding: 72px 20px 32px; }
}
`;
