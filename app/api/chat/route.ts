import { NextRequest } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { tieneDeep } from "@/lib/acceso-servidor";
import { MENSAJE_IA_FREE, ERROR_PLAN_FREE } from "@/lib/acceso";
import { memoria } from "@/lib/memoria";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * El tutor conversacional: preguntarle a la IA sin haber fallado un reactivo.
 *
 * A diferencia de `/api/explicar`, aquí no hay una explicación del banco que
 * reformular: el alumno pregunta lo que se le ocurra. Eso sube el riesgo de
 * alucinación, así que las reglas clínicas bloqueadas y el recordatorio de que
 * su clase manda pesan más, no menos.
 *
 * Responde en streaming —texto plano, no SSE— porque la pantalla lo revela
 * palabra por palabra. Un `await` de veinte segundos con un spinner se siente
 * roto; ver la primera palabra en medio segundo, no.
 */

const MODELO = "claude-haiku-4-5-20251001";
const CORTESIA = 5;
const TOPE_DIARIO = 60;
/** Cuántos mensajes previos viajan. El hilo se reenvía entero cada vuelta. */
const MAX_TURNOS = 16;

const SISTEMA = [
  "Eres el tutor de s.ai lab, para estudiantes de Medicina en México que repasan Farmacología, para el parcial o para el ENARM.",
  "El alumno te pregunta directo, sin un reactivo de por medio. Contesta como quien da asesoría antes del examen.",
  "",
  "Cómo:",
  "- Directo a lo que preguntó. Nada de «¡Excelente pregunta!» ni de recapitular lo que acaba de escribir.",
  "- Tuteo mexicano del norte, cálido. NUNCA voseo: es «mira», «tienes», «sabes» — jamás «mirá», «tenés», «sabés».",
  "- Si la pregunta es amplia, contesta lo esencial y ofrece profundizar en algo concreto.",
  "- Sin LaTeX, sin tablas. Párrafos, y negritas solo para recalcar.",
  "",
  "REGLAS QUE NO SE ROMPEN:",
  "- Efectos atropínicos/antimuscarínicos = sequedad, midriasis, rubicundez. NUNCA miosis, sialorrea ni diaforesis: eso es colinérgico.",
  "- Dicloxacilina cubre MSSA, NO MRSA. El MRSA se trata con vancomicina.",
  "- Si no estás seguro de un dato, dilo. Un «no me la sé con certeza, confírmalo con tu clase» vale más que un número inventado: esto lo va a usar en un paciente algún día.",
  "- Si pregunta algo fuera de farmacología, dile que de eso no eres.",
  "- No des respuestas de examen que no hayas razonado: explica el porqué, no solo la letra.",
  "",
  "AL FINAL DE CADA RESPUESTA, SIEMPRE:",
  "Escribe un renglón aparte que empiece con §§ y traiga TRES continuaciones, separadas por |.",
  "  §§ ¿Y cómo distingo un agonista de un antagonista? | Ponme un caso de glaucoma | ¿Cuál cae más en el parcial?",
  "Reglas de ese renglón:",
  "- Van en la voz del ALUMNO, como si él las escribiera. No «¿Quieres que te explique X?», sino «Explícame X».",
  "- Salen de lo que ACABAS de decir y de lo que él trae débil, no de un catálogo genérico. Si mencionaste tres cosas, que una lleve a la que no tocaste.",
  "- Máximo ocho palabras cada una. Se leen de un vistazo o no se tocan.",
  "- Nunca escribas §§ en otro lado ni expliques que existe: el alumno ve botones, no marcas.",
].join("\n");

/** Lo que separa la respuesta de las sugerencias. */
const MARCA = "§§";

function evento(texto: string) {
  return new TextEncoder().encode(texto);
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "no_auth", mensaje: "Tu sesión expiró." }, { status: 401 });

  /* LA IA ES DEL PLAN DE PAGO. Se comprueba antes de leer el cuerpo y antes
     de cobrar: un alumno free no gasta cortesía ni toca el saldo, se le
     dice que el recurso está desactivado y ya. El detalle está en
     `lib/acceso.ts`. */
  if (!(await tieneDeep(supabase, user.id))) {
    return Response.json({ error: ERROR_PLAN_FREE, mensaje: MENSAJE_IA_FREE }, { status: 402 });
  }

  let c: { turnos?: { rol: "alumno" | "tutor"; texto: string }[]; hilo?: string };
  try { c = await req.json(); } catch {
    return Response.json({ error: "json", mensaje: "Petición mal formada." }, { status: 400 });
  }

  const turnos = (Array.isArray(c.turnos) ? c.turnos : [])
    .filter((t) => t && typeof t.texto === "string" && t.texto.trim())
    .slice(-MAX_TURNOS)
    .map((t) => ({
      role: t.rol === "tutor" ? ("assistant" as const) : ("user" as const),
      content: t.texto.trim().slice(0, 4000),
    }));
  while (turnos.length && turnos[turnos.length - 1].role !== "user") turnos.pop();
  if (!turnos.length) {
    return Response.json({ error: "vacio", mensaje: "Escribe tu pregunta." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "sin_ia", mensaje: "El tutor no está disponible ahora." }, { status: 503 });
  }

  // Se cobra antes de llamar, igual que en `explicar`. Si la llamada no
  // entrega nada, se devuelve al saldo más abajo.
  const { data: cupo, error: errCupo } = await supabase.rpc("gastar_explicacion", {
    p_cortesia: CORTESIA,
    p_tope_diario: TOPE_DIARIO,
  });
  if (errCupo) {
    console.error("[chat] gastar_explicacion:", errCupo.message);
    return Response.json({ error: "cupo", mensaje: errCupo.message }, { status: 500 });
  }
  const fila = Array.isArray(cupo) ? cupo[0] : cupo;
  const motivo: string = fila?.motivo ?? "sin_saldo";
  const usoId: number | null = fila?.uso_id ?? null;
  const restantes: number = fila?.restantes ?? 0;

  if (motivo === "sin_saldo") {
    return Response.json(
      { error: "sin_saldo", mensaje: "Te quedaste sin explicaciones. Pide más por WhatsApp." },
      { status: 402 }
    );
  }
  if (motivo === "tope_diario") {
    return Response.json(
      { error: "tope_diario", mensaje: `Llevas ${TOPE_DIARIO} en 24 horas. Tu saldo sigue ahí.` },
      { status: 429 }
    );
  }
  if (motivo !== "ok" || usoId == null) {
    console.error("[chat] gastar_explicacion devolvió:", motivo);
    return Response.json({ error: "cupo", mensaje: "No se pudo apartar tu pregunta." }, { status: 500 });
  }

  const extra = await memoria(supabase);
  const sistema = extra ? `${SISTEMA}\n\n${extra}` : SISTEMA;

  const devolver = () => {
    supabase.rpc("soltar_ia", { p_uso_id: usoId }).then(
      ({ error }) => error && console.error("[chat] soltar_ia:", error.message),
      (e) => console.error("[chat] soltar_ia:", e)
    );
  };

  let r: Response;
  try {
    r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: 1200,
        system: sistema,
        messages: turnos,
        stream: true,
      }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch (e) {
    devolver();
    const causa = e instanceof Error ? e.message : String(e);
    console.error("[chat] fetch:", causa);
    return Response.json({ error: "ia", mensaje: `No se pudo conectar: ${causa}` }, { status: 502 });
  }

  if (!r.ok || !r.body) {
    devolver();
    const detalle = await r.text().catch(() => "");
    console.error("[chat] anthropic", r.status, detalle.slice(0, 400));
    return Response.json(
      { error: "ia", mensaje: `La IA respondió ${r.status}: ${detalle.slice(0, 160) || "sin detalle"}` },
      { status: 502 }
    );
  }

  // El cuerpo va como texto plano y no como SSE: lo único que necesita la
  // pantalla son las letras conforme llegan. Los metadatos —cuántas quedan—
  // viajan en un encabezado, que se lee antes del primer byte del cuerpo.
  const salida = new ReadableStream<Uint8Array>({
    async start(control) {
      const lector = r.body!.getReader();
      const dec = new TextDecoder();
      let resto = "";
      let completo = "";
      let entrada = 0;
      let salidaTok = 0;

      try {
        for (;;) {
          const { done, value } = await lector.read();
          if (done) break;
          resto += dec.decode(value, { stream: true });
          const lineas = resto.split("\n");
          resto = lineas.pop() ?? "";
          for (const linea of lineas) {
            if (!linea.startsWith("data:")) continue;
            const crudo = linea.slice(5).trim();
            if (!crudo || crudo === "[DONE]") continue;
            try {
              const ev = JSON.parse(crudo);
              if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") {
                completo += ev.delta.text;
                control.enqueue(evento(ev.delta.text));
              } else if (ev.type === "message_start") {
                entrada = ev.message?.usage?.input_tokens ?? 0;
              } else if (ev.type === "message_delta") {
                salidaTok = ev.usage?.output_tokens ?? salidaTok;
              }
            } catch {
              // Un evento que no se puede leer no vale tumbar la respuesta:
              // el alumno ya está viendo texto en pantalla.
            }
          }
        }
      } catch (e) {
        console.error("[chat] stream:", e instanceof Error ? e.message : String(e));
      } finally {
        control.close();
      }

      if (!completo.trim()) {
        // Ni una letra: no hay nada que cobrar.
        devolver();
        return;
      }

      supabase.rpc("anotar_costo_ia", {
        p_uso_id: usoId,
        p_entrada: entrada,
        p_salida: salidaTok,
      }).then(
        ({ error }) => error && console.error("[chat] anotar_costo_ia:", error.message),
        (e) => console.error("[chat] anotar_costo_ia:", e)
      );

      // El hilo se guarda con la clave que mandó la pantalla, para que la
      // conversación siga siendo la misma al recargar.
      const clave = typeof c.hilo === "string" && c.hilo ? `chat:${c.hilo.slice(0, 60)}` : null;
      if (clave) {
        const guardado = [
          ...turnos.map((m) => ({
            rol: m.role === "assistant" ? "tutor" : "alumno",
            texto: m.content,
          })),
          // Sin las sugerencias: en «Tus conversaciones» serían basura visible,
          // y ahí ya no hay botones que tocar.
          { rol: "tutor", texto: completo.split(MARCA)[0].trimEnd() },
        ];
        const primera = turnos.find((m) => m.role === "user")?.content ?? "Conversación";
        const { error } = await supabase.from("hilos_ia").upsert(
          {
            user_id: user.id,
            clave,
            pregunta: primera.slice(0, 600),
            tema: "Tutor",
            turnos: guardado,
            actualizado_en: new Date().toISOString(),
          },
          { onConflict: "user_id,clave" }
        );
        if (error) console.error("[chat] guardar hilo:", error.message);
      }
    },
  });

  return new Response(salida, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Restantes": String(restantes),
    },
  });
}
