import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Forma de entrada: el resultado del diagnóstico determinista (conteo por concepto).
type Concepto = { concepto: string; pct: number; estado: "danger" | "warn" | "ok"; asesino?: boolean };
type Body = { materia?: string; dominio?: number; conceptos: Concepto[] };

export async function POST(req: NextRequest) {
  // 1) Sesión + entitlement (la IA es solo del plan de pago)
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: acceso } = await supabase
    .from("accesos")
    .select("tipo")
    .eq("user_id", user.id)
    .eq("tipo", "deep")
    .maybeSingle();
  if (!acceso) return NextResponse.json({ error: "Requiere s_ai profundo" }, { status: 402 });

  // 2) Validación de entrada
  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  if (!Array.isArray(body?.conceptos) || body.conceptos.length === 0)
    return NextResponse.json({ error: "Faltan conceptos" }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Falta ANTHROPIC_API_KEY" }, { status: 500 });

  // 3) Prompt — voz de marca s_ai, salida estructurada
  const rojos = body.conceptos.filter((c) => c.estado === "danger");
  const amarillos = body.conceptos.filter((c) => c.estado === "warn");
  const resumen = body.conceptos
    .map((c) => `- ${c.concepto}: ${c.pct}% (${c.estado}${c.asesino ? ", asesino" : ""})`)
    .join("\n");

  const system = [
    "Eres s_ai, tutor de Farmacología para estudiantes de Medicina de México. Voz directa, cálida, tuteo MX (tú/tienes), CERO relleno, de quien escribe el examen.",
    "Tu trabajo: a partir del diagnóstico por concepto, generar un MAPA DE ESTUDIO accionable y priorizado.",
    "REGLAS CLÍNICAS BLOQUEADAS (nunca las contradigas): efectos atropínicos/antimuscarínicos = sequedad, midriasis, rubicundez (NO miosis/diaforesis/sialorrea). Dicloxacilina = MSSA (NO MRSA; MRSA = vancomicina). Gana la farmacología estándar de pregrado.",
    "Prioriza los conceptos 'asesino' en rojo. Sé concreto: qué estudiar, en qué orden, y el gancho de por qué le va a tronar si no.",
    "Responde SOLO con JSON válido, sin markdown, con esta forma exacta:",
    `{"titular": string, "orden": [{"concepto": string, "prioridad": "alta"|"media"|"baja", "porque_truena": string, "que_estudiar": [string, string, string], "tiempo_sugerido_min": number}], "cierre": string}`,
  ].join("\n");

  const userMsg = [
    `Materia: ${body.materia ?? "Teoría"}. Dominio general: ${body.dominio ?? "?"}%.`,
    `Conceptos (estado por desempeño):\n${resumen}`,
    `Focos rojos: ${rojos.map((r) => r.concepto).join(", ") || "ninguno"}.`,
    `A repasar: ${amarillos.map((a) => a.concepto).join(", ") || "ninguno"}.`,
    "Genera el mapa. El 'titular' debe doler un poco (ej. 'Vas a tronar en Antídotos. Empieza por ahí.'). Máximo 6 conceptos en 'orden', los más urgentes primero.",
  ].join("\n\n");

  const anthropic = new Anthropic({ apiKey });
  try {
    const msg = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      system,
      messages: [{ role: "user", content: userMsg }],
    });
    const text = msg.content.filter((b) => b.type === "text").map((b: any) => b.text).join("");
    const jsonStr = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const mapa = JSON.parse(jsonStr);
    return NextResponse.json({ mapa });
  } catch (e: any) {
    return NextResponse.json({ error: "Error de IA", detalle: String(e?.message ?? e) }, { status: 502 });
  }
}
