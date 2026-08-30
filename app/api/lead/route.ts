import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * «Apartar mi lugar» — el formulario de la portada.
 *
 * Es la ÚNICA ruta pública que escribe. Todas las demás exigen sesión, y esta
 * no puede: quien aparta lugar todavía no tiene cuenta, esa es la razón de que
 * aparte lugar. Eso obliga a hacer aquí lo que en las otras hace `auth`.
 *
 * ── De dónde viene ─────────────────────────────────────────────────────────
 *
 * Portado de la app FastAPI que sirve `sailab.com.mx`. Se conserva el contrato
 * EXACTO —`{nombre, telefono, parcial, origen, enviado_en}`— para que el
 * formulario viejo siga funcionando si algún día alguien lo apunta aquí, y
 * para poder comparar los dos registros mientras convivan.
 *
 * ── Lo que cambia respecto del original ────────────────────────────────────
 *
 * Allá el lead existía SOLO como mensaje de Telegram. Aquí el registro va a la
 * base y Telegram queda como aviso. Un aviso que no llega —bot revocado, chat
 * borrado, red caída— era un alumno que quiso comprar y del que no quedaba
 * rastro; a trece días del parcial eso no se puede perder.
 *
 * Por eso la respuesta es 200 si SE GUARDÓ EN ALGUNO DE LOS DOS, y 500 si en
 * ninguno. Un «gracias» en pantalla cuando no quedó registro es la peor de las
 * salidas: el alumno se va tranquilo creyendo que ya está.
 */

const LIMITE_NOMBRE = 80;
/** Diez dígitos en México; se admite hasta quince por si escribe la lada. */
const DIGITOS_MIN = 10;
const DIGITOS_MAX = 15;

/**
 * El freno. Cinco por IP cada diez minutos.
 *
 * En memoria y no en la base a propósito: es un contenedor, el reinicio vacía
 * la cuenta y eso está bien —el freno existe para que un script no llene la
 * tabla en un minuto, no para llevar contabilidad—. Una tabla de intentos
 * costaría una escritura por visita para defenderse de algo que todavía no ha
 * pasado.
 */
const VENTANA_MS = 10 * 60 * 1000;
const TOPE_POR_IP = 5;
const visitas = new Map<string, number[]>();

/**
 * COMPROBAR Y APUNTAR SON DOS COSAS, y separarlas no es limpieza.
 *
 * Al principio era una sola función que contaba cada petición que entrara.
 * Probándola salió el fallo: las peticiones INVÁLIDAS también gastaban cuota.
 * O sea que quien escribe mal su teléfono dos veces, lo corrige y lo manda,
 * llega al tercer intento con dos gastados — y a los cinco se queda fuera diez
 * minutos justo en el momento en que iba a comprar. El freno acababa frenando
 * al cliente en vez del script.
 *
 * Ahora solo cuentan los envíos que PASARON la validación, que son los únicos
 * que cuestan algo: una escritura en la base y un mensaje a Telegram. Un
 * script que mande basura puede insistir cuanto quiera y no gasta nada, porque
 * rebota en el `400` antes de tocar nada.
 */
function demasiados(ip: string): boolean {
  const ahora = Date.now();
  const previas = (visitas.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  return previas.length >= TOPE_POR_IP;
}

function apuntar(ip: string) {
  const ahora = Date.now();
  const previas = (visitas.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  previas.push(ahora);
  visitas.set(ip, previas);

  // Barrido perezoso: sin esto el mapa crece con cada IP que pase por aquí y
  // no se vacía nunca, que es una fuga de memoria lenta y silenciosa.
  if (visitas.size > 500) {
    for (const [k, v] of visitas) {
      if (v.every((t) => ahora - t >= VENTANA_MS)) visitas.delete(k);
    }
  }
}

/** ¿El error es «esa tabla no existe» y no otra cosa? */
function faltaLaTabla(mensaje: string) {
  return /leads/i.test(mensaje) && /(does not exist|schema cache|relation)/i.test(mensaje);
}

/**
 * El aviso a Telegram.
 *
 * No revienta la petición si falla: el lead ya está guardado y el alumno no
 * tiene por qué ver un error porque a Sairam no le sonó el teléfono. Devuelve
 * si llegó, para que quien lea los logs sepa cuál de los dos caminos funcionó.
 *
 * Sin las dos variables de entorno no se intenta siquiera. Ese es el caso
 * normal en desarrollo, y llenar la consola de avisos de algo que está bien
 * apagado enseña a ignorar la consola.
 */
async function avisar(nombre: string, telefono: string, plan: string, origen: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;

  // Las «angular quotes» y no las comillas invertidas: este texto va dentro de
  // una plantilla, y una comilla invertida aquí la cerraría a media línea.
  const texto =
    `Nuevo lugar apartado\n` +
    `Nombre: ${nombre}\n` +
    `Teléfono: ${telefono}\n` +
    `Plan: ${plan}\n` +
    `Origen: ${origen}`;

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: texto, disable_web_page_preview: true }),
      // Un aviso que tarda más que esto ya no es un aviso, y de mientras deja
      // al alumno mirando «Enviando…» por algo que no le incumbe.
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) {
      console.error("[lead] telegram respondió", r.status);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[lead] telegram no respondió:", (e as Error).message);
    return false;
  }
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "desconocida";

  if (demasiados(ip)) {
    return NextResponse.json({ error: "muy_rapido" }, { status: 429 });
  }

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "json_invalido" }, { status: 400 });
  }

  const nombre = String(cuerpo.nombre ?? "").trim();
  const telefono = String(cuerpo.telefono ?? "").trim();

  if (!nombre || nombre.length > LIMITE_NOMBRE) {
    return NextResponse.json({ error: "nombre_invalido" }, { status: 400 });
  }

  // Se cuentan los DÍGITOS, no los caracteres: «81 1009 4890» y «8110094890»
  // son el mismo teléfono, y rechazar el primero por traer espacios sería
  // castigar a quien lo escribió como se lee.
  const digitos = telefono.replace(/\D/g, "");
  if (digitos.length < DIGITOS_MIN || digitos.length > DIGITOS_MAX) {
    return NextResponse.json({ error: "telefono_invalido" }, { status: 400 });
  }

  // `parcial` es el nombre que traía el contrato viejo, cuando se vendía por
  // parcial. Hoy la columna se llama `plan`, que es lo que de verdad guarda.
  const plan = String(cuerpo.parcial ?? cuerpo.plan ?? "semestre").slice(0, 40);
  const origen = String(cuerpo.origen ?? "landing").slice(0, 40);
  const enviadoEn = typeof cuerpo.enviado_en === "string" ? cuerpo.enviado_en : null;

  // Válido: a partir de aquí sí cuesta, así que ahora sí cuenta.
  apuntar(ip);

  let guardado = false;
  const supabase = createServerClient();
  const { error } = await supabase.from("leads").insert({
    nombre,
    telefono,
    plan,
    origen,
    enviado_en: enviadoEn,
  });

  if (error) {
    if (faltaLaTabla(error.message)) {
      console.warn("[lead] la tabla no existe todavía; corre supabase/leads.sql");
    } else {
      console.error("[lead] no se pudo guardar:", error.message);
    }
  } else {
    guardado = true;
  }

  const avisado = await avisar(nombre, telefono, plan, origen);

  if (!guardado && !avisado) {
    // Ni base ni Telegram. Aquí sí hay que fallar: el formulario enseña su
    // aviso de error y el alumno vuelve a intentarlo, que es infinitamente
    // mejor que darle las gracias por un lugar que nadie apuntó.
    console.error("[lead] PERDIDO: ni base ni telegram. nombre=", nombre);
    return NextResponse.json({ error: "no_se_pudo" }, { status: 500 });
  }

  if (!guardado) {
    console.warn("[lead] solo quedó en telegram; la base no lo tomó");
  }

  return NextResponse.json({ ok: true, guardado, avisado });
}
