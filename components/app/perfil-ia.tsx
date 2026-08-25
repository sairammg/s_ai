"use client";

import * as React from "react";
import { Button, Card, TextField, Textarea } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import { Acomoda, Aparece, ProveedorMovimiento } from "@/components/app/movimiento";
import { useModo } from "@/components/app/shell";
import { useAcento, ACENTOS, MuestraAcento, EstilosAcento } from "@/components/app/apariencia";

/**
 * «Déjalo a tu manera»: la configuración que contesta el alumno al entrar.
 *
 * Una pregunta por pantalla y las de opción avanzan solas al tocar. Se
 * contesta el día que se abre la cuenta, cuando nadie tiene ganas de llenar un
 * formulario: si pide dos minutos, se salta, y un asistente sin configurar es
 * el que estábamos tratando de arreglar.
 *
 * Todo lo que se pregunta aquí cambia algo. Una pregunta que no cambia nada no
 * es configuración, es una encuesta — y esa se contesta una vez y ya nadie
 * vuelve. Los pasos 4 y 5 lo enseñan literalmente: debajo de las opciones hay
 * una respuesta de ejemplo que se reescribe con lo que eliges.
 *
 * ── POR QUÉ SON SEIS PASOS Y NO OCHO ──────────────────────────────────────
 * Se pidieron tres cosas nuevas —tema, acento y nombre del tutor— y meterlas
 * como tres pasos más habría dejado un cuestionario de ocho preguntas en el
 * primer minuto de uso, que es exactamente lo que este archivo lleva
 * advirtiendo desde que se escribió. Van agrupadas donde ya tienen sentido:
 * tema y acento son la misma pregunta («¿cómo lo quieres ver?») y se resuelven
 * de un vistazo; tu nombre y el del tutor son la misma pregunta también
 * («¿cómo nos decimos?»). Seis pasos, uno más que antes.
 *
 * ── POR QUÉ LA APARIENCIA VA PRIMERO ──────────────────────────────────────
 * Porque es la única que se ve al instante. Cambia la pantalla entera debajo
 * de la mano del alumno, y eso enseña —sin decirlo— que lo que contesta aquí
 * sirve para algo. Las cinco de después piden confianza; ésta la gana.
 *
 * ── LA INTRO SE FUE ───────────────────────────────────────────────────────
 * Había una card de bienvenida antes del paso 1. Ahora el saludo escrito a
 * mano vive en `bienvenida.tsx` y va delante, así que dejarla habría sido dar
 * la bienvenida dos veces seguidas — el mismo error de «cuatro pantallas en el
 * primer segundo» que ya arregló `aplicacion.tsx`. El «Ahorita no» se mudó al
 * pie de la primera pregunta, que es donde sigue haciendo falta.
 */

export type Perfil = {
  nombre: string | null;
  tutor: string | null;
  atora: string[];
  estilo: string | null;
  largo: string | null;
  notas: string | null;
};

const ATORAS = [
  { v: "calculos", t: "Los cálculos", d: "dosis, diluciones, concentraciones" },
  { v: "mecanismos", t: "Los mecanismos", d: "cómo actúa el fármaco y por qué" },
  { v: "nombres", t: "Los nombres", d: "familias, sufijos, cuál es cuál" },
  { v: "adversos", t: "Los adversos", d: "efectos, contraindicaciones, interacciones" },
  { v: "casos", t: "Los casos", d: "aterrizar la teoría en un paciente" },
];

const ESTILOS = [
  { v: "analogia", t: "Con una analogía", d: "«es como una alcancía más grande»" },
  { v: "contraste", t: "Comparando", d: "«a diferencia de la morfina, esta…»" },
  { v: "literal", t: "Paso a paso", d: "sin rodeos, en el orden que pasa" },
  { v: "regla", t: "Con una regla", d: "algo corto que se te quede para el examen" },
];

const LARGOS = [
  { v: "corto", t: "Al grano", d: "lo mínimo para entenderlo" },
  { v: "normal", t: "Normal", d: "la idea con su porqué" },
  { v: "amplio", t: "Con contexto", d: "de dónde sale y con qué se conecta" },
];

const TEMAS = [
  { v: "claro", t: "Claro", d: "arena cálida" },
  { v: "nocturno", t: "Nocturno", d: "tierra quemada" },
];

/**
 * La respuesta de ejemplo, para que «cada pregunta cambia algo» se vea y no
 * se prometa. Es farmacología de verdad —propranolol no selectivo y riesgo de
 * broncoespasmo— y no texto de relleno: un ejemplo falso en la primera
 * pantalla enseña que la app rellena huecos, que es justo lo contrario de lo
 * que vende.
 */
const EJEMPLO: Record<string, { corto: string; normal: string }> = {
  analogia: {
    corto: "el propranolol también le suelta la puerta al bronquio, porque no distingue β1 de β2.",
    normal:
      "piensa en el receptor β2 del bronquio como la mano que mantiene la puerta abierta. El propranolol no distingue β1 de β2, así que también le suelta esa puerta.",
  },
  contraste: {
    corto: "a diferencia del metoprolol, el propranolol también bloquea el β2 del bronquio.",
    normal:
      "el metoprolol va sobre todo al β1 del corazón; el propranolol bloquea β1 y β2, y el β2 es el que mantiene abierto el bronquio. Ahí está toda la diferencia.",
  },
  literal: {
    corto: "1) Bloquea β1 y β2. 2) Sin β2 no hay broncodilatación. 3) Riesgo de broncoespasmo.",
    normal:
      "1) El propranolol bloquea β1 y β2. 2) En el bronquio, el β2 broncodilata. 3) Al bloquearlo se pierde esa broncodilatación. 4) De ahí el riesgo de broncoespasmo.",
  },
  regla: {
    corto: "«beta bloqueador sin apellido, bronquio comprometido».",
    normal:
      "quédate con esto: «beta bloqueador sin apellido, bronquio comprometido». Si no dice que es selectivo, bloquea también el β2 que mantiene abierto el bronquio.",
  },
};

const COLA =
  " Por eso en un paciente con asma se prefiere un β1 selectivo, y aun así con vigilancia.";

function ejemplo(estilo: string, largo: string, nombre: string, tutor: string) {
  const base = EJEMPLO[estilo];
  if (!base) return "Elige una forma arriba y esta respuesta se reescribe.";
  const hola = nombre.trim() ? nombre.trim().split(" ")[0] + ", " : "";
  const cuerpo =
    largo === "corto" ? base.corto : base.normal + (largo === "amplio" ? COLA : "");
  return "« " + hola + cuerpo + " »  — " + (tutor.trim() || "tu tutor");
}

/**
 * Una opción del cuestionario.
 *
 * ── LA FORMA DICE CUÁNTAS PUEDES ELEGIR ───────────────────────────────────
 * Redonda = una sola; cuadrada = las que quieras. Es la convención de
 * cualquier formulario desde hace treinta años y no hay que explicarla.
 *
 * Antes las cinco preguntas se veían idénticas, así que «¿Qué se te dificulta
 * más?» —la única de selección múltiple— no daba ninguna pista: el alumno
 * tocaba una, veía que se marcaba, y seguía. La frase «escoge las que
 * quieras» estaba ahí, pero pedirle a la copia que arregle lo que la forma
 * está diciendo mal es pedirle que la contradiga.
 *
 * ── EL BORDE MARCA, NO EL RELLENO ─────────────────────────────────────────
 * Regla 3 del CLAUDE.md: el color va en filos y trazos. Seleccionada, la
 * opción gana orilla de azul —que es el color de señal— y la marca se llena.
 * El fondo se queda en papel.
 *
 * ── MEDIDAS ───────────────────────────────────────────────────────────────
 * Todo sale de las escalas. Antes había `padding: 13px 15px`, `borderRadius:
 * 12` y `fontSize: 14.5` escritos a mano: ninguno de esos números existe en
 * el sistema, y son los que hacen que una pantalla se vea «casi» alineada con
 * el resto sin que nadie sepa decir por qué.
 */
function Opcion({
  titulo, detalle, activa, varias = false, onClick,
}: {
  titulo: string;
  detalle?: string;
  activa: boolean;
  /** De selección múltiple: la marca se dibuja cuadrada. */
  varias?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role={varias ? undefined : "radio"}
      aria-checked={varias ? undefined : activa}
      aria-pressed={varias ? activa : undefined}
      className="sai-perfil-opcion"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
        textAlign: "left",
        cursor: "pointer",
        // 12 y 20 son de la escala; 13 y 15, que había antes, no existen.
        padding: "12px 20px",
        marginBottom: 8,
        minHeight: 56,
        borderRadius: "var(--sai-radio-fila)",
        background: "var(--sai-color-papel)",
        // Un solo filo, sin sombra encima. Antes el borde llevaba además un
        // `inset` del mismo color: dos trazos apilados que engordaban la
        // orilla y convertían la selección en un subrayado grueso. La marca
        // ya se llena; el filo solo tiene que cambiar de color, no de peso.
        border: `1px solid ${activa ? "var(--sai-color-azul-600)" : "var(--sai-color-filo)"}`,
        transition:
          "border-color var(--sai-tiempo-hover) var(--sai-curva), transform var(--sai-tiempo-presion) var(--sai-curva)",
      }}
    >
      <span
        aria-hidden
        className="sai-perfil-marca"
        style={{
          flex: "0 0 auto",
          display: "grid",
          placeItems: "center",
          width: 20,
          height: 20,
          // Redonda si es una sola, cuadrada si son varias.
          borderRadius: varias ? 6 : 999,
          border: `1.5px solid ${activa ? "var(--sai-color-azul-600)" : "var(--sai-color-borde)"}`,
          background: activa ? "var(--sai-color-azul-600)" : "transparent",
          // La pista hereda este color. Seleccionada, la marca está llena de
          // azul y el dibujo va en papel; apagada, el fondo es el de la card y
          // el dibujo tiene que ser azul o no se vería: papel sobre papel es
          // nada. Ese era el error de la primera versión de este hover.
          color: activa ? "var(--sai-color-papel)" : "var(--sai-color-azul-600)",
          transition:
            "border-color var(--sai-tiempo-hover) var(--sai-curva), background var(--sai-tiempo-hover) var(--sai-curva)",
        }}
      >
        {/* La pista se dibuja SIEMPRE, aunque esté apagada: así el hover puede
            enseñarla a media tinta sin montar y desmontar nodos en cada
            movimiento del ratón. */}
        {varias ? (
          <svg className="sai-perfil-pista" width="11" height="11" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="3.4"
               strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5l5.5 5.5L20 6" />
          </svg>
        ) : (
          <span className="sai-perfil-pista" style={{
            width: 8, height: 8, borderRadius: 999,
            background: "currentColor",
          }} />
        )}
      </span>

      <span style={{ minWidth: 0 }}>
        <span style={{
          display: "block",
          fontSize: "var(--sai-tipo-cuerpo)",
          lineHeight: 1.35,
          color: "var(--sai-color-tinta)",
        }}>
          {titulo}
        </span>
        {detalle && (
          <span style={{
            display: "block",
            marginTop: 4,
            fontSize: "var(--sai-tipo-cuerpo-s)",
            lineHeight: 1.4,
            color: "var(--sai-color-apagado)",
          }}>
            {detalle}
          </span>
        )}
      </span>
    </button>
  );
}

export function ConfigurarAsistente({
  inicial,
  onListo,
  onSaltar,
}: {
  /** Lo que ya había contestado, o `null` la primera vez. */
  inicial: Perfil | null;
  onListo: (p: Perfil) => void;
  /** Solo en el alta: se puede posponer. Editando no aparece. */
  onSaltar?: () => void;
}) {
  const editando = inicial != null;
  const [paso, setPaso] = React.useState(1);
  const { modo, setModo } = useModo();
  const { acento, setAcento } = useAcento();
  const [nombre, setNombre] = React.useState(inicial?.nombre ?? "");
  const [tutor, setTutor] = React.useState(inicial?.tutor ?? "");
  const [atora, setAtora] = React.useState<string[]>(inicial?.atora ?? []);
  const [estilo, setEstilo] = React.useState(inicial?.estilo ?? "");
  const [largo, setLargo] = React.useState(inicial?.largo ?? "normal");
  const [notas, setNotas] = React.useState(inicial?.notas ?? "");
  const [guardando, setGuardando] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);

  const TOTAL = 6;

  async function guardar() {
    setGuardando(true);
    setAviso(null);
    try {
      const r = await fetch("/api/perfil-ia", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, tutor, atora, estilo, largo, notas }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAviso(d?.mensaje ?? "No se pudo guardar. Intenta de nuevo."); return; }
      onListo(d.perfil);
    } catch {
      setAviso("No se pudo conectar. Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  function alternar(v: string) {
    setAtora((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]));
  }

  /**
   * Escoger y avanzar: un paso, un toque.
   *
   * ── POR QUÉ EL TOPE ───────────────────────────────────────────────────────
   * El avance iba en un `setTimeout` de 140 ms y sin límite. Dos toques dentro
   * de esa ventana —cambiar de opinión en el último paso que avanza solo, que
   * en un celular pasa— encolaban DOS avances y el paso se iba a 7. No hay
   * rama para el 7: la card se pinta vacía, sin título, sin opciones y sin
   * «Atrás». Callejón sin salida, y el alumno ya no puede ni terminar ni
   * volver; le queda recargar y empezar de cero.
   *
   * Se reprodujo en el navegador y quedó a la vista en la barra de avance: los
   * seis tramos llenos con la card en blanco debajo.
   *
   * El tope va aquí y no en cada llamada porque el problema no es el número
   * que se pide, es que nada impedía pasarse. `Math.min` con TOTAL cierra la
   * puerta para siempre, cueste lo que cueste el temporizador.
   */
  function escoger(set: (v: string) => void, v: string) {
    set(v);
    setTimeout(() => setPaso((p) => Math.min(p + 1, TOTAL)), 140);
  }

  const cabecera = (n: number, titulo: string, detalle?: string) => (
    <>
      <div className="sai-eyebrow" style={{ marginBottom: 8 }}>{n} de {TOTAL}</div>
      <h2 style={{
        margin: detalle ? "0 0 4px" : "0 0 12px",
        fontSize: "var(--sai-tipo-titulo)", fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
        letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)",
      }}>
        {titulo}
      </h2>
      {detalle && (
        <p style={{ margin: "0 0 12px", fontSize: "var(--sai-tipo-cuerpo-s)", lineHeight: 1.55, color: "var(--sai-color-apagado)" }}>
          {detalle}
        </p>
      )}
    </>
  );

  /**
   * La muestra de respuesta: una CITA, no una caja.
   *
   * Antes era un recuadro con relleno de `superficie-alta` y filo de 1px, o
   * sea la misma silueta que una opción — y en una pantalla donde todo lo
   * encuadrado se toca, eso invita a picarle a algo que no es un control.
   *
   * El relleno además no existía: medido sobre el papel de la card da 1.11:1
   * de día y 1.08:1 de noche (ΔE 5.31 / 4.37). Por debajo del ΔE 8 con el que
   * se separaron las tarjetas de modos, así que el ojo no lo resolvía: quien
   * distinguía el bloque lo hacía por el filo, no por el color. Un tono de
   * superficie más en el sistema a cambio de nada.
   *
   * Queda un trazo a la izquierda en lavanda, que en v3.6 es «inferido por el
   * modelo» — que es exactamente lo que es esta muestra. 5.86:1 de día y
   * 6.48:1 de noche sobre papel: muy por encima del 3:1 que pide la 1.4.11
   * para un objeto gráfico. Y el texto gana contraste al salirse del tinte:
   * 9.7 → 9.7 de día, 10.59 → 11.43 de noche.
   */
  /**
   * La fila de acciones, definida UNA vez.
   *
   * Estaba escrita a mano en los seis pasos y ya se había despegado: el paso 3
   * abría con `marginTop: 12` y los otros cinco con 20, un escalón entero de
   * la escala de diferencia entre dos pantallas que el alumno ve seguidas.
   * Eso es literalmente lo que se siente como «dispareja» sin que se pueda
   * señalar qué.
   *
   * `flexWrap` porque a 390px «Guardar cambios» y «Atrás» caben por doce
   * píxeles, y basta que alguien tenga el cuerpo de letra del sistema en
   * grande para que no.
   */
  const acciones = (principal: React.ReactNode, atras: React.ReactNode) => (
    <div style={{
      marginTop: 20,
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 12,
      /*
       * Corrección óptica, no espacio.
       *
       * `Button variant="texto"` del paquete lleva `padding: 0 6px`. Cuando el
       * botón de texto es el PRIMERO de la fila —los pasos donde escoger ya
       * avanza y solo queda «Atrás»— esos 6px meten la palabra hacia adentro y
       * queda desalineada del título, del detalle y del filo izquierdo de las
       * opciones, que arrancan todos en la misma vertical. Seis píxeles bastan
       * para que la columna se vea chueca sin que se sepa por qué.
       *
       * Se cancelan con el mismo valor en negativo, y solo en ese caso: cuando
       * va después del principal, esos 6px son aire entre dos botones y ahí sí
       * hacen falta. Por eso el número no sale de la escala de espacios: no es
       * una separación, es la resta exacta de un relleno ajeno.
       */
      marginLeft: principal ? 0 : -6,
    }}>
      {principal}
      {atras}
    </div>
  );

  const previa = (
    <div style={{
      marginTop: 20,
      paddingLeft: 20,
      borderLeft: "2px solid var(--sai-color-lavanda-600)",
    }}>
      <div className="sai-eyebrow" style={{ marginBottom: 8 }}>así te va a contestar</div>
      <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo-s)", lineHeight: 1.55, color: "var(--sai-color-texto-medio)" }}>
        {ejemplo(estilo, largo, nombre, tutor)}
      </p>
    </div>
  );

  return (
    <ProveedorMovimiento>
    <main className="sai-armazon" style={{ minHeight: "100vh" }}>
      <div style={{ maxWidth: 520, margin: "0 auto", padding: "44px 20px 72px" }}>
        {/*
          El avance: seis tramos IGUALES, y lo único que cambia es el tono.

          Antes el lleno medía 32 y el vacío 12, y encima el vacío iba de
          «filo», que sobre el fondo de la app da 1.12:1 de día y 1.06:1 de
          noche — o sea que no estaba. Se veía un guion suelto arriba de la
          card, no un avance de seis pasos.

          Cambiar ancho Y color a la vez es decir lo mismo dos veces y ninguna
          bien. Con los seis del mismo tamaño la barra tiene largo fijo, no
          brinca al pasar de paso, y el contraste hace todo el trabajo: 14.58:1
          el hecho contra 2.03:1 el pendiente. Siete veces de separación entre
          los dos estados.

          El pendiente va en alfa y no en un token de gris porque encima corre
          el resplandor: un color opaco elegido contra el fondo plano se
          despinta en la parte caliente, que es justo lo que le pasaba a las
          tarjetas de modos. Con alfa la relación se mantiene (2.03 plano /
          1.98 caliente).

          Y no es la única señal de dónde va: la cabecera de cada paso dice
          «N DE 6» con letras. Los tramos acompañan, no informan solos.
        */}
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 32 }}>
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span
              key={i}
              className="sai-perfil-tramo"
              style={{
                width: 20, height: 4, borderRadius: 999,
                background: i < paso
                  ? "var(--sai-color-tinta)"
                  : "color-mix(in srgb, var(--sai-color-tinta) 32%, transparent)",
                // La curva y la duración del sistema, no «.28s ease».
                transition: "background var(--sai-tiempo-profundidad) var(--sai-curva)",
              }}
            />
          ))}
        </div>

        {/*
          La card se acomoda al alto de cada paso en vez de dar el salto.

          Medido antes: 466 · 374 · 533 · 516 · 556 · 456 px. Entre el paso 2 y
          el 3 hay 159 de diferencia y la card los daba de golpe mientras el
          contenido nuevo apenas empezaba a aparecer, así que el borde de abajo
          y la nota que va debajo brincaban seis veces durante el alta.
        */}
        <Card level={0}>
          <Acomoda>
          {/*
            La entrada del paso sale del sistema, no de un keyframe propio.

            Iba con `sai-entra .3s ease`: ni los 300 ms ni la curva `ease`
            existen en «tiempo.css», que define cinco duraciones y UNA curva.
            Era una de las siete versiones del mismo gesto que había repartidas
            por la app. Ahora es la misma que usa todo lo demás.

            `key={paso}` sigue ahí y es lo que hace que el gesto se repita: al
            cambiar la clave React monta un nodo nuevo y la animación arranca
            otra vez. Sin ella solo se vería en el primer paso.
          */}
          <Aparece key={paso} distancia="media" className="sai-perfil-paso">
            {paso === 1 && (
              <>
                {cabecera(1, "¿Cómo lo quieres ver?", "Cambia al instante. Y se cambia otra vez desde Cuenta, cuando quieras.")}
                {/* Un role="radio" fuera de su radiogroup es ARIA inválido: el
                    lector no sabría que las opciones se excluyen entre sí. */}
                <div role="radiogroup" aria-label="Tema de la pantalla">
                  {TEMAS.map((o) => (
                    <Opcion key={o.v} titulo={o.t} detalle={o.d}
                            activa={modo === o.v}
                            onClick={() => setModo(o.v as "claro" | "nocturno")} />
                  ))}
                </div>

                <div className="sai-eyebrow" style={{ margin: "20px 0 8px" }}>de qué color es la luz</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {ACENTOS.map((a) => (
                    <MuestraAcento
                      key={a.v}
                      acento={a}
                      activo={acento === a.v}
                      onClick={() => setAcento(a.v)}
                    />
                  ))}
                </div>
                <EstilosAcento />
                <p style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", lineHeight: 1.55, color: "var(--sai-color-apagado)" }}>
                  Pinta el resplandor del fondo y nada más. Los colores que significan
                  algo —correcto, atención, lo que infirió la IA— no se mueven.
                </p>

                {acciones(
                  <BotonVivo tamano="medio" tono="tinta" texto="Seguir" onClick={() => setPaso(2)} />,
                  onSaltar ? <Button variant="texto" size="chico" className="sai-boton-quieto" onClick={onSaltar}>Ahorita no</Button> : null
                )}
              </>
            )}

            {paso === 2 && (
              <>
                {cabecera(2, "¿Cómo nos decimos?")}
                <TextField
                  value={nombre}
                  autoFocus
                  optional
                  placeholder="Tu nombre"
                  label="Tú"
                  help="Para que el tutor te hable a ti y no a «el alumno»."
                  onChange={(e) => setNombre(e.currentTarget.value)}
                />
                <div style={{ marginTop: 20 }}>
                  <TextField
                    value={tutor}
                    optional
                    placeholder="Tutor"
                    label="Tu tutor"
                    help="Con este nombre te va a firmar sus explicaciones."
                    onChange={(e) => setTutor(e.currentTarget.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") setPaso(3); }}
                  />
                </div>
                {acciones(
                  <BotonVivo tamano="medio" tono="tinta" texto="Seguir" onClick={() => setPaso(3)} />,
                  <Button variant="texto" size="chico" className="sai-boton-quieto" onClick={() => setPaso(1)}>Atrás</Button>
                )}
              </>
            )}

            {paso === 3 && (
              <>
                {cabecera(3, "¿Qué se te dificulta más?", "Escoge las que quieras. Casi nadie tiene un solo problema.")}
                {ATORAS.map((o) => (
                  <Opcion key={o.v} titulo={o.t} detalle={o.d} varias
                          activa={atora.includes(o.v)} onClick={() => alternar(o.v)} />
                ))}
                {acciones(
                  <BotonVivo tamano="medio" tono="tinta" texto="Seguir" onClick={() => setPaso(4)} />,
                  <Button variant="texto" size="chico" className="sai-boton-quieto" onClick={() => setPaso(2)}>Atrás</Button>
                )}
              </>
            )}

            {paso === 4 && (
              <>
                {cabecera(4, "¿Cómo te cae mejor una explicación?", "Mira abajo: el ejemplo se reescribe con lo que elijas.")}
                {/* Un role="radio" fuera de su radiogroup es ARIA inválido: el
                    lector no sabría que las opciones se excluyen entre sí. */}
                <div role="radiogroup" aria-label="Forma de la explicación">
                  {ESTILOS.map((o) => (
                    <Opcion key={o.v} titulo={o.t} detalle={o.d}
                            activa={estilo === o.v} onClick={() => escoger(setEstilo, o.v)} />
                  ))}
                </div>
                {previa}
                {acciones(null, <Button variant="texto" size="chico" className="sai-boton-quieto" onClick={() => setPaso(3)}>Atrás</Button>)}
              </>
            )}

            {paso === 5 && (
              <>
                {cabecera(5, "¿Qué tan extensa quieres la explicación?")}
                {/* Un role="radio" fuera de su radiogroup es ARIA inválido: el
                    lector no sabría que las opciones se excluyen entre sí. */}
                <div role="radiogroup" aria-label="Largo de la explicación">
                  {LARGOS.map((o) => (
                    <Opcion key={o.v} titulo={o.t} detalle={o.d}
                            activa={largo === o.v} onClick={() => escoger(setLargo, o.v)} />
                  ))}
                </div>
                {previa}
                {acciones(null, <Button variant="texto" size="chico" className="sai-boton-quieto" onClick={() => setPaso(4)}>Atrás</Button>)}
              </>
            )}

            {paso === 6 && (
              <>
                {cabecera(6, "¿Algo más que deba saber de ti?",
                  "Opcional, y es lo que más sirve. «Vengo arrastrando desde el primer parcial», «nunca entendí farmacocinética», «soy de la sección de la Dra. Ramírez».")}
                <Textarea
                  value={notas}
                  rows={4}
                  maxLength={400}
                  placeholder="Escríbelo como se lo dirías a un compañero."
                  onChange={(e) => setNotas(e.currentTarget.value)}
                />
                {aviso && (
                  <p style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-terracota-900)" }}>
                    {aviso}
                  </p>
                )}

                {/*
                  Guardando, el botón NO se va: se queda encendido con un aro
                  girando donde iba la flecha. Antes se cambiaba por un anillo
                  y un texto sueltos, así que la fila cambiaba de alto, lo de
                  abajo brincaba y el dedo se quedaba apuntando a donde ya no
                  había botón. Lo que cambia es el estado de la acción, no su
                  existencia — y el «Atrás» se apaga con ella, porque volver a
                  media escritura dejaría el perfil sin terminar.
                */}
                {acciones(
                  <BotonVivo
                    tamano="medio"
                    tono="tinta"
                    cargando={guardando}
                    /* La etiqueta NO cambia al guardar. Las dos capas
                       comparten celda de rejilla, así que el botón mide lo
                       que mide su texto: cambiarlo a «Guardando…» le quitaba
                       cuarenta píxeles de ancho justo en el momento del
                       clic. Quien pulsa ya sabe qué pidió; lo que falta
                       decirle es que está pasando, y eso lo dice el aro.
                       Para el lector de pantalla lo dice `aria-busy`. */
                    texto={editando ? "Guardar cambios" : "Listo"}
                    onClick={() => void guardar()}
                  />,
                  <Button
                    variant="texto"
                    size="chico"
                    className="sai-boton-quieto"
                    disabled={guardando}
                    onClick={() => setPaso(5)}
                  >
                    Atrás
                  </Button>
                )}
              </>
            )}
          </Aparece>
          </Acomoda>
        </Card>

        {paso < 6 && (
          <p style={{ margin: "20px 0 0", textAlign: "center", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado-claro)" }}>
            Puedes cambiar todo esto después, en Cuenta.
          </p>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `

        /* La pista apagada: existe siempre, se enciende al seleccionar. */
        .sai-perfil-pista {
          opacity: 0;
          transition: opacity var(--sai-tiempo-hover) var(--sai-curva);
        }
        .sai-perfil-opcion[aria-checked=true] .sai-perfil-pista,
        .sai-perfil-opcion[aria-pressed=true] .sai-perfil-pista { opacity: 1; }

        /**
         * El efecto de cursor: un ENSAYO de lo que va a pasar.
         *
         * Antes era un resplandor que seguía al puntero por dentro de la
         * opción. Se veía bonito y no decía nada — decoración que además
         * obligaba a escuchar cada píxel que se movía el ratón.
         *
         * Ahora, al pasar por encima, la opción enseña su marca a media tinta:
         * el punto si es de una sola, la palomita si son varias. Es el mismo
         * dibujo que va a quedarse al hacer clic, así que el hover no adorna,
         * ENSEÑA — y de paso resuelve por segunda vía la pregunta de «¿puedo
         * elegir más de una?», ahora antes incluso de tocar.
         *
         * El filo se afila a la vez, que es el gesto que ya usan las filas del
         * temario y las opciones de un reactivo. Misma casa, mismo idioma.
         */
        @media (hover: hover) and (pointer: fine) {
          .sai-perfil-opcion:hover { border-color: var(--sai-color-borde); }
          .sai-perfil-opcion:hover .sai-perfil-marca { border-color: var(--sai-color-apagado); }
          .sai-perfil-opcion:hover .sai-perfil-pista { opacity: .45; }
          /* Ya seleccionada, el hover no la atenúa: se queda entera. */
          .sai-perfil-opcion[aria-checked=true]:hover .sai-perfil-pista,
          .sai-perfil-opcion[aria-pressed=true]:hover .sai-perfil-pista { opacity: 1; }
          .sai-perfil-opcion[aria-checked=true]:hover .sai-perfil-marca,
          .sai-perfil-opcion[aria-pressed=true]:hover .sai-perfil-marca {
            border-color: var(--sai-color-azul-600);
          }
        }

        /* El toque responde en táctil, que es donde no hay cursor que dé señal. */
        .sai-perfil-opcion:active { transform: scale(.995) }


        /* Es la primera pantalla que ve un alumno nuevo: cada paso entra
           animado, la barra de avance crece y cada opción transiciona. Sin
           esto, quien pidió menos movimiento en su sistema recibía justo lo
           contrario en su primer minuto con la app. */
        @media (prefers-reduced-motion: reduce) {
          .sai-perfil-paso { animation: none !important }
          .sai-perfil-tramo, .sai-perfil-opcion, .sai-perfil-marca,
          .sai-perfil-pista { transition: none !important }
          .sai-perfil-opcion:active { transform: none }
        }
      ` }} />
    </main>
    </ProveedorMovimiento>
  );
}

