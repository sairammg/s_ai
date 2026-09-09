import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { MENSAJE_IA_FREE, ERROR_PLAN_FREE } from "@/lib/acceso";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Cuánto se le da a la IA antes de servir el plan determinista.
 *
 * Eran 9 segundos por el corte de 10s de Vercel Hobby. Ya no corremos ahí:
 * en Coolify el contenedor es nuestro y no hay corte. Con 9s se abortaban
 * respuestas que iban a llegar bien, y el alumno de pago recibía el plan de
 * respaldo habiendo pagado por el de la IA.
 */
const ESPERA_IA_MS = 45_000;

type Concepto = { concepto: string; pct: number; estado: "danger" | "warn" | "ok"; asesino?: boolean };
type Body = { materia?: string; dominio?: number; conceptos: Concepto[] };

// Mapa determinista (instantáneo) — garantiza que el alumno SIEMPRE reciba un plan.
function mapaDeterminista(body: Body) {
  const orden = body.conceptos
    .filter((c) => c.estado !== "ok")
    .sort((a, b) => (Number(!!b.asesino) - Number(!!a.asesino)) || a.pct - b.pct)
    .slice(0, 4)
    .map((c) => ({
      concepto: c.concepto,
      prioridad: c.estado === "danger" ? "alta" : "media",
      porque_truena: `Vas en ${c.pct}%. ${c.asesino ? "Es tema preguntable: pesa fuerte en el examen." : "Te falta afianzarlo antes del examen."}`,
      que_estudiar: [
        "Repasa el mecanismo y la indicación principal.",
        "Clava el efecto adverso clave y su antídoto.",
        "Haz las flashcards y los casos de este tema.",
      ],
      tiempo_sugerido_min: c.estado === "danger" ? 40 : 25,
    }));
  const top = orden[0];
  return {
    titular: top ? `Empieza por ${top.concepto}. Es donde más vas a tronar.` : "Vas sólido. Solo repaso ligero antes del examen.",
    orden,
    cierre: "Ataca primero lo rojo; cuando lo domines, sube a lo amarillo.",
  };
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: acceso } = await supabase
    .from("accesos").select("tipo").eq("user_id", user.id).eq("tipo", "deep").maybeSingle();
  if (!acceso) return NextResponse.json({ error: ERROR_PLAN_FREE, mensaje: MENSAJE_IA_FREE }, { status: 402 });

  let body: Body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "JSON inválido" }, { status: 400 }); }
  if (!Array.isArray(body?.conceptos) || body.conceptos.length === 0)
    return NextResponse.json({ error: "Faltan conceptos" }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  // El respaldo determinista es correcto —el alumno siempre recibe un plan—,
  // pero cuando cae en silencio tapa que la IA lleva días muerta: la llave de
  // producción quedó inválida el 13 de agosto y nadie se enteró en nueve días,
  // porque desde afuera un plan determinista se ve igual de sano que uno de IA.
  // Cada caída deja su motivo en los Runtime Logs. El alumno no ve nada nuevo.
  if (!apiKey) {
    console.error("[mapa] fallback: ANTHROPIC_API_KEY no está puesta");
    return NextResponse.json({ mapa: mapaDeterminista(body), fuente: "fallback" });
  }

  const rojos = body.conceptos.filter((c) => c.estado === "danger");
  const amarillos = body.conceptos.filter((c) => c.estado === "warn");
  const resumen = body.conceptos.map((c) => `- ${c.concepto}: ${c.pct}% (${c.estado}${c.asesino ? ", preguntable" : ""})`).join("\n");

  const system = [
    "Eres s_ai, tutor de Farmacología para Medicina (México). Voz directa, cálida, tuteo MX, CERO relleno, de quien escribe el examen.",
    "REGLAS CLÍNICAS BLOQUEADAS: atropínico = sequedad, midriasis, rubicundez (NO miosis/diaforesis/sialorrea). Dicloxacilina = MSSA (NO MRSA; MRSA = vancomicina).",
    "Responde SOLO JSON válido EN UNA SOLA LÍNEA (sin saltos de línea dentro de los textos, sin markdown):",
    `{"titular":string,"orden":[{"concepto":string,"prioridad":"alta"|"media"|"baja","porque_truena":string,"que_estudiar":[string,string],"tiempo_sugerido_min":number}],"cierre":string}`,
  ].join("\n");
  const userMsg = [
    `Materia: ${body.materia ?? "Teoría"}. Dominio: ${body.dominio ?? "?"}%.`,
    `Conceptos:\n${resumen}`,
    `Focos rojos: ${rojos.map((r) => r.concepto).join(", ") || "ninguno"}. A repasar: ${amarillos.map((a) => a.concepto).join(", ") || "ninguno"}.`,
    "Genera el mapa. Titular que duela un poco. MÁXIMO 4 conceptos, 'que_estudiar' con 2 o 3 puntos breves y concretos.",
  ].join("\n\n");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ESPERA_IA_MS);
  try {
    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 1400, system, messages: [{ role: "user", content: userMsg }] }),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      const detalle = await resp.text().catch(() => "");
      console.error("[mapa] fallback: anthropic", resp.status, detalle.slice(0, 500));
      return NextResponse.json({ mapa: mapaDeterminista(body), fuente: "fallback" });
    }
    const data = await resp.json();
    const text = (data.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    const limpio = text.replace(/```json/gi, "").replace(/```/g, "");
    let jsonStr = limpio.slice(limpio.indexOf("{"), limpio.lastIndexOf("}") + 1).replace(/[\u0000-\u001F]+/g, " ");
    const mapa = JSON.parse(jsonStr);
    return NextResponse.json({ mapa, fuente: "ia" });
  } catch (e) {
    clearTimeout(timer);
    // Timeout, red caída o JSON que no se pudo leer. El alumno igual recibe su
    // mapa; el motivo queda escrito para que no vuelva a pasar desapercibido.
    console.error("[mapa] fallback:", e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    return NextResponse.json({ mapa: mapaDeterminista(body), fuente: "fallback" });
  }
}
