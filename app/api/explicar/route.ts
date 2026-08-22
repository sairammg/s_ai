import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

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

/** Cuántas explicaciones al día. Con Haiku son centavos, pero sin tope no hay piso. */
const TOPE_DIARIO = 30;

/** El mismo que usa `mapa-estudio`. Se nombra aquí para que la sonda lo reporte. */
const MODELO = "claude-haiku-4-5-20251001";

const SISTEMA = [
  "Eres el tutor de s.ai lab, para estudiantes de Farmacología de sexto semestre de Medicina (UANL, México).",
  "Un alumno acaba de fallar un reactivo y la explicación del banco no le aterrizó. Explícasela DE OTRA FORMA.",
  "",
  "Cómo:",
  "- Empieza por lo que el alumno creyó y por qué es una confusión razonable. No lo regañes.",
  "- Después, el mecanismo, en una idea concreta. Si sirve una analogía o un contraste, úsalo.",
  "- Cierra con la regla que le va a servir en el examen, en una línea.",
  "- Tuteo mexicano, cálido y directo. Sin relleno, sin «¡Excelente pregunta!».",
  "- Máximo 150 palabras. Es un aclarón, no una clase.",
  "",
  "REGLAS QUE NO SE ROMPEN:",
  "- Efectos atropínicos/antimuscarínicos = sequedad, midriasis, rubicundez. NUNCA miosis, sialorrea ni diaforesis: eso es colinérgico.",
  "- Dicloxacilina cubre MSSA, NO MRSA. El MRSA se trata con vancomicina.",
  "- No contradigas la respuesta correcta que se te da: tu trabajo es explicarla, no reevaluarla.",
  "- Si el alumno pregunta algo fuera de farmacología, dile que de eso no eres.",
].join("\n");

type Cuerpo = {
  vineta?: string;
  pregunta?: string;
  eligio?: string;
  correcta?: string;
  explicacion?: string;
  tema?: string;
  /** Repregunta del alumno sobre la misma explicación. */
  duda?: string;
};

/**
 * Sonda de despliegue. Sin sesión y sin secretos: solo dice qué versión del
 * código está corriendo y si la llave existe.
 *
 * Existe porque depurar «no sirve la IA» sin saber si el despliegue entró es
 * adivinar. No revela la llave, solo si está puesta y de qué largo, que basta
 * para distinguir «no está» de «está pero es la vieja».
 */
export async function GET(req: NextRequest) {
  const k = process.env.ANTHROPIC_API_KEY || "";
  const base = {
    version: "explicar-5",
    llave: k ? { puesta: true, largo: k.length, cola: k.slice(-4) } : { puesta: false },
    modelo: MODELO,
  };

  // Con `?ping=<clave>`, el servidor le pregunta a Anthropic y devuelve la
  // respuesta TAL CUAL. Es la única forma de ver el error real cuando el
  // navegador solo alcanza a ver un 502 del proxy.
  //
  // Un token guardado aparte para que no lo dispare cualquiera, y un solo
  // token de salida para que, si alguien lo adivinara, no haya nada que
  // gastar. Esto se borra en cuanto quede resuelto.
  if (req.nextUrl.searchParams.get("ping") !== process.env.PING_IA) {
    return NextResponse.json(base);
  }
  if (!k) return NextResponse.json({ ...base, ping: "sin llave" });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": k,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: 1,
        messages: [{ role: "user", content: "hola" }],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    return NextResponse.json({
      ...base,
      ping: { estado: r.status, cuerpo: (await r.text()).slice(0, 400) },
    });
  } catch (e) {
    return NextResponse.json({
      ...base,
      ping: { estado: 0, cuerpo: e instanceof Error ? `${e.name}: ${e.message}` : String(e) },
    });
  }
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

  const { data: acceso } = await supabase
    .from("accesos").select("tipo").eq("user_id", user.id).eq("tipo", "deep").maybeSingle();
  if (!acceso) {
    return NextResponse.json(
      { error: "requiere_deep", mensaje: "Las explicaciones con IA son del plan profundo." },
      { status: 402 }
    );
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

  // El cupo se aparta ANTES de llamar: si se apartara después, veinte
  // peticiones simultáneas pasarían todas mientras la primera va en vuelo.
  // La RPC devuelve una fila: el id del renglón apartado y cuántas quedan.
  const { data: cupo, error: errCupo } = await supabase.rpc("consumir_ia", {
    p_funcion: "explicar",
    p_tope: TOPE_DIARIO,
  });
  if (errCupo) {
    // El detalle sube al cliente a propósito: sin él, un fallo aquí se ve como
    // «no se pudo» y no hay forma de saber si falta la tabla, si la RPC no
    // existe o si es otra cosa.
    console.error("[explicar] consumir_ia:", errCupo);
    return NextResponse.json(
      { error: "cupo", mensaje: `No se pudo apartar el cupo: ${errCupo.message}` },
      { status: 500 }
    );
  }
  const fila = Array.isArray(cupo) ? cupo[0] : cupo;
  const restantes: number = fila?.restantes ?? -1;
  const usoId: number | null = fila?.uso_id ?? null;
  if (restantes === -1) {
    return NextResponse.json(
      { error: "sin_cupo", mensaje: `Llegaste a ${TOPE_DIARIO} explicaciones hoy. Mañana se reinicia.` },
      { status: 429 }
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
    c.duda ? `\nEl alumno pregunta además: ${limpio(c.duda, 400)}` : "",
  ].filter(Boolean).join("\n\n");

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
        system: SISTEMA,
        messages: [{ role: "user", content: mensaje }],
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

    return NextResponse.json({ texto, restantes });
  } catch (e) {
    clearTimeout(timer);
    const causa = e instanceof Error ? e.message : String(e);
    console.error("[explicar] fetch a anthropic falló:", causa);
    return NextResponse.json(
      { error: "ia", mensaje: `No se pudo conectar con la IA: ${causa}` },
      { status: 502 }
    );
  }
}
