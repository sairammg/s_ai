"use client";

import * as React from "react";
import Link from "next/link";
import { Apartar } from "@/components/inicio/apartar";
import { Activaciones } from "@/components/inicio/activaciones";
import { enlaceWhatsAppTexto } from "@/lib/planes";
import { CASOS_FARMADLE_ANUNCIO, PREGUNTAS } from "@/lib/banco";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * LA PORTADA · `sailab.com.mx`
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Migrada el 8 de septiembre de 2026 desde `sailab_landing.jsx`, el diseño
 * que Sairam trajo con movimiento: la apertura con manchas que siguen al
 * cursor, el caso del día jugable sin cuenta, la banda de temas, las seis
 * herramientas con su demo, los tres pasos, «Hecho desde la facultad», el
 * precio, las preguntas y el cierre. La estructura y las medidas son las
 * suyas; su hoja vive en `app/estilos/pantallas/portada.css` bajo `.sl` y
 * no en un `<style>`, que es la regla 2 del CLAUDE.md.
 *
 * ── Lo que se ajustó al portarla, y por qué ───────────────────────────────
 *
 *  · PRECIO. El diseño traía «$99 MXN al mes, cancela cuando quieras» como
 *    marcador. Eso no es lo que se vende: son dos planes por semestre, de un
 *    solo pago, que se piden por WhatsApp. Se dibujan los dos de `lib/planes`
 *    con la tarjeta del diseño; publicar el marcador habría sido mentirle al
 *    alumno en la única sección que cobra.
 *  · CIFRAS. «200 casos clínicos» pasa a «+150», como pidió Sairam para toda
 *    la app (`CASOS_FARMADLE_ANUNCIO`), y «553 reactivos» a `PREGUNTAS`, que
 *    es el número real del banco.
 *  · SIN FACULTAD NI SEMESTRE. El diseño nombraba a la UANL, «la facultad»
 *    y «sexto semestre». Sairam pidió quitar todo eso y presentarla como
 *    herramienta de repaso, no como material de una escuela: «Hecho para
 *    repasar», y sirve para el parcial o para el ENARM.
 *  · APARTAR. El diseño no traía formulario y esta portada sí lo tenía:
 *    es de donde salen los leads que Sairam contacta por WhatsApp. Se
 *    conserva, entre el precio y las preguntas, vestido con el mismo campo.
 *  · ENLACES. «Crear cuenta» va a `/entrar?modo=crear`, que abre la pestaña
 *    de alta. El Instagram es el real, @s.ai_lab; el correo del diseño era
 *    `#` y no se inventa.
 */

const ENLACES = {
  instagram: "https://www.instagram.com/s.ai_lab/",
  entrar: "/entrar",
  crear: "/entrar?modo=crear",
  privacidad: "/privacidad",
  terminos: "/terminos",
};

type Cifra = { n: number; prefijo?: string; etiqueta: string };
const CIFRAS: Cifra[] = [
  { n: Number(CASOS_FARMADLE_ANUNCIO.replace(/\D/g, "")) || 150, prefijo: "+", etiqueta: "casos clínicos" },
  { n: PREGUNTAS, etiqueta: "reactivos de práctica" },
  { n: 4, etiqueta: "pistas por caso" },
];

/* Tres casos reales del banco del Farmadle; el que se muestra cambia con el
   día del mes. Van embebidos a propósito: es la probadita pública, la que se
   resuelve sin cuenta, y no tiene que pasar por el muro. */
type CasoDemo = { id: string; materia: string; unidad: string; respuesta: string; opciones: string[]; pistas: string[]; cierre: string };
const CASOS_DEMO: CasoDemo[] = [
  {
    id: "T01-01", materia: "Farmacología", unidad: "Principios generales", respuesta: "Digoxina",
    opciones: ["Amiodarona", "Digoxina", "Verapamilo", "Litio"],
    pistas: [
      "Mujer de 78 años con fibrilación auricular y enfermedad renal crónica acude por náusea, vómito y \"ver todo amarillento\". Hace dos semanas le duplicaron un fármaco \"por el pulso rápido\"; FC 42 lpm, bloqueo AV de segundo grado y potasio 5.6. Sospechas que su diagnóstico es intoxicación por el fármaco que controla su frecuencia; nivel sérico 3.4 ng/mL (rango 0.8–2).",
      "Es un glucósido cardiaco con índice terapéutico cercano a 3; por eso requiere niveles séricos.",
      "Inhibe la ATPasa Na+/K+ y se elimina sin cambios por el riñón.",
      "Su antídoto son fragmentos Fab.",
    ],
    cierre: "Xantopsia, bradiarritmia con bloqueo AV e hiperkalemia tras subir la dosis en una paciente con enfermedad renal definen la intoxicación digitálica. El índice terapéutico cercano a 3 es la razón de medir niveles séricos.",
  },
  {
    id: "T07-01", materia: "Farmacología", unidad: "Sistema nervioso autónomo", respuesta: "Adrenalina",
    opciones: ["Salbutamol", "Hidrocortisona", "Adrenalina", "Difenhidramina"],
    pistas: [
      "Mujer de 30 años con prurito generalizado y \"garganta cerrada\" diez minutos después de comer mariscos. Habones, edema labial, sibilancias, PA 78/40 mmHg y FC 130 lpm. Sospechas que su diagnóstico es anafilaxia y aplicas una inyección intramuscular en el muslo.",
      "Es una catecolamina que activa a la vez receptores α1, β1 y β2.",
      "Se prefiere IM a la dilución 1:1000 (máximo 0.5 mg); antihistamínicos y esteroides son coadyuvantes.",
      "Es la catecolamina de la médula suprarrenal; existe en autoinyector.",
    ],
    cierre: "En la anafilaxia la adrenalina IM es la primera línea porque corrige a la vez la vasodilatación, el edema y el broncoespasmo. Antihistamínicos y esteroides solo acompañan.",
  },
  {
    id: "T23-01", materia: "Farmacología", unidad: "Renal y presión arterial", respuesta: "Enalapril",
    opciones: ["Amlodipino", "Hidroclorotiazida", "Metoprolol", "Enalapril"],
    pistas: [
      "Hombre de 52 años con diabetes tipo 2, PA de 150/92 mmHg y albuminuria de 120 mg/g, sin tos ni angioedema previos. Sospechas que su diagnóstico es hipertensión con nefropatía diabética incipiente e inicias el antihipertensivo de primera elección con efecto nefroprotector.",
      "Profármaco (éster) que las esterasas hepáticas convierten en el dicarboxilato inhibidor de la ECA: menos angiotensina II y aldosterona, más bradicinina.",
      "Vida media efectiva de 11 h; tos seca (10–20 %), hiperkalemia, elevación inicial de creatinina y angioedema raro.",
      "Contraindicado en embarazo y en estenosis bilateral de arteria renal; su forma IV es el único IECA parenteral.",
    ],
    cierre: "Los IECA son la primera elección en el hipertenso diabético con albuminuria: dilatan la arteriola eferente, bajan la presión intraglomerular y retrasan la nefropatía.",
  },
];

/* ── LOS PRECIOS DE LA PORTADA ──────────────────────────────────────────────
   Vienen de `sailab_landing (2).jsx`, tal cual: pago único en MXN, «anterior»
   es el precio tachado y los créditos de IA son el costo variable real. Una
   explicación con fuente cuesta 1 crédito; un mapa de estudio, 5. Ultra deja
   escoger el tamaño de la bolsa.

   OJO: son los precios que se ANUNCIAN. Lo que la app cobra por WhatsApp
   sigue en `lib/planes.ts` (Semestre completo y Semestre + tutor); cuando
   Sairam decida que estos tres son los que se venden, ahí es donde se cambia. */
const CREDITOS_POR_MAPA = 5;

type Bolsa = { n: number; precio: number; anterior?: number };
type Incluye = { t: string; v?: string; on?: boolean; no?: boolean };
type PlanLp = {
  id: "starter" | "plus" | "ultra"; nombre: string; para: string;
  destacado?: boolean; oscuro?: boolean; mejor?: boolean; descuento?: string;
  bolsas: Bolsa[]; ahorro?: number; nota?: string; incluye: Incluye[];
  acceso: { si: boolean; t: string; x: string };
};
const PLANES_LP: PlanLp[] = [
  {
    id: "starter", nombre: "Starter", para: "Para pasar el parcial que viene",
    bolsas: [{ n: 60, precio: 299 }],
    nota: "Un parcial de farmacología, el que tú elijas.",
    incluye: [
      { t: "Casos clínicos", v: "1 parcial" }, { t: "Reactivos de práctica", v: "1 parcial" }, { t: "Cálculo de dosis", v: "1 parcial" },
      { t: "Flashcards", v: "1 parcial" }, { t: "Explicaciones con fuente", v: "60 créditos" },
      { t: "Materias nuevas", no: true }, { t: "Banco ENARM", no: true }, { t: "Dudas con IA entrenada", no: true },
    ],
    acceso: { si: false, t: "Sin acceso al archivo completo", x: "Solo los casos, reactivos y tarjetas del parcial que elijas." },
  },
  {
    id: "plus", nombre: "Plus", para: "Para toda la materia", destacado: true, descuento: "-25%",
    bolsas: [{ n: 300, precio: 799, anterior: 1065 }],
    ahorro: 266,
    incluye: [
      { t: "Casos clínicos", v: "3 parciales", on: true }, { t: "Reactivos de práctica", v: "3 parciales", on: true }, { t: "Cálculo de dosis", v: "3 parciales", on: true },
      { t: "Flashcards", v: "3 parciales", on: true }, { t: "Explicaciones con fuente", v: "300 créditos", on: true },
      { t: "Materias nuevas", no: true }, { t: "Banco ENARM", no: true }, { t: "Dudas con IA entrenada", no: true },
    ],
    acceso: { si: true, t: "Acceso a farmacología completa", x: `Los tres parciales, el archivo de ${CASOS_FARMADLE_ANUNCIO} casos y todo lo que se agregue a la materia.` },
  },
  {
    id: "ultra", nombre: "Ultra", para: "Para llegar al ENARM con todo", oscuro: true, descuento: "-20%", mejor: true,
    bolsas: [{ n: 1000, precio: 1320, anterior: 1650 }, { n: 2500, precio: 1980, anterior: 2475 }, { n: 5000, precio: 3300, anterior: 4125 }],
    ahorro: 330,
    incluye: [
      { t: "Casos clínicos", v: "Completo", on: true }, { t: "Reactivos de práctica", v: "Completo", on: true }, { t: "Cálculo de dosis", v: "Completo", on: true },
      { t: "Flashcards", v: "Completo", on: true }, { t: "Explicaciones con fuente", v: "Bolsa a tu medida", on: true },
      { t: "Materias nuevas", v: "Incluidas", on: true }, { t: "Banco ENARM", v: "Al salir", on: true }, { t: "Dudas con IA entrenada", v: "Incluidas", on: true },
    ],
    acceso: { si: true, t: "Acceso a todas las materias", x: "Farmacología hoy; semiología, patología clínica y el banco ENARM en cuanto salgan, sin pagar de nuevo." },
  },
];
/* «¿No sabes qué plan elegir?»: una respuesta, un plan. */
const GUIA: { t: string; plan: PlanLp["id"] }[] = [
  { t: "Me falta un parcial", plan: "starter" },
  { t: "Quiero toda la materia", plan: "plus" },
  { t: "Voy hasta el ENARM", plan: "ultra" },
];

const TEMAS = [
  "Absorción", "Distribución", "Metabolismo y eliminación", "Farmacodinamia", "Vías y presentaciones", "Interacciones y RAM",
  "Catecolaminas", "Otros simpaticomiméticos", "Simpaticolíticos", "Parasimpaticomiméticos", "Parasimpaticolíticos",
  "Anticonvulsivantes", "Anestésicos", "Antidepresivos", "Ansiolíticos e hipnóticos", "AINE y gota", "Opioides", "Antihistamínicos",
  "Diuréticos", "Antihipertensivos",
];

type HerramientaId = "casos" | "reactivos" | "flashcards" | "dosis" | "explica" | "temario";
/* El tutor va PRIMERO —es la pestaña abierta al llegar— porque es lo que más
   llama la atención: Sairam, «pon el tutor al principio». Su demo escribe
   la respuesta con la fuente delante del alumno en cuanto la sección entra
   en pantalla. */
const HERRAMIENTAS: { id: HerramientaId; nombre: string; texto: string }[] = [
  { id: "explica", nombre: "Explicaciones con fuente", texto: "Pregunta lo que no quedó claro y recibe la respuesta con su referencia." },
  { id: "casos", nombre: "Casos clínicos", texto: "Un caso abierto cada día para todos y el archivo completo, por unidad y tema, para quien tiene cuenta." },
  { id: "reactivos", nombre: "Reactivos de práctica", texto: "Incisos donde no basta reconocer la respuesta, con la explicación de por qué las otras opciones no." },
  { id: "flashcards", nombre: "Flashcards", texto: "Repetición espaciada: lo que fallas vuelve pronto; lo que ya dominas, casi nunca." },
  { id: "dosis", nombre: "Cálculo de dosis", texto: "Ejercicios resueltos paso a paso, con las unidades como se piden en el examen." },
  { id: "temario", nombre: "Temario por parcial", texto: "El programa completo ordenado por parcial y unidad, con tu avance en cada tema." },
];

const PASOS = [
  { t: "Elige materia y bloque", d: "Farmacología hoy. Cada bloque trae sus unidades y temas, en el orden del programa." },
  { t: "Practica todos los días", d: "El caso del día, reactivos y cálculos. Cada error queda registrado, no perdido." },
  { t: "Repasa lo que fallaste", d: "Las flashcards regresan justo lo que se te escapó, cuando está por olvidarse." },
];

const PREGUNTAS_FRECUENTES = [
  { p: "¿Qué incluye mi plan?", r: "Starter trae un parcial de farmacología, el que elijas, con 60 créditos de IA. Plus trae la materia completa, los tres parciales y el archivo de casos, con 300 créditos. Ultra trae todas las materias, las nuevas en cuanto salgan y el banco ENARM, con una bolsa de créditos a tu medida y dudas con una IA entrenada en el banco. Los créditos son explicaciones con fuente del tutor de IA, que tiene la explicación del banco delante y la reformula en vez de inventarla." },
  { p: "¿Hay mensualidad?", r: `No. Cada plan es un pago único, sin renovaciones. Los créditos de IA son una bolsa fija que gastas a tu ritmo: una explicación con fuente cuesta 1 y un mapa de estudio, ${CREDITOS_POR_MAPA}.` },
  { p: "¿Qué materias hay?", r: "Hoy, farmacología. Semiología y patología clínica están en preparación y se van sumando con las mismas herramientas." },
  { p: "¿Funciona en el celular?", r: "Sí. Es una web app: entras desde el navegador del teléfono o la computadora, sin instalar nada." },
  { p: "¿Quién escribe el contenido?", r: "Cada caso y cada reactivo se redacta a partir de fuentes clínicas, cita su referencia y pasa por revisión antes de publicarse." },
];

const UNIDADES = [
  { n: "Principios generales", t: "6 temas", p: 1 },
  { n: "Sistema nervioso autónomo", t: "5 temas", p: 0.84 },
  { n: "Sistema nervioso central", t: "5 temas", p: 0.46 },
  { n: "Inflamación, dolor y alergia", t: "4 temas", p: 0.12 },
  { n: "Renal y presión arterial", t: "3 temas", p: 0 },
];

/* ── utilidades ─────────────────────────────────────────────────────────── */
const reducido = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useVisto<T extends HTMLElement>(umbral = 0.25, margen = "0px"): [React.RefObject<T>, boolean] {
  const ref = React.useRef<T>(null);
  const [visto, setVisto] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setVisto(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect(); } }, { threshold: umbral, rootMargin: margen });
    io.observe(el);
    return () => io.disconnect();
  }, [umbral, margen]);
  return [ref, visto];
}

/**
 * APARECE AL HACER SCROLL. Sairam: «poner efectos que conforme el usuario
 * haga scrolling se vayan apareciendo estas tarjetas».
 *
 * Cada pieza observa su propia entrada en pantalla —no la sección entera,
 * que en «Lo que hay adentro» mide una pantalla y media y haría entrar de
 * golpe lo que aún no se ve— y sube con un fundido corto. `i` escalona a las
 * hermanas de un mismo grupo (90 ms entre una y otra, en la hoja). El héroe
 * no lo usa: ya tiene su propia entrada al cargar. Con «menos movimiento»
 * la hoja lo apaga y todo está visible desde el principio.
 */
function Aparece({ i = 0, suave = false, umbral = 0.12, margen = "0px 0px -10% 0px", className = "", children }: {
  i?: number; suave?: boolean; umbral?: number; margen?: string; className?: string; children: React.ReactNode;
}) {
  const [ref, visto] = useVisto<HTMLDivElement>(umbral, margen);
  return (
    <div ref={ref} className={("aparece " + (suave ? "suave " : "") + className).trim()} data-visto={visto ? "si" : undefined} style={{ "--sl-i": i } as React.CSSProperties}>
      {children}
    </div>
  );
}

function Contador({ n, visto }: { n: number; visto: boolean }) {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    if (!visto) return;
    if (reducido()) { setV(n); return; }
    let raf = 0;
    const t0 = performance.now(), dur = 1400;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(n * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visto, n]);
  return <span>{v}</span>;
}

const Flecha = () => (
  <svg className="flecha" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Candado = () => (
  <svg className="candado" width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="4" y="10.5" width="16" height="11" rx="3" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
const Palomita = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cruz = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/* El logotipo de la casa —el lockup del sistema de diseño— en vez del círculo
   con el nombre en texto que traía el diseño. Sairam: «adjunta el logo de
   s.ai». Es el mismo archivo que usa el resto del sitio, en `public/assets`. */
function Marca() {
  return (
    <a className="marca" href="#inicio" aria-label="s.ai lab, inicio">
      <img src="/assets/logo/lockup-sai-lab-color.svg" alt="s.ai lab" width={334.9} height={73.8} decoding="async" />
    </a>
  );
}

/* ── navegación ─────────────────────────────────────────────────────────── */
function Nav({ onEntrar }: { onEntrar: () => void }) {
  const [pegada, setPegada] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  React.useEffect(() => {
    const f = () => setPegada(window.scrollY > 6);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  const enlaces: [string, string][] = [["#herramientas", "Herramientas"], ["#como-funciona", "Cómo funciona"], ["#precio", "Precio"]];
  return (
    <div className={"nav" + (pegada || menu ? " pegada" : "")}>
      <div className="wrap fila">
        <Marca />
        <nav className="enlaces" aria-label="Secciones">
          {enlaces.map(([h, t]) => <a key={h} href={h}>{t}</a>)}
        </nav>
        <div className="acciones">
          <button type="button" className="btn btn-line btn-sm" onClick={onEntrar}>Entrar</button>
          <Link className="btn btn-dark btn-sm" href={ENLACES.crear}>Crear cuenta</Link>
          <button type="button" className="menu-btn" aria-expanded={menu} aria-label={menu ? "Cerrar menú" : "Abrir menú"} onClick={() => setMenu((m) => !m)}>
            {menu ? <Cruz /> : (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M2 5h14M2 9h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            )}
          </button>
        </div>
      </div>
      {menu && (
        <div className="hoja-menu">
          <div className="wrap">
            {enlaces.map(([h, t]) => <a key={h} href={h} onClick={() => setMenu(false)}>{t}</a>)}
            <Link href={ENLACES.entrar} onClick={() => setMenu(false)}>Entrar</Link>
            <Link className="btn btn-dark" href={ENLACES.crear}>Crear cuenta gratis</Link>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── el caso de hoy (demo jugable) ──────────────────────────────────────── */
const MAX_INTENTOS = 2;

function CasoDemo() {
  const [i, setI] = React.useState(0);
  const [fallos, setFallos] = React.useState(0);
  const [elegidas, setElegidas] = React.useState<string[]>([]);
  const [estado, setEstado] = React.useState<"jugando" | "bien" | "mal">("jugando");
  const [tiembla, setTiembla] = React.useState<string | null>(null);
  /* > 0 cuando el alumno pidió otro caso: la primera pista también se destapa */
  const [vez, setVez] = React.useState(0);
  /* El índice se decide en un efecto y no al inicializar: depende de la fecha
     del navegador, que el servidor no comparte, y en el render de servidor
     rompería la hidratación. */
  React.useEffect(() => { setI(new Date().getDate() % CASOS_DEMO.length); }, []);

  const caso = CASOS_DEMO[i];
  const terminado = estado !== "jugando";
  const reveladas = terminado ? caso.pistas.length : 1 + fallos;
  const antes = 1 + fallos; // pistas ya visibles al terminar; las que faltan caen en cascada

  const reiniciar = (j = i) => { setI(j); setFallos(0); setElegidas([]); setEstado("jugando"); setTiembla(null); setVez((v) => v + 1); };
  const responder = (op: string) => {
    if (terminado || elegidas.includes(op)) return;
    setElegidas((e) => [...e, op]);
    if (op === caso.respuesta) { setEstado("bien"); return; }
    const f = fallos + 1;
    setFallos(f);
    setTiembla(op);
    if (f >= MAX_INTENTOS) setEstado("mal");
  };

  return (
    <div className="caso" aria-live="polite">
      <div className="cabeza">
        <div className="t"><i aria-hidden="true" />El caso de hoy</div>
        <div className="m">{caso.materia}, {caso.unidad.toLowerCase()}</div>
      </div>
      <div className="pistas" key={caso.id + "-" + vez}>
        {caso.pistas.map((p, k) => {
          if (k < reveladas) {
            const retraso = terminado && k >= antes ? (k - antes) * 170 + 140 : 0;
            return (
              <div key={caso.id + k} className={"pista" + (k > 0 || vez > 0 ? " viva" : "")}
                   style={retraso ? ({ "--sl-retraso": `${retraso}ms` } as React.CSSProperties) : undefined}>
                <span className="num">{k + 1}</span>
                <span>{p}</span>
              </div>
            );
          }
          return (
            <div key={caso.id + k} className={"pista sellada" + (k === reveladas ? " proxima" : "")}>
              <span className="num">{k + 1}</span>
              <span>{k === reveladas ? "Se revela con el siguiente fallo" : "Sellada"}</span>
              <Candado />
            </div>
          );
        })}
      </div>
      <div className="pregunta">
        <span>¿De qué fármaco se trata?</span>
        <span className="intentos">{terminado ? `${elegidas.length} de ${MAX_INTENTOS} intentos` : `Intento ${fallos + 1} de ${MAX_INTENTOS}`}</span>
      </div>
      <div className="opciones" role="group" aria-label="Opciones">
        {caso.opciones.map((op, k) => {
          const fallada = elegidas.includes(op) && op !== caso.respuesta;
          const bien = terminado && op === caso.respuesta;
          const apagada = terminado && !bien && !fallada;
          return (
            <button
              type="button"
              key={op}
              className={"opcion" + (fallada ? " fallada" : "") + (bien ? " bien" : "") + (apagada ? " apagada" : "") + (tiembla === op ? " tiembla" : "")}
              onClick={() => responder(op)}
              onAnimationEnd={() => { if (tiembla === op) setTiembla(null); }}
              disabled={terminado || fallada}
              aria-pressed={elegidas.includes(op)}
            >
              <b>{"ABCD"[k]}</b>{op}
            </button>
          );
        })}
      </div>
      {terminado && (
        <div className={"veredicto " + estado}>
          <div className="sello" aria-hidden="true">{estado === "bien" ? <Palomita /> : <Cruz />}</div>
          <div className="nombre">{caso.respuesta}</div>
          <div className="sub">{estado === "bien" ? `Lo resolviste con ${antes} ${antes === 1 ? "pista" : "pistas"}.` : "Era esta. Las pistas que faltaban ya están arriba."}</div>
          <p className="expl">{caso.cierre}</p>
          <div className="ctas">
            <Link className="btn btn-dark btn-sm" href={ENLACES.crear}>Entrar al laboratorio<Flecha /></Link>
            <span className="chico">Hay más de {CIFRAS[0].n} casos en el archivo.</span>
            <button type="button" className="enlace" onClick={() => reiniciar((i + 1) % CASOS_DEMO.length)}>Otro caso</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── apertura ───────────────────────────────────────────────────────────── */
function Hero() {
  const campo = React.useRef<HTMLDivElement>(null), manchas = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = campo.current, capa = manchas.current;
    if (!el || !capa || reducido() || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0, x = 0, y = 0;
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x = ((e.clientX - r.left) / r.width - 0.5) * 28;
      y = ((e.clientY - r.top) / r.height - 0.5) * 28;
      if (!raf) raf = requestAnimationFrame(() => { capa.style.transform = `translate(${x}px,${y}px)`; raf = 0; });
    };
    const salir = () => { capa.style.transform = ""; };
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerleave", salir);
    return () => { el.removeEventListener("pointermove", mover); el.removeEventListener("pointerleave", salir); cancelAnimationFrame(raf); };
  }, []);
  return (
    <header className="hero" id="inicio">
      <div className="wrap">
        <div className="campo" ref={campo}>
          <div className="manchas" ref={manchas} aria-hidden="true">
            <div className="mancha m1" /><div className="mancha m2" /><div className="mancha m3" />
          </div>
          <div className="grano" aria-hidden="true" />
          <div className="contenido hero-grid">
            <div>
              <h1><span>Cada materia.</span><span>Un solo</span><span>laboratorio.</span></h1>
              <p className="lead">Casos clínicos, reactivos difíciles, cálculo de dosis y repaso espaciado para estudiantes de medicina en México. Empieza con farmacología.</p>
              <div className="ctas">
                <Link className="btn btn-dark btn-lg" href={ENLACES.crear}>Crear cuenta gratis<Flecha /></Link>
                <a className="btn btn-line btn-lg" href="#herramientas">Ver las herramientas</a>
              </div>
              <p className="nota">Empieza por el caso de hoy: se resuelve sin cuenta.</p>
            </div>
            <CasoDemo />
          </div>
        </div>
      </div>
    </header>
  );
}

function Banda() {
  const grupo = (k: number) => (
    <div className="grupo" key={k} aria-hidden={k === 1 ? "true" : undefined}>
      {TEMAS.map((t) => <span key={t}>{t}</span>)}
    </div>
  );
  return (
    <div className="banda" aria-label="Temas de farmacología cubiertos">
      <div className="tira">{grupo(0)}{grupo(1)}</div>
    </div>
  );
}

/* ── herramientas: mini demos ───────────────────────────────────────────── */
function DemoCasos() {
  const fichas = [
    { u: "Principios generales", t: "Intoxicación digitálica", hoy: true },
    { u: "Sistema nervioso autónomo", t: "Anafilaxia", ok: true },
    { u: "Sistema nervioso central", t: "Estado epiléptico", ok: true },
    { u: "Inflamación, dolor y alergia", t: "Crisis de gota" },
    { u: "Renal y presión arterial", t: "Nefropatía diabética" },
    { u: "Sistema nervioso autónomo", t: "Crisis colinérgica" },
  ];
  return (
    <div className="demo">
      <div className="rotulo"><span>Archivo de casos, farmacología</span><span>{CASOS_FARMADLE_ANUNCIO} casos en 5 unidades</span></div>
      <div className="fichas">
        {fichas.map((f, k) => (
          <div key={f.t} className={"fichita" + (f.hoy ? " hoy" : "")} style={{ "--sl-retraso": `${k * 90}ms` } as React.CSSProperties}>
            <span className="u">{f.u}</span>
            <span className="t">{f.t}</span>
            <span className="estado"><i className={f.ok ? "ok" : ""} />{f.hoy ? "El caso de hoy" : f.ok ? "Resuelto" : "Pendiente"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DemoReactivos() {
  const ops = ["Hipokalemia", "Hiperkalemia", "Hipernatremia", "Hipocalcemia"];
  return (
    <div className="demo reactivo">
      <div className="rotulo"><span>Reactivo 14 de 20, principios generales</span><span>Por qué las otras no</span></div>
      <p className="enunciado">Paciente con fibrilación auricular y enfermedad renal desarrolla xantopsia y bloqueo AV tras duplicar su dosis de digoxina. ¿Qué alteración electrolítica esperas en la intoxicación aguda?</p>
      <div className="ops">
        {ops.map((o, k) => <div key={o} className={"op" + (k === 1 ? " ok" : "")}><b>{"ABCD"[k]}</b>{o}</div>)}
      </div>
      <p className="por">Con la ATPasa Na⁺/K⁺ inhibida, el potasio se queda fuera de la célula: la intoxicación aguda cursa con hiperkalemia. La hipokalemia es un precipitante de la toxicidad, no una consecuencia.</p>
    </div>
  );
}

function DemoFlashcards() {
  const [vuelta, setVuelta] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setVuelta(true), 1200); return () => clearTimeout(t); }, []);
  return (
    <div className="demo flash">
      <div className="rotulo"><span>Repaso de hoy, 12 tarjetas</span><span>Tarjeta 3</span></div>
      <div className="escena">
        <div className={"carta" + (vuelta ? " vuelta" : "")} role="button" tabIndex={0} aria-label={vuelta ? "Ver pregunta" : "Ver respuesta"}
          onClick={() => setVuelta((v) => !v)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setVuelta((v) => !v); } }}>
          <div className="cara">
            <span className="lbl">Pregunta</span>
            <span className="txt">¿Cuál es el antídoto específico de la intoxicación digitálica?</span>
          </div>
          <div className="cara dorso">
            <span className="lbl">Respuesta</span>
            <span className="txt">Fragmentos Fab antidigoxina. Corrigen también la hiperkalemia al reactivar la ATPasa.</span>
          </div>
        </div>
      </div>
      <div className="calif" aria-label="Califica la tarjeta">
        <button type="button">Otra vez<small>en 1 minuto</small></button>
        <button type="button">Bien<small>en 3 días</small></button>
        <button type="button">Fácil<small>en 2 semanas</small></button>
      </div>
      <p className="chico pie">Toca la tarjeta para voltearla.</p>
    </div>
  );
}

function DemoDosis() {
  const pasos: [string, string][] = [
    ["Dosis total", "5 mg/kg × 70 kg = 350 mg"],
    ["Concentración de la ampolleta", "500 mg ÷ 10 mL = 50 mg/mL"],
    ["Volumen a administrar", "350 mg ÷ 50 mg/mL = 7 mL"],
  ];
  return (
    <div className="demo dosis">
      <div className="rotulo"><span>Ejercicio 4, cálculo de dosis</span><span>Paso a paso</span></div>
      <p className="prob">Paciente de 70 kg. Indicación: 5 mg/kg por vía IV. Presentación: ampolleta de 500 mg en 10 mL. ¿Cuántos mililitros administras?</p>
      <div className="pasos">
        {pasos.map(([t, r], k) => (
          <div key={t} className="paso" style={{ "--sl-retraso": `${300 + k * 400}ms` } as React.CSSProperties}><span>{t}</span><b>{r}</b></div>
        ))}
      </div>
      <div className="res"><span className="n">7 mL</span><span className="chico">de la ampolleta, en una jeringa de 10 mL</span></div>
    </div>
  );
}

function DemoExplica() {
  const [fase, setFase] = React.useState(0);
  React.useEffect(() => {
    const a = setTimeout(() => setFase(1), 500), b = setTimeout(() => setFase(2), 1900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <div className="demo">
      <div className="rotulo"><span>Explicar</span><span>Siempre con la fuente</span></div>
      <div className="chat">
        <div className="burbuja yo">¿Por qué la intoxicación por digoxina causa hiperkalemia si la hipokalemia la empeora?</div>
        {fase === 1 && <div className="escribe" aria-label="Escribiendo"><i /><i /><i /></div>}
        {fase === 2 && (
          <div className="burbuja lab">
            Son dos momentos distintos. La digoxina inhibe la ATPasa Na⁺/K⁺; en sobredosis aguda, el potasio deja de entrar a las células y se acumula en plasma. La hipokalemia crónica, en cambio, deja libres más sitios de la bomba para que la digoxina se una, y por eso potencia su efecto tóxico.
            <div className="fuentes"><span className="fuente">Goodman &amp; Gilman, 14.ª ed.</span><span className="fuente">Harrison, 21.ª ed.</span></div>
          </div>
        )}
      </div>
    </div>
  );
}

function DemoTemario() {
  const [montado, setMontado] = React.useState(false);
  React.useEffect(() => { const r = requestAnimationFrame(() => setMontado(true)); return () => cancelAnimationFrame(r); }, []);
  return (
    <div className={"demo temario" + (montado ? " montado" : "")}>
      <div className="rotulo"><span>Farmacología, parcial 1</span><span>Tu avance</span></div>
      {UNIDADES.map((u) => (
        <div key={u.n} className="fila">
          <div><div className="nom">{u.n}</div><div className="sub">{u.t}</div></div>
          <div className="barra"><i style={{ "--p": u.p } as React.CSSProperties} /></div>
          <div className="pct">{Math.round(u.p * 100)}%</div>
        </div>
      ))}
    </div>
  );
}

const DEMOS: Record<HerramientaId, () => JSX.Element> = { casos: DemoCasos, reactivos: DemoReactivos, flashcards: DemoFlashcards, dosis: DemoDosis, explica: DemoExplica, temario: DemoTemario };

/* ── LA SECCIÓN SE CUENTA CON EL SCROLL ──────────────────────────────────
   Sairam: «necesito que se revele el mockup de al lado junto con la card y
   su texto, o sea conforme scrolleo». El bloque —índice y escenario— se
   queda fijo mientras la página baja por una pista de `n` tramos; cada tramo
   activa la herramienta siguiente: su tarjeta abre el texto y el escenario
   cambia al mockup de esa herramienta, que se monta de nuevo y corre su
   animación. Picar una tarjeta te lleva a su tramo. En el teléfono, o en una
   ventana baja, no hay pista: la fila de píldoras y el clic, como el diseño. */
const TRAMO_VH = 60;

function fijaPista() {
  return window.matchMedia("(min-width: 901px) and (min-height: 640px)").matches;
}

function Herramientas() {
  const [on, setOn] = React.useState<HerramientaId>(HERRAMIENTAS[0].id);
  const Demo = DEMOS[on];
  const activa = HERRAMIENTAS.find((h) => h.id === on) ?? HERRAMIENTAS[0];
  const n = HERRAMIENTAS.length;
  const pista = React.useRef<HTMLDivElement>(null);
  /* La demo se monta al llegar, no al cargar la página: su movimiento —el
     tutor escribiendo, las fichas entrando— tiene que ocurrir delante del
     alumno, no haber pasado ya cuando baja hasta aquí. */
  const [escRef, escVisto] = useVisto<HTMLDivElement>(0.2);

  React.useEffect(() => {
    const el = pista.current;
    if (!el) return;
    let raf = 0;
    const leer = () => {
      raf = 0;
      if (!fijaPista()) return;
      const r = el.getBoundingClientRect();
      const recorrido = r.height - window.innerHeight;
      if (recorrido <= 0) return;
      const p = Math.min(1, Math.max(0, -r.top / recorrido));
      const k = Math.min(n - 1, Math.floor(p * n));
      setOn(HERRAMIENTAS[k].id);
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(leer); };
    leer();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); cancelAnimationFrame(raf); };
  }, [n]);

  /* Picar una tarjeta: en la pista, lleva al centro de su tramo y el scroll
     hace el resto; sin pista, activa y ya. */
  const irA = (id: HerramientaId) => {
    const el = pista.current;
    const k = HERRAMIENTAS.findIndex((h) => h.id === id);
    if (!el || !fijaPista() || k < 0) { setOn(id); return; }
    const r = el.getBoundingClientRect();
    const recorrido = r.height - window.innerHeight;
    window.scrollTo({ top: r.top + window.scrollY + ((k + 0.5) / n) * recorrido, behavior: reducido() ? "auto" : "smooth" });
  };

  return (
    <section id="herramientas">
      <div className="wrap">
        <Aparece>
          <h2 className="titulo">Las herramientas</h2>
          <p className="lead">Seis formas de trabajar la misma materia con el mismo temario del parcial. Baja para verlas una por una.</p>
        </Aparece>
        <div className="pista-scroll" ref={pista} style={{ "--sl-n": n, "--sl-tramo": `${TRAMO_VH}vh` } as React.CSSProperties}>
          <div className="herr">
            <div className="indice" role="tablist" aria-label="Herramientas">
              {HERRAMIENTAS.map((h, k) => (
                <Aparece key={h.id} i={k} className="desde-izq" umbral={0.25} margen="0px 0px -15% 0px">
                  <button type="button" role="tab" aria-selected={on === h.id} className={"item" + (on === h.id ? " on" : "")} onClick={() => irA(h.id)}>
                    <span className="n"><i aria-hidden="true" />{h.nombre}</span>
                    <span className="d">{h.texto}</span>
                  </button>
                </Aparece>
              ))}
              {/* LO QUE VIENE. Fuera del recorrido a propósito: no es un tramo
                  ni cambia el escenario, solo anuncia. Sairam: «añade:
                  próximamente un apartado de simulacros». */}
              <Aparece i={HERRAMIENTAS.length} className="desde-izq" umbral={0.25} margen="0px 0px -15% 0px">
                <div className="item proximo" aria-disabled="true">
                  <span className="n"><i aria-hidden="true" />Simulacros<span className="pill">Próximamente</span></span>
                  <span className="d">Exámenes completos con tiempo, con el formato del parcial y del ENARM.</span>
                </div>
              </Aparece>
            </div>
            <Aparece i={2} suave className="desde-der" umbral={0.25} margen="0px 0px -15% 0px">
              <p className="desc-movil">{activa.texto}</p>
              <div className="escenario" role="tabpanel" ref={escRef}>
                {escVisto && <Demo key={on} />}
              </div>
            </Aparece>
          </div>
        </div>
      </div>
    </section>
  );
}

function ComoFunciona() {
  const [ref, visto] = useVisto<HTMLDivElement>(0.3);
  return (
    <section id="como-funciona">
      <div className="wrap">
        <Aparece>
          <h2 className="titulo">Cómo funciona</h2>
          <p className="lead">Tres pasos que se repiten cada semana del semestre.</p>
        </Aparece>
        <div className={"pasos3" + (visto ? " visto" : "")} ref={ref}>
          <svg className="linea" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="1" x2="100" y2="1" pathLength="1" />
          </svg>
          {PASOS.map((p, k) => (
            <Aparece className="paso3" key={p.t} i={k}>
              <div className="num">{k + 1}</div>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </Aparece>
          ))}
        </div>
      </div>
    </section>
  );
}

function Adentro() {
  const [ref, visto] = useVisto<HTMLDivElement>(0.3);
  return (
    <section>
      <div className="wrap">
        <div className="adentro aparece suave" ref={ref} data-visto={visto ? "si" : undefined}>
          <div>
            <span className="blob grande" aria-hidden="true" />
            <h2 className="titulo">Hecho por un estudiante, para estudiantes.</h2>
          </div>
          <div>
            <p>s.ai lab lo hace Sairam, estudiante de medicina. Lo empezó porque le hubiera gustado tener más tiempo para comprender la farmacología: no memorizarlo todo, sino conectar la información.</p>
            <p>Cada caso y cada reactivo parte de guías de práctica clínica y libros de texto, cita su fuente y pasa por revisión antes de publicarse. Empezó como una calculadora de dosis; hoy es una herramienta de repaso completa de farmacología, para el parcial o para el ENARM, y semiología y patología clínica vienen después.</p>
            <div className="cifras">
              {CIFRAS.map((c) => (
                <div className="cifra" key={c.etiqueta}>
                  <div className="n">{c.prefijo}<Contador n={c.n} visto={visto} /></div>
                  <div className="e">{c.etiqueta}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/* Tuerce el número de un precio al nuevo (el selector de bolsa de Ultra). */
function useTween(valor: number, dur = 450) {
  const [v, setV] = React.useState(valor);
  const prev = React.useRef(valor);
  React.useEffect(() => {
    const desde = prev.current, hasta = valor;
    prev.current = valor;
    if (desde === hasta || reducido()) { setV(hasta); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(desde + (hasta - desde) * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [valor, dur]);
  return v;
}

const Tick = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Equis = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
);
const Chispa = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9L19 15z" /></svg>
);

function Plan({ plan, paraTi }: { plan: PlanLp; paraTi: boolean }) {
  const [b, setB] = React.useState(0);
  const bolsa = plan.bolsas[b];
  const precio = useTween(bolsa.precio);
  const anterior = useTween(bolsa.anterior || 0);
  const clase = "plan " + plan.id + (paraTi ? " para-ti" : "");
  return (
    <article className={clase} id={"plan-" + plan.id} aria-label={"Plan " + plan.nombre}>
      {paraTi && <span className="insignia parati">Para ti</span>}
      <div className="cima">
        <span className="nombre">{plan.nombre}</span>
        {plan.descuento && <span className="insignia">{plan.descuento}</span>}
        {plan.mejor && <span className="insignia mejor">Mejor oferta</span>}
      </div>
      <p className="para">{plan.para}</p>
      <div className="creditos">
        <div className="n"><Chispa />{fmt(bolsa.n)} créditos de IA</div>
        <div className="eq">
          <span>= {fmt(bolsa.n)} explicaciones con fuente</span>
          <span>~ {fmt(Math.round(bolsa.n / CREDITOS_POR_MAPA))} mapas de estudio</span>
        </div>
        {plan.bolsas.length > 1 ? (
          <div className="bolsa" role="group" aria-label="Tamaño de la bolsa de créditos">
            <span className="cursor" aria-hidden="true" style={{ "--sl-bolsa": b } as React.CSSProperties} />
            {plan.bolsas.map((x, k) => (
              <button type="button" key={x.n} className={k === b ? "on" : ""} aria-pressed={k === b} onClick={() => setB(k)}>{fmt(x.n)}</button>
            ))}
          </div>
        ) : (
          <div className="fija"><Tick />Bolsa fija de {fmt(bolsa.n)} créditos, se gasta a tu ritmo</div>
        )}
      </div>
      <div className="cuota">
        {bolsa.anterior ? <s aria-label={"Antes " + fmt(bolsa.anterior)}>${fmt(anterior)}</s> : null}
        <span className="m">${fmt(precio)}</span>
        <span className="p">MXN, pago único</span>
      </div>
      {/* A WHATSAPP, NO A CREAR CUENTA. «Consigue Plus» mandaba a `/entrar?modo=crear`
          y ahí se perdía la venta: el plan se cobra por WhatsApp, así que el
          botón abre el chat con el plan, la bolsa y el precio ya escritos.
          Sairam, 12 de septiembre de 2026. Enlace de verdad y no `window.open`,
          que el teléfono a veces bloquea. */}
      <a
        className={"btn btn-lg " + (plan.oscuro ? "btn-sol" : plan.destacado ? "btn-dark" : "btn-line")}
        href={enlaceWhatsAppTexto([
          `Hola, quiero el plan «${plan.nombre}» de s.ai lab.`,
          "",
          `${plan.nombre} — $${fmt(bolsa.precio)} MXN, ${fmt(bolsa.n)} créditos de IA.`,
          "Pago por transferencia: ¿me pasas tu cuenta o CLABE?",
          "",
          "— Enviado desde www.sailab.com.mx",
        ])}
        target="_blank"
        rel="noopener"
      >
        Consigue {plan.nombre}
      </a>
      <p className="ahorro">{plan.ahorro ? <><b>Ahorra ${fmt(plan.ahorro)}</b> comparado con el precio normal</> : plan.nota}</p>
      <div className="incluye">
        {plan.incluye.map((f) => (
          <div key={f.t} className={"fila" + (f.no ? " no" : "")}>
            {f.no ? <Equis /> : <Tick />}
            <span>{f.t}</span>
            {f.v && <span className={"pill" + (f.on ? " on" : "")}>{f.v}</span>}
          </div>
        ))}
      </div>
      <div className={"acceso" + (plan.acceso.si ? " si" : "")}>
        <div className="t">{plan.acceso.t}</div>
        <div className="x">{plan.acceso.x}</div>
      </div>
    </article>
  );
}

/* ── LAS TARJETAS, APILADAS CON EL SCROLL ────────────────────────────────
   El diseño las ponía en tres columnas. Sairam: «acomoda las tarjetas encima
   de otra con efecto de scroll reveal de cada plan». Cada plan es una capa
   pegajosa con un escalón de 22 px respecto a la anterior: al bajar, Plus
   sube y se acomoda encima de Starter, y Ultra encima de Plus, dejando
   asomar el canto de las de abajo. Cada una entra además con la aparición
   de la página. `Aparece` es el envoltorio pegajoso. */
function Precio() {
  const [guia, setGuia] = React.useState<PlanLp["id"] | null>(null);
  const elegir = (g: { plan: PlanLp["id"] }) => {
    const nuevo = guia === g.plan ? null : g.plan;
    setGuia(nuevo);
    if (nuevo) {
      const el = document.getElementById("plan-" + nuevo);
      el?.scrollIntoView?.({ behavior: reducido() ? "auto" : "smooth", block: "center" });
    }
  };
  return (
    <section id="precio" className="centro">
      <div className="wrap">
        <Aparece>
          <h2 className="titulo">Un pago, sin mensualidades.</h2>
          <p className="lead">Tres planes según cuánto te falta: un parcial, toda la materia o el camino hasta el ENARM.</p>
        </Aparece>
        <Aparece i={1} className="precios-barra">
          <div className="unico"><b>Pago único</b>Sin renovaciones ni tarjeta guardada</div>
          <div className="guia" role="group" aria-label="¿No sabes qué plan elegir?">
            <span>¿No sabes cuál?</span>
            {GUIA.map((g) => <button type="button" key={g.plan} className={"chip" + (guia === g.plan ? " on" : "")} aria-pressed={guia === g.plan} onClick={() => elegir(g)}>{g.t}</button>)}
          </div>
        </Aparece>
        <div className="planes">
          {PLANES_LP.map((p, k) => (
            <Aparece key={p.id} i={k} className="capa" umbral={0.2} margen="0px 0px -12% 0px">
              <Plan plan={p} paraTi={guia === p.id} />
            </Aparece>
          ))}
        </div>
        <p className="chico precios-pie">Precios en pesos mexicanos. Los créditos de IA son el único costo variable: una explicación con fuente cuesta 1, un mapa de estudio, {CREDITOS_POR_MAPA}.</p>
      </div>
    </section>
  );
}

/* ── CLASES ─────────────────────────────────────────────────────────────────
   Pedido de Sairam el 29 de septiembre de 2026: clases pregrabadas o
   individuales, 12 personalizadas en el semestre, de $2,100 a $1,500. Va
   aparte de los tres planes porque no es banco ni créditos: es tiempo con
   alguien. Se cobra igual que los planes, por WhatsApp. */
const CLASES = {
  nombre: "Clases del semestre",
  para: "Para cuando practicar no basta y necesitas que alguien te lo explique",
  clases: 12,
  precio: 1500,
  anterior: 2100,
  incluye: [
    "12 clases personalizadas en el semestre",
    "Pregrabadas, para verlas a tu ritmo, o individuales, en vivo contigo",
    "Sobre los temas que a ti se te atoran",
    "Se agendan por WhatsApp",
  ],
};

function Clases() {
  const descuento = Math.round((1 - CLASES.precio / CLASES.anterior) * 100);
  return (
    <section id="clases" className="clases-sec">
      <div className="wrap">
        <Aparece className="centro">
          <h2 className="titulo">¿Prefieres que te lo expliquen?</h2>
          <p className="lead">Clases pregrabadas o individuales, sobre lo que a ti te cuesta.</p>
        </Aparece>
        <Aparece i={1}>
          <article className="clases" aria-label={CLASES.nombre}>
            <div className="izq">
              <div className="cima">
                <span className="nombre">{CLASES.nombre}</span>
                <span className="insignia">-{descuento}%</span>
              </div>
              <p className="para">{CLASES.para}</p>
              <ul className="lista">
                {CLASES.incluye.map((t) => <li key={t}><Tick />{t}</li>)}
              </ul>
            </div>
            <div className="der">
              <div className="cuota">
                <s aria-label={"Antes " + fmt(CLASES.anterior)}>${fmt(CLASES.anterior)}</s>
                <span className="m">${fmt(CLASES.precio)}</span>
                <span className="p">MXN, el semestre</span>
              </div>
              <a
                className="btn btn-dark btn-lg"
                href={enlaceWhatsAppTexto([
                  "Hola, quiero las clases del semestre de s.ai lab.",
                  "",
                  `${CLASES.nombre} — $${fmt(CLASES.precio)} MXN, ${CLASES.clases} clases personalizadas.`,
                  "Pago por transferencia: ¿me pasas tu cuenta o CLABE?",
                  "",
                  "— Enviado desde www.sailab.com.mx",
                ])}
                target="_blank"
                rel="noopener"
              >
                Quiero mis clases<Flecha />
              </a>
              <p className="ahorro"><b>Ahorra ${fmt(CLASES.anterior - CLASES.precio)}</b> comparado con el precio normal</p>
            </div>
          </article>
        </Aparece>
      </div>
    </section>
  );
}

function Preguntas() {
  const [abierta, setAbierta] = React.useState(0);
  return (
    <section className="centro">
      <div className="wrap">
        <Aparece><h2 className="titulo">Preguntas frecuentes</h2></Aparece>
        <div className="faq">
          {PREGUNTAS_FRECUENTES.map((q, k) => (
            <Aparece key={q.p} className={"preg" + (abierta === k ? " abierta" : "")} i={k}>
              <button type="button" aria-expanded={abierta === k} aria-controls={`resp-${k}`} onClick={() => setAbierta(abierta === k ? -1 : k)}>
                <span>{q.p}</span>
                <span className="chev" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </span>
              </button>
              <div className="resp" id={`resp-${k}`}><div><p>{q.r}</p></div></div>
            </Aparece>
          ))}
        </div>
      </div>
    </section>
  );
}

function Final({ onEntrar }: { onEntrar: () => void }) {
  return (
    <section className="final">
      <div className="wrap">
        <Aparece className="campo" suave>
          <div className="manchas" aria-hidden="true"><div className="mancha m1" /><div className="mancha m2" /><div className="mancha m3" /></div>
          <div className="grano" aria-hidden="true" />
          <div className="contenido">
            <h2>El caso de hoy ya está listo.</h2>
            <p>Resuélvelo arriba y, si te quedaste con ganas de más, en el archivo hay cientos.</p>
            <div className="ctas">
              <Link className="btn btn-dark btn-lg" href={ENLACES.crear}>Crear cuenta gratis<Flecha /></Link>
              <button type="button" className="btn btn-line btn-lg" onClick={onEntrar}>Ya tengo cuenta</button>
            </div>
          </div>
        </Aparece>
        <footer>
          <Marca />
          <nav aria-label="Enlaces del pie">
            <a href={ENLACES.instagram} target="_blank" rel="noopener">Instagram</a>
            <Link href={ENLACES.privacidad}>Aviso de privacidad</Link>
            <Link href={ENLACES.terminos}>Términos y condiciones</Link>
            <Link href={ENLACES.entrar}>Entrar</Link>
          </nav>
          <span>Hecho en Monterrey, México</span>
        </footer>
      </div>
    </section>
  );
}

export function Landing({ onEntrar }: { onEntrar?: () => void }) {
  const entrar = onEntrar ?? (() => { window.location.href = ENLACES.entrar; });
  return (
    <div className="sl">
      <Nav onEntrar={entrar} />
      <Hero />
      <div className="wrap"><Banda /></div>
      <Herramientas />
      <ComoFunciona />
      <Adentro />
      <Precio />
      <Clases />
      <section id="apartar" className="apartar">
        <div className="wrap"><Aparece suave><Apartar /></Aparece></div>
      </section>
      <Preguntas />
      <Final onEntrar={entrar} />
      <Activaciones />
    </div>
  );
}
