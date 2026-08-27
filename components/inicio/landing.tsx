"use client";

import * as React from "react";
import { restanteParaParcial, type Restante } from "@/lib/agenda";
import { CASOS_CLINICOS, FLASHCARDS, PREGUNTAS, masDe } from "@/lib/banco";
import { Planes } from "@/components/app/planes";
import { Menisco } from "@/components/ui/menisco";

/**
 * La portada de s.ai lab.
 *
 * ── De dónde sale la forma ─────────────────────────────────────────────────
 *
 * De la plantilla que pasó Sairam. Se tomaron seis recursos y se dejó fuera
 * todo lo demás, que era mobiliario de portafolio —logos de clientes, firma,
 * testimonios, maquetas en perspectiva— y aquí no hay dónde ponerlo:
 *
 *   1. El titular a DOS TONOS: el primer renglón en gris, el segundo en tinta.
 *      Una frase con dos pesos de atención.
 *   2. Interlínea NEGATIVA: el renglón mide menos que la letra, así que las
 *      líneas se tocan y el titular se lee como un bloque, no como un párrafo.
 *   3. Rieles verticales de un pelo enmarcando la columna, y separadores
 *      horizontales entre secciones. La página se lee como hoja pautada.
 *   4. Un chip de estado con punto vivo.
 *   5. Tarjetas apiladas con desfase: un mazo que se ve como mazo.
 *   6. Revelaciones escalonadas al entrar en pantalla.
 *
 * Lo que NO se copió, y por qué: la barra de navegación en píldora flotante
 * —aquí hay que caber cinco zonas y en un teléfono no entra— y el scroll con
 * inercia, que en una herramienta estorba cuando buscas algo.
 *
 * ── Los números son reales ─────────────────────────────────────────────────
 *
 * Salen de `lib/banco.ts` y `lib/planes.ts`, no escritos a mano. Una portada
 * que promete una cifra distinta de la que entrega la app es la forma más
 * barata de perder a alguien que ya pagó.
 */

/** El chip de arriba: cuánto falta, en vivo. */
function ChipParcial() {
  // Nada de `Date` durante el render: el servidor y el navegador pintarían
  // horas distintas y React repintaría la raíz. Mismo cuidado que `reloj.tsx`.
  const [r, setR] = React.useState<Restante | null>(null);
  React.useEffect(() => {
    const leer = () => setR(restanteParaParcial(new Date()));
    leer();
    const t = setInterval(leer, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <span className="sai-lp-chip">
      <span className="sai-lp-punto" aria-hidden />
      <span style={{ visibility: r ? undefined : "hidden" }}>
        {r?.pasado
          ? "El parcial ya pasó"
          : `Faltan ${r?.dias ?? 0} días para el parcial`}
      </span>
    </span>
  );
}

/**
 * Revela a sus hijos cuando entran en pantalla.
 *
 * `IntersectionObserver` y no un escuchador de scroll: el escuchador se dispara
 * decenas de veces por segundo y obliga a medir en cada una. El observador
 * avisa una vez y se desconecta.
 *
 * Si el navegador no lo trae —o si el alumno pidió menos movimiento— el
 * contenido arranca visible. Nunca se queda escondido por un fallo del efecto:
 * eso convertiría una animación rota en una página en blanco.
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
 * Es el efecto de la referencia, y el truco no es el desplazamiento: es que
 * cada palabra entra con un retraso propio. Todas a la vez es un fundido; una
 * tras otra a 40 ms se lee como si la frase se escribiera sola.
 *
 * ── Tres cuidados que no son opcionales ────────────────────────────────────
 *
 * 1. Cada palabra va en un `<span>` con `white-space: pre`, y el ESPACIO entre
 *    palabras va fuera del span animado. Si el espacio entra en el span, al
 *    desplazarse arrastra el hueco y la frase «respira» de más a media
 *    animación.
 * 2. El contenedor conserva el texto completo para un lector de pantalla: son
 *    spans dentro de la misma frase, no elementos sueltos. Partir una frase en
 *    veinte nodos con `aria-hidden` la borraría del lector.
 * 3. Arranca VISIBLE si el alumno pidió menos movimiento. Una animación
 *    apagada no puede dejar el titular en blanco.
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

const LOQUEHACE = [
  {
    titulo: "Te dice qué traes flojo",
    cuerpo:
      "El dominio se calcula con lo que resuelves, tema por tema. Los temas que más pesan en el parcial cuentan ×1.6, así que fallar ahí baja más — igual que en el examen.",
  },
  {
    titulo: "Casos clínicos, no definiciones",
    cuerpo:
      "Una viñeta con el paciente delante y tú decides el fármaco. Es la forma en que lo van a preguntar, y es la única que entrena lo que de verdad se evalúa.",
  },
  {
    titulo: "Un tutor que no inventa",
    cuerpo:
      "Cuando fallas un reactivo, la IA recibe la viñeta, lo que elegiste y la explicación del banco. Reformula lo que se le da: no recuerda farmacología de memoria.",
  },
  {
    titulo: "Las trampas de redacción",
    cuerpo:
      "Varias flashcards traen marcado dónde el propio banco de la facultad se contradice. Eso no lo tiene ningún resumen.",
  },
];

export function Landing({ onEntrar }: { onEntrar?: () => void }) {
  return (
    <div className="sai-lp">
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* La píldora flotante de la referencia. AQUÍ sí cabe: son dos enlaces y
          un botón, no las cinco zonas de la app —por eso descarté llevarla
          dentro del producto. Es `sticky` y no `fixed`: `fixed` la saca del
          flujo y se le monta encima al primer titular al hacer zoom. */}
      <nav className="sai-lp-nav" aria-label="Portada">
        <div className="sai-lp-nav-caja">
          <span className="sai-lp-marca">
            <span className="sai-lp-isotipo" aria-hidden><Menisco nivel={65} /></span>
            s.ai lab
          </span>
          <a className="sai-lp-nav-enlace sai-tocable" href="#que-hace">Qué hace</a>
          <a className="sai-lp-nav-enlace sai-tocable" href="#planes">Planes</a>
          <button type="button" className="sai-lp-nav-cta sai-tocable" onClick={onEntrar}>
            Entrar
          </button>
        </div>
      </nav>

      {/* ── Portada ─────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion sai-lp-hero">
        <Revelar>
          <ChipParcial />
          {/* El titular a dos tonos. Los dos renglones son <span> dentro del
              mismo <h1>: para un lector de pantalla sigue siendo una sola
              frase, que es lo que es. Partirlo en dos encabezados le prometería
              una estructura que no existe. */}
          <h1 className="sai-lp-titular">
            <Palabras className="sai-lp-tono-bajo" texto="Deja de estudiar" />
            <Palabras className="sai-lp-tono-alto" texto="lo que ya te sabes." retrasoBase={120} />
          </h1>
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

      {/* ── Los números ─────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion">
        <Revelar>
          <div className="sai-lp-numeros">
            {[
              { n: String(PREGUNTAS), q: "preguntas de examen" },
              { n: masDe(CASOS_CLINICOS), q: "casos clínicos con viñeta" },
              { n: String(FLASHCARDS), q: "flashcards, varias con su trampa" },
            ].map((x, i) => (
              <div key={x.q} className="sai-lp-numero" style={{ transitionDelay: `${i * 40}ms` }}>
                <div className="sai-lp-cifra">{x.n}</div>
                <div className="sai-lp-cifra-pie">{x.q}</div>
              </div>
            ))}
          </div>
        </Revelar>
      </section>

      {/* ── Qué hace ────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion" id="que-hace">
        <Revelar>
          <h2 className="sai-lp-titulo">
            <Palabras className="sai-lp-tono-bajo" texto="No es un resumen." />
            <Palabras className="sai-lp-tono-alto" texto="Es un diagnóstico." retrasoBase={120} />
          </h2>
        </Revelar>
        <div className="sai-lp-rejilla">
          {LOQUEHACE.map((f, i) => (
            <Revelar key={f.titulo} retraso={i * 60}>
              {/* El mazo: la tarjeta lleva dos hojas asomando detrás, hechas con
                  pseudo-elementos. Son adorno puro, así que no entran al árbol
                  de accesibilidad ni añaden un solo nodo al DOM. */}
              <article className="sai-lp-mazo">
                <h3 className="sai-lp-mazo-titulo">{f.titulo}</h3>
                <p className="sai-lp-mazo-cuerpo">{f.cuerpo}</p>
              </article>
            </Revelar>
          ))}
        </div>
      </section>

      {/* ── Planes ──────────────────────────────────────────────────────── */}
      <section className="sai-lp-seccion" id="planes">
        <Revelar>
          {/* Se reusa el panel de la app, no una copia. Un precio escrito dos
              veces es un precio que algún día dice dos cosas. */}
          <Planes
            titulo="Elige hasta dónde quieres llegar"
            entrada="Un pago, sin renovación. El acceso entra por código y no vence antes del parcial."
          />
        </Revelar>
      </section>
    </div>
  );
}

const HOJA = `
/* ── La píldora flotante ────────────────────────────────────────────────── */
.sai-lp-nav {
  position: sticky;
  top: 12px;
  z-index: 30;
  display: flex;
  justify-content: center;
  padding: 12px 20px 0;
  pointer-events: none;
}
.sai-lp-nav-caja {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 6px 6px 6px 20px;
  border-radius: 999px;
  /* Vidrio: el fondo de la página se ve a través, difuminado. Sin el
     «backdrop-filter» la píldora se vería como un recorte pegado encima. */
  background: color-mix(in srgb, var(--sai-color-papel) 72%, transparent);
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
  box-shadow: 0 0 0 1px var(--sai-color-filo), var(--sai-sombra-2);
}
.sai-lp-marca {
  display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
  white-space: nowrap;
}
.sai-lp-isotipo { display: block; width: 18px; height: 18px; color: var(--sai-color-tinta); }
.sai-lp-isotipo svg { width: 100%; height: 100%; display: block; }
.sai-lp-nav-enlace {
  display: inline-flex; align-items: center;
  min-height: 40px; padding: 0 12px;
  border-radius: 999px;
  text-decoration: none;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-texto-medio);
  transition: color var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-lp-nav-enlace:hover { color: var(--sai-color-tinta); }
}
.sai-lp-nav-cta {
  min-height: 40px; padding: 0 20px; border: 0;
  border-radius: 999px; cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
/* En el teléfono se van los dos enlaces: la marca y el botón de entrar son lo
   único que hay que poder tocar, y cuatro cosas en una píldora a 360 px la
   parten en dos renglones. */
@media (max-width: 560px) {
  .sai-lp-nav-enlace { display: none; }
}

.sai-lp {
  --lp-riel: 1px solid var(--sai-color-filo);
  max-width: var(--sai-espacio-columna);
  margin: 0 auto;
  /* Los rieles verticales enmarcan la columna. Es el recurso más barato de la
     referencia y el que más la identifica: la página deja de flotar y pasa a
     estar pautada. */
  border-left: var(--lp-riel);
  border-right: var(--lp-riel);
  box-sizing: border-box;
}
.sai-lp-seccion {
  padding: 72px 32px;
  /* El separador va ARRIBA y no abajo: así la última sección no cierra con una
     raya suelta bajo el contenido. */
  border-top: var(--lp-riel);
}
.sai-lp-seccion:first-child { border-top: 0; }

/* ── La revelación ──────────────────────────────────────────────────────── */
.sai-lp-revela {
  opacity: 0;
  transform: translateY(12px);
  transition:
    opacity var(--sai-tiempo-entrada) var(--sai-curva),
    transform var(--sai-tiempo-entrada) var(--sai-curva);
}
.sai-lp-revela[data-visible=si] { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .sai-lp-revela { opacity: 1; transform: none; transition: none; }
}

/* ── El chip de estado ──────────────────────────────────────────────────── */
.sai-lp-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--sai-color-papel);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-texto-medio);
}
/* El punto vivo. Menta es «verificado» y aquí significa lo mismo: el dato está
   corriendo, no es una etiqueta pintada. */
.sai-lp-punto {
  width: 8px; height: 8px; border-radius: 999px;
  background: var(--sai-color-menta-600);
  flex: none;
}
@media (prefers-reduced-motion: no-preference) {
  .sai-lp-punto { animation: sai-lp-late 2.4s ease-in-out infinite; }
}
@keyframes sai-lp-late {
  0%, 100% { opacity: 1; }
  50%      { opacity: .45; }
}

/* ── La palabra que se revela ───────────────────────────────────────────── */
.sai-lp-palabra {
  display: inline-block;
  /* «pre» para que la palabra no se parta, y el espacio queda FUERA del span
     animado: dentro, al desplazarse arrastraría el hueco y la frase se abriría
     de más a media animación. */
  white-space: pre;
  opacity: 0;
  transform: translateY(.36em);
  /* El desenfoque es lo que separa este efecto de un fundido cualquiera: la
     palabra llega enfocándose, no solo apareciendo. Va en «filter», que corre
     en el compositor igual que «transform». */
  filter: blur(6px);
  transition:
    opacity var(--sai-tiempo-entrada) var(--sai-curva),
    transform var(--sai-tiempo-entrada) var(--sai-curva),
    filter var(--sai-tiempo-entrada) var(--sai-curva);
}
.sai-lp-palabra[data-dentro=si] { opacity: 1; transform: none; filter: none; }
@media (prefers-reduced-motion: reduce) {
  .sai-lp-palabra { opacity: 1; transform: none; filter: none; transition: none; }
}

/* ── El titular a dos tonos ─────────────────────────────────────────────── */
.sai-lp-titular, .sai-lp-titulo {
  margin: 20px 0 0;
  display: grid;
  font-family: var(--sai-tipo-familia);
  /* Las medidas EXACTAS de la referencia, tomadas de su hoja calculada:
     peso 500, interlínea 0.95 y tracking −0.03em. La app va en peso 700, así
     que la portada es deliberadamente MÁS LIGERA que el producto — en la
     referencia el titular es enorme y ligero, y engordarlo a 700 a 76px lo
     convierte en un letrero.
     La interlínea es NEGATIVA: el renglón mide menos que la letra, y eso es
     lo que hace que las dos líneas se toquen y se lean como un bloque. */
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
  text-wrap: balance;
}
.sai-lp-titular { font-size: clamp(38px, 7.4vw, 76px); }
.sai-lp-titulo  { font-size: clamp(30px, 4.6vw, 48px); margin-top: 0; }
.sai-lp-tono-bajo { color: var(--sai-color-apagado); }
.sai-lp-tono-alto { color: var(--sai-color-tinta); }

.sai-lp-entrada {
  margin: 24px 0 0;
  max-width: var(--sai-tipo-medida);
  font-size: var(--sai-tipo-cuerpo-l);
  line-height: var(--sai-tipo-cuerpo-l-interlinea);
  color: var(--sai-color-texto-medio);
}
.sai-lp-entrada strong { color: var(--sai-color-tinta); font-weight: var(--sai-tipo-peso-titulo); }

/* ── Acciones ───────────────────────────────────────────────────────────── */
.sai-lp-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 32px; }
.sai-lp-boton {
  min-height: 52px;
  padding: 0 32px;
  border: 0;
  border-radius: var(--sai-radio-pildora);
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo);
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
  transition: transform var(--sai-tiempo-presion) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-lp-boton:hover { transform: translateY(-1px); }
}
.sai-lp-boton:active { transform: translateY(0) scale(.995); }
.sai-lp-enlace {
  display: inline-flex; align-items: center;
  min-height: 52px; padding: 0 20px;
  border-radius: var(--sai-radio-pildora);
  color: var(--sai-color-tinta);
  text-decoration: none;
  font-size: var(--sai-tipo-cuerpo);
  box-shadow: 0 0 0 1px var(--sai-color-borde);
}
.sai-lp-pie { margin: 20px 0 0; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado-claro); }

/* ── Los números ────────────────────────────────────────────────────────── */
.sai-lp-numeros { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 32px; }
.sai-lp-cifra {
  font-size: var(--sai-tipo-display-l);
  /* Peso 300 y no el 700 del display: es un dato. Todos los datos de esta app
     van ligeros, y un número en 700 al lado de un titular en 700 deja de
     leerse como dato. */
  font-weight: var(--sai-tipo-peso-dato);
  letter-spacing: var(--sai-tipo-interletra-dato);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-lp-cifra-pie { margin-top: 12px; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }

/* ── El mazo ────────────────────────────────────────────────────────────── */
.sai-lp-rejilla { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 20px; margin-top: 32px; }
.sai-lp-mazo {
  position: relative;
  padding: 24px;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-papel);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  height: 100%;
  box-sizing: border-box;
}
/* Las dos hojas que asoman. Adorno puro: pseudo-elementos, así que no entran
   al árbol de accesibilidad ni añaden nodos. Se estrechan y bajan, que es lo
   que las hace leer como un mazo y no como tres tarjetas mal alineadas. */
.sai-lp-mazo::before,
.sai-lp-mazo::after {
  content: "";
  position: absolute;
  left: 12px; right: 12px;
  bottom: -6px;
  height: var(--sai-radio-card);
  border-radius: 0 0 var(--sai-radio-card) var(--sai-radio-card);
  background: var(--sai-color-papel);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  z-index: -1;
}
.sai-lp-mazo::after { left: 24px; right: 24px; bottom: -12px; }

.sai-lp-mazo-titulo {
  margin: 0;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}
.sai-lp-mazo-cuerpo {
  margin: 12px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-texto-medio);
}

/* En el teléfono los rieles se van: dos líneas verticales pegadas al borde de
   la pantalla no enmarcan nada, solo estrechan. Y el aire de 72 baja a 44. */
@media (max-width: 720px) {
  .sai-lp { border-left: 0; border-right: 0; }
  .sai-lp-seccion { padding: 44px 20px; }
  .sai-lp-mazo::before, .sai-lp-mazo::after { display: none; }
}
`;
