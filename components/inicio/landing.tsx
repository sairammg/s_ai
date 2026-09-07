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

        {/* LA FOTO DE PORTADA.
            Aquí había un marco a la espera que decía «aquí va tu imagen». Ya
            está: la app abierta en el Diagnóstico, en la mano, con el café al
            lado. Enseña el producto en el sitio donde se usa, que es lo que un
            titular no puede hacer solo.

            `width` y `height` con las medidas REALES del archivo, aunque el CSS
            luego mande: sin ellas el navegador no sabe cuánto reservar y la
            página da un salto cuando la foto llega — justo debajo del titular,
            que es donde más se nota.

            `eager` y `fetchPriority="high"` porque está sobre la línea de
            flotación: aquí la carga perezosa retrasa lo primero que se ve. */}
        <Revelar retraso={80}>
          {/* `<img>` y no `<Image>` de Next, a sabiendas de lo que dice el
              linter. Su optimizador necesita `sharp` en producción, y aquí NO
              está: no figura en `package.json`, el `Dockerfile` solo hace
              `npm ci`, y ningún otro sitio del repo usa `next/image`. Con
              `output: standalone` y sin `sharp`, `/_next/image` responde 500 y
              la portada se queda sin foto — en la página que vende.

              El trabajo que haría el optimizador ya está hecho a mano: el PNG
              de 1.51 MB salió a JPEG de 169 KB a 1120 px de ancho, que es el
              doble del hueco de 560 y basta para una pantalla Retina. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="sai-lp-imagen"
            src="/assets/portada.jpg"
            width={1120}
            height={1194}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            alt="s.ai lab abierto en el diagnóstico, en un teléfono, sobre una mesa de café"
          />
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

