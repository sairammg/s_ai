import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { tieneDeep } from "@/lib/acceso-servidor";
import { MENSAJE_IA_FREE, ERROR_PLAN_FREE } from "@/lib/acceso";
import { memoria } from "@/lib/memoria";
import { claveHilo } from "@/lib/hilo";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * «Explícamelo de otra forma»: el alumno falló un reactivo y la explicación
 * oficial no le aterrizó.
 *
 * Llega con la viñeta, las opciones, lo que eligió y la explicación del banco
 * YA en el contexto, así que la IA no tiene que recordar farmacología: tiene
 * que reformular lo que ya está aquí. Eso baja el riesgo de alucinación a casi
 * nada, que en un producto clínico es lo único que importa.
 *
 * El tope se cuenta en la base, no aquí: dos pestañas abiertas se pasarían de
 * un contador en memoria, y una bandera de JavaScript la brinca cualquiera.
 */

/**
 * Las que se regalan al primer uso. Nadie compra lo que no probó, y el costo
 * de esta cortesía es de centavos por alumno.
 */
const CORTESIA = 5;

/**
 * Cortacircuitos, no modelo de negocio: el límite real es el saldo comprado.
 * Esto solo existe para que un error nuestro —una pantalla que reintenta en
 * bucle— no le vacíe en un minuto el paquete a alguien que lo pagó.
 */
const TOPE_DIARIO = 60;

/** El mismo que usa `mapa-estudio`. Se nombra aquí para que la sonda lo reporte. */
const MODELO = "claude-haiku-4-5-20251001";

const SISTEMA = [
  "Eres el tutor de s.ai lab, para estudiantes de Medicina en México que repasan Farmacología, para el parcial o para el ENARM.",
  "Un alumno acaba de fallar un reactivo y la explicación del banco no le aterrizó. Explícasela DE OTRA FORMA.",
  "",
  "Cómo:",
  "- Empieza por lo que el alumno creyó y por qué es una confusión razonable. No lo regañes.",
  "- Después, el mecanismo, en una idea concreta. Si sirve una analogía o un contraste, úsalo.",
  "- Cierra con la regla que le va a servir en el examen, en una línea.",
  "- Tuteo mexicano del norte, cálido y directo. Sin relleno, sin «¡Excelente pregunta!».",
  "- NUNCA voseo. Es «mira», «tienes», «sabes», «fíjate» — jamás «mirá», «tenés», «sabés», «fijate». Estos alumnos son de Monterrey y el voseo les suena a doblaje.",
  "- Máximo 150 palabras. Es un aclarón, no una clase.",
  "",
  "REGLAS QUE NO SE ROMPEN:",
  "- Efectos atropínicos/antimuscarínicos = sequedad, midriasis, rubicundez. NUNCA miosis, sialorrea ni diaforesis: eso es colinérgico.",
  "- Dicloxacilina cubre MSSA, NO MRSA. El MRSA se trata con vancomicina.",
  "- No contradigas la respuesta correcta que se te da: tu trabajo es explicarla, no reevaluarla.",
  "- Si el alumno pregunta algo fuera de farmacología, dile que de eso no eres.",
  "",
  "SI EL ALUMNO REPREGUNTA:",
  "- Contesta SOLO lo que preguntó. No repitas la explicación entera ni la resumas primero.",
  "- Las reglas de arriba siguen valiendo, incluido el largo. Una repregunta corta merece una respuesta corta.",
  "- Si la repregunta ya no es de este reactivo, contéstala igual si es de farmacología. Si no lo es, dilo y regrésalo al reactivo.",
].join("\n");

type Cuerpo = {
  vineta?: string;
  pregunta?: string;
  eligio?: string;
  correcta?: string;
  explicacion?: string;
  tema?: string;
  /**
   * Lo que ya se dijeron sobre este reactivo. El primer mensaje del hilo NO va
   * aquí: es el contexto, y se arma abajo. Aquí van las respuestas del tutor y
   * las repreguntas del alumno, en orden.
   */
  turnos?: { rol: "alumno" | "tutor"; texto: string }[];
};

/**
 * Cuántos mensajes del hilo se mandan. Cada turno reenvía todo lo anterior, así
 * que una conversación larga cuesta cada vez más — sin tope, la vigésima
 * repregunta cuesta veinte veces la primera. Se conservan los últimos: el
 * contexto del reactivo va aparte y nunca se pierde.
 */
const MAX_TURNOS = 10;

/**
 * Devuelve el cupo que se apartó, cuando la llamada terminó sin explicación.
 *
 * El cupo se aparta antes de llamar para que veinte pestañas no se cuelen
 * todas mientras la primera va en vuelo. El costo de esa decisión es que un
 * fallo nuestro le come un uso al alumno — pasó de verdad: con la llave de
 * producción inválida, catorce intentos fallidos se llevaron catorce de sus
 * treinta explicaciones del día.
 *
 * No se espera ni se propaga: si soltar el cupo falla, el alumno ya está
 * viendo su error y sumarle una caída no arregla nada.
 */
function soltarCupo(sb: ReturnType<typeof createServerClient>, usoId: number | null) {
  if (usoId == null) return;
  sb.rpc("soltar_ia", { p_uso_id: usoId }).then(
    ({ error }) => error && console.error("[explicar] soltar_ia:", error.message),
    (e) => console.error("[explicar] soltar_ia:", e)
  );
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "no_auth", mensaje: "Tu sesión expiró. Vuelve a entrar." },
      { status: 401 }
    );
  }

  /* LA IA ES DEL PLAN DE PAGO: se comprueba antes de cobrar. Un alumno free
     no gasta cortesía ni saldo; se le dice que el recurso está desactivado.
     Ver `lib/acceso.ts`. */
  if (!(await tieneDeep(supabase, user.id))) {
    return NextResponse.json({ error: ERROR_PLAN_FREE, mensaje: MENSAJE_IA_FREE }, { status: 402 });
  }

  let c: Cuerpo;
  try {
    c = await req.json();
  } catch {
    return NextResponse.json(
      { error: "json_invalido", mensaje: "La petición llegó mal formada." },
      { status: 400 }
    );
  }
  // Cada campo se nombra: «faltan datos» a secas no dice cuál, y este es
  // justo el error que aparece cuando la pantalla que llama arma mal el
  // contexto — que es un bug nuestro, no del alumno.
  const faltan = [!c?.pregunta && "la pregunta", !c?.correcta && "la respuesta correcta"]
    .filter(Boolean)
    .join(" y ");
  if (faltan) {
    console.error("[explicar] contexto incompleto:", JSON.stringify(c).slice(0, 300));
    return NextResponse.json(
      { error: "faltan_datos", mensaje: `Falta ${faltan} en el contexto.` },
      { status: 400 }
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "sin_ia", mensaje: "La explicación con IA no está disponible ahora." },
      { status: 503 }
    );
  }

  // La explicación se cobra ANTES de llamar: si se cobrara después, veinte
  // peticiones simultáneas pasarían todas mientras la primera va en vuelo. Si
  // la llamada no sirve, `soltar_ia` la devuelve al saldo.
  const { data: cupo, error: errCupo } = await supabase.rpc("gastar_explicacion", {
    p_cortesia: CORTESIA,
    p_tope_diario: TOPE_DIARIO,
  });
  if (errCupo) {
    // El detalle sube al cliente a propósito: sin él, un fallo aquí se ve como
    // «no se pudo» y no hay forma de saber si falta la tabla, si la RPC no
    // existe o si es otra cosa.
    console.error("[explicar] gastar_explicacion:", errCupo);
    return NextResponse.json(
      { error: "cupo", mensaje: `No se pudo apartar tu explicación: ${errCupo.message}` },
      { status: 500 }
    );
  }
  const fila = Array.isArray(cupo) ? cupo[0] : cupo;
  const restantes: number = fila?.restantes ?? 0;
  const usoId: number | null = fila?.uso_id ?? null;
  const motivo: string = fila?.motivo ?? "sin_saldo";

  if (motivo === "sin_saldo") {
    // 402 y no 403: no es que no tenga permiso, es que se le acabó lo que
    // compró. La pantalla abre el muro con eso.
    return NextResponse.json(
      { error: "sin_saldo", mensaje: "Te quedaste sin explicaciones. Pide más por WhatsApp." },
      { status: 402 }
    );
  }
  if (motivo === "tope_diario") {
    return NextResponse.json(
      {
        error: "tope_diario",
        mensaje: `Llevas ${TOPE_DIARIO} explicaciones en 24 horas. Tu saldo sigue ahí; mañana continúas.`,
      },
      { status: 429 }
    );
  }
  if (motivo !== "ok" || usoId == null) {
    console.error("[explicar] gastar_explicacion devolvió:", motivo);
    return NextResponse.json(
      { error: "cupo", mensaje: "No se pudo apartar tu explicación. Intenta de nuevo." },
      { status: 500 }
    );
  }

  const limpio = (s?: string, n = 1200) => (s || "").toString().slice(0, n);
  const mensaje = [
    c.tema ? `Tema: ${limpio(c.tema, 120)}` : "",
    c.vineta ? `Viñeta: ${limpio(c.vineta)}` : "",
    `Pregunta: ${limpio(c.pregunta)}`,
    c.eligio ? `El alumno eligió: ${limpio(c.eligio, 400)}` : "",
    `Respuesta correcta: ${limpio(c.correcta, 400)}`,
    c.explicacion ? `Explicación del banco (reformúlala, no la repitas):\n${limpio(c.explicacion, 2000)}` : "",
  ].filter(Boolean).join("\n\n");

  // El hilo: contexto primero, y encima lo que ya se dijeron. Se filtran los
  // vacíos y se exige que el último sea del alumno — si terminara en el tutor,
  // la IA no tendría a qué contestar y respondería a su propia respuesta.
  const previos = (Array.isArray(c.turnos) ? c.turnos : [])
    .filter((t) => t && typeof t.texto === "string" && t.texto.trim())
    .slice(-MAX_TURNOS)
    .map((t) => ({
      role: t.rol === "tutor" ? ("assistant" as const) : ("user" as const),
      content: limpio(t.texto, 1500),
    }));
  while (previos.length && previos[previos.length - 1].role !== "user") previos.pop();

  const conversacion = [{ role: "user" as const, content: mensaje }, ...previos];

  // Se pide después de apartar el cupo y antes de llamar: si tarda o falla,
  // la explicación sale igual, solo que sin memoria.
  const extra = await memoria(supabase, c.tema);
  const sistema = extra ? `${SISTEMA}\n\n${extra}` : SISTEMA;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45_000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: 600,
        system: sistema,
        messages: conversacion,
      }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) {
      // Lo que dijo Anthropic, no una paráfrasis. La mitad de las veces el
      // motivo es concreto y accionable —saldo agotado, modelo mal escrito,
      // llave revocada— y esconderlo detrás de «no respondió» obliga a
      // adivinar.
      const detalle = await r.text().catch(() => "");
      console.error("[explicar] anthropic", r.status, detalle.slice(0, 500));
      soltarCupo(supabase, usoId);
      return NextResponse.json(
        {
          error: "ia",
          mensaje: `La IA respondió ${r.status}: ${detalle.slice(0, 200) || "sin detalle"}`,
        },
        { status: 502 }
      );
    }
    const d = await r.json();
    const texto = (d.content || [])
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join("")
      .trim();

    if (!texto) {
      soltarCupo(supabase, usoId);
      return NextResponse.json({ error: "ia", mensaje: "La IA respondió vacío. Intenta de nuevo." }, { status: 502 });
    }

    // Lo que costó de verdad, no una estimación nuestra. Si falla, ni modo:
    // el cupo ya está apartado y el alumno ya tiene su explicación.
    // Se anota sobre el renglón exacto que se apartó, no sobre «el más
    // reciente»: con dos llamadas en vuelo, las dos escribirían sobre el mismo.
    if (usoId != null) {
      // Con `.catch()` y no con `void`: una promesa que se rompe sin quien la
      // atrape es un rechazo sin manejar, y en Node eso puede tumbar el
      // proceso entero. El alumno ya tiene su explicación; que falle el
      // conteo no vale una caída.
      supabase.rpc("anotar_costo_ia", {
        p_uso_id: usoId,
        p_entrada: d.usage?.input_tokens ?? 0,
        p_salida: d.usage?.output_tokens ?? 0,
      }).then(
        ({ error }) => error && console.error("[explicar] anotar_costo_ia:", error.message),
        (e) => console.error("[explicar] anotar_costo_ia:", e)
      );
    }

    // La conversación se guarda antes de contestar, no después: el alumno
    // pagó estas explicaciones, y perderlas al recargar sería cobrarle dos
    // veces por lo mismo. Se espera el guardado —a diferencia del costo, que
    // va suelto— porque si falla, el alumno se lleva algo que cree guardado.
    // `previos` son los turnos que mandó el cliente; el contexto del reactivo
    // vive aparte y no es parte de la conversación que el alumno leyó.
    const hilo = [
      ...previos.map((m) => ({
        rol: m.role === "assistant" ? "tutor" : "alumno",
        texto: m.content,
      })),
      { rol: "tutor", texto },
    ];
    const { error: errHilo } = await supabase.from("hilos_ia").upsert(
      {
        user_id: user.id,
        clave: claveHilo(c.pregunta!),
        pregunta: limpio(c.pregunta, 600),
        tema: limpio(c.tema, 120),
        turnos: hilo,
        actualizado_en: new Date().toISOString(),
      },
      { onConflict: "user_id,clave" }
    );
    if (errHilo) console.error("[explicar] guardar hilo:", errHilo.message);

    return NextResponse.json({ texto, restantes, guardado: !errHilo });
  } catch (e) {
    clearTimeout(timer);
    const causa = e instanceof Error ? e.message : String(e);
    console.error("[explicar] fetch a anthropic falló:", causa);
    soltarCupo(supabase, usoId);
    return NextResponse.json(
      { error: "ia", mensaje: `No se pudo conectar con la IA: ${causa}` },
      { status: 502 }
    );
  }
}
