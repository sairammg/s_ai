/**
 * Manda un aviso por correo a los alumnos registrados, con Resend.
 *
 *   node --env-file=.env.local scripts/aviso-correo.mjs --prueba tu@correo.com
 *   node --env-file=.env.local scripts/aviso-correo.mjs --lista ~/Desktop/usuarios.csv
 *
 * `--prueba` manda UN correo a la dirección que le des, para verlo en la
 * bandeja antes de mandarlo a todos. `--lista` lee un CSV o un archivo de
 * texto con un correo por renglón (acepta la exportación de Supabase:
 * Authentication → Users → columna `email`) y lo manda a todos, de cien en
 * cien, por el endpoint de lotes de Resend. Sin `--si` solo dice cuántos
 * mandaría y a quién: nada sale hasta que se confirme.
 *
 * El remitente es el mismo del código de acceso —`hola@sailab.com.mx`, con
 * el dominio ya verificado en Resend— para que llegue a la misma bandeja
 * donde el alumno ya recibió su código y no caiga en promociones.
 *
 * La lista de correos NO se sube al repo: vive en el escritorio, y
 * `.gitignore` ignora `*.csv`. La llave va por variable de entorno, nunca
 * escrita aquí.
 */
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const opcion = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const prueba = opcion("--prueba");
const lista = opcion("--lista");
const confirmado = args.includes("--si");

/** `--html` escupe el correo a stdout para verlo en el navegador, sin llave. */
const soloHtml = args.includes("--html");
/**
 * `--correccion`: el correo corto que se mandó después del primero. El aviso
 * decía «jueves 11» y el parcial es el VIERNES 11 (el 9 de septiembre de
 * 2026 fue miércoles). Salió a 23 alumnos antes de notarlo; esto es la fe
 * de erratas, y por eso es corto y va al grano.
 */
const correccion = args.includes("--correccion");
/**
 * `--2p`: la bienvenida al segundo parcial, del 12 de septiembre de 2026:
 * la app por parciales, el banco nuevo en Casos y los 20 simulacros del 2P.
 */
const bienvenida2p = args.includes("--2p");
const LLAVE = process.env.RESEND_API_KEY;
if (!soloHtml && !LLAVE) { console.error("Falta RESEND_API_KEY en el entorno."); process.exit(1); }
if (!soloHtml && !prueba && !lista) { console.error("Uso: --prueba correo | --lista archivo [--si] | --html"); process.exit(1); }

const REMITENTE = "s.ai lab <hola@sailab.com.mx>";
const RESPONDER_A = "hola@sailab.com.mx";
const ASUNTO = "Nuevo en www.sailab.com.mx: 20 exámenes simulacro para el parcial del viernes";
const ENLACE = "https://app.sailab.com.mx/app/simulacros";

/* ── El correo ──────────────────────────────────────────────────────────── */

const TEXTO = `Hola:

Ya está en www.sailab.com.mx el apartado de Exámenes Simulacros: 20 exámenes completos del primer parcial, con el formato real, que se corrigen al contestar y abren la ficha de cada fármaco.

· 150 preguntas de opción múltiple y 5 problemas de laboratorio de 3 incisos.
· Con reloj: 150 minutos, y se entrega solo al agotarse, como en el aula.
· Se corrige al contestar: tocas una opción y al instante ves si acertaste, la correcta y el porqué.
· Y un botón para repasar sobre ese fármaco: abre su ficha, la tabla comparativa de su familia y las fuentes, como en Farmadle.
· Exporta a Anki: cada ventana, o el examen completo, en un archivo que Anki importa directo.
· Al entregar, tu calificación, el desglose por tema y lo fallado, que suma a tu dominio.
· Puedes cerrar y retomar donde ibas.

Entra aquí: ${ENLACE}

Los simulacros son parte de los planes de pago. Si todavía no tienes plan, en la app tocas «Ver planes» y lo activas por WhatsApp en dos minutos.

El parcial es el viernes 11. Un simulacro al día de aquí al viernes es la mejor forma de llegar sabiendo exactamente qué te falta.

Suerte,
www.sailab.com.mx

Si no quieres recibir avisos como este, responde a este correo y te quito de la lista.`;

/*
 * La versión HTML viste con la app: el encabezado lleva la malla verde honda
 * de la portada (el mismo degradado de `--sai-malla-honda`, aplanado a lo
 * que un correo aguanta) con el lockup blanco encima, el cuerpo va sobre el
 * marco #F4F3EF con una tarjeta blanca, la acción es la lima #D2F0A3 con
 * texto oscuro —la regla 2c: la lima solo rellena y lleva tinta encima— y
 * el pie es el verde del pie de la portada, #1F3634 con blanco.
 *
 * Tablas y estilos en línea a propósito: es lo único que Gmail, Outlook y
 * el correo del iPhone pintan igual. El degradado lleva un color plano de
 * respaldo (#276B57) para los clientes que no lo soportan; el logotipo es
 * PNG servido desde la app, porque Gmail no pinta SVG ni imágenes embebidas.
 */
const LOGO = "https://app.sailab.com.mx/assets/logo/lockup-sai-lab-blanco.png";
const ISOTIPO = "https://app.sailab.com.mx/assets/logo/isotipo-circulo-papel.png";

const HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${ASUNTO}</title>
</head>
<body style="margin:0;padding:0;background:#F4F3EF;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">20 exámenes completos del primer parcial, con reloj y con el formato real. Ya están en la app.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F4F3EF">
<tr><td align="center" style="padding:28px 16px 40px">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">

    <!-- Encabezado: la malla verde con el lockup -->
    <tr><td style="border-radius:22px 22px 0 0;background:#276B57;background-image:linear-gradient(124deg,#2A6E96 0%,#2E7A5C 48%,#1F5A3C 100%);padding:36px 36px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
      <img src="${LOGO}" width="134" height="30" alt="s.ai lab" style="display:block;width:134px;height:30px;border:0">
      <p style="margin:34px 0 10px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#D2F0A3">Nuevo en la app</p>
      <h1 style="margin:0;font-size:30px;line-height:1.2;font-weight:300;color:#FFFFFF;letter-spacing:-.01em">Exámenes Simulacros: veinte exámenes completos para el parcial del viernes</h1>
    </td></tr>

    <!-- Las tres cifras, sobre crema -->
    <tr><td style="background:#F2F0E4;padding:0 36px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td width="33%" align="center" style="padding:22px 6px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;border-right:1px solid rgba(13,13,12,.11)">
            <div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">20</div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">exámenes</div>
          </td>
          <td width="34%" align="center" style="padding:22px 6px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;border-right:1px solid rgba(13,13,12,.11)">
            <div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">150<span style="font-size:14px;color:#5C5C55"> + 5</span></div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">preguntas y problemas</div>
          </td>
          <td width="33%" align="center" style="padding:22px 6px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
            <div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">150<span style="font-size:14px;color:#5C5C55"> min</span></div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">con reloj</div>
          </td>
        </tr>
      </table>
    </td></tr>

    <!-- El cuerpo, tarjeta blanca -->
    <tr><td style="background:#FFFFFF;padding:32px 36px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0D0D0C">
      <p style="margin:0 0 20px;font-size:16px;line-height:1.6">Ya está en <a href="https://www.sailab.com.mx" style="color:#0D0D0C;text-decoration:underline">www.sailab.com.mx</a> el apartado de <strong style="font-weight:500">Exámenes Simulacros</strong>: veinte exámenes completos del primer parcial, con el formato real. Se corrigen al contestar, abren la ficha de cada fármaco y se exportan a Anki.</p>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${[
          ["150 preguntas y 5 problemas", "Opción múltiple y problemas de laboratorio de tres incisos, con el peso de cada unidad."],
          ["Con reloj", "150 minutos. Al agotarse se entrega solo, como en el examen de verdad."],
          ["Se corrige al contestar", "Tocas una opción y al instante ves si acertaste, la correcta y el porqué. Nada de esperar al final."],
          ["Repasar sobre este fármaco", "Un botón debajo de cada respuesta abre su ficha, la tabla comparativa de su familia con el fármaco resaltado y las fuentes, como en Farmadle."],
          ["Exporta a Anki", "Cada ventana, o el examen completo, en un archivo que Anki importa directo: pregunta al frente, respuesta y ficha al reverso."],
          ["Suma a tu dominio", "Al entregar ves tu calificación y el desglose por tema; lo fallado se va a «Lo fallado»."],
          ["Cierra y retoma", "Si sales a media prueba, vuelves justo donde ibas."],
        ].map(([t, d]) => `
        <tr>
          <td width="28" valign="top" style="padding:10px 12px 10px 0"><div style="width:10px;height:10px;margin-top:6px;border-radius:5px;background:#5F9E52"></div></td>
          <td valign="top" style="padding:10px 0;border-bottom:1px solid rgba(13,13,12,.11)">
            <div style="font-size:16px;line-height:1.4;color:#0D0D0C">${t}</div>
            <div style="margin-top:3px;font-size:14px;line-height:1.55;color:#5C5C55">${d}</div>
          </td>
        </tr>`).join("")}
      </table>
    </td></tr>

    <!-- La acción: lima con tinta encima -->
    <tr><td align="center" style="background:#FFFFFF;padding:22px 36px 30px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr><td align="center" style="border-radius:12px;background:#D2F0A3">
          <a href="${ENLACE}" style="display:inline-block;padding:15px 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;font-weight:500;color:#14201E;text-decoration:none">Abrir los simulacros</a>
        </td></tr>
      </table>
      <p style="margin:14px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;color:#686862">app.sailab.com.mx → Exámenes Simulacros</p>
    </td></tr>

    <!-- Plan y parcial -->
    <tr><td style="background:#FFFFFF;border-top:1px solid rgba(13,13,12,.11);padding:24px 36px 30px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0D0D0C">
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#5C5C55">Los simulacros son parte de los planes de pago. Si todavía no tienes plan, en la app tocas <strong style="font-weight:500;color:#0D0D0C">Ver planes</strong> y lo activas por WhatsApp en dos minutos.</p>
      <p style="margin:0;font-size:15px;line-height:1.6;color:#5C5C55">El parcial es el <strong style="font-weight:500;color:#0D0D0C">viernes 11</strong>. Un simulacro al día de aquí al viernes es la mejor forma de llegar sabiendo exactamente qué te falta.</p>
    </td></tr>

    <!-- El pie: el verde del pie de la portada -->
    <tr><td style="border-radius:0 0 22px 22px;background:#1F3634;padding:26px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td valign="middle" width="40"><img src="${ISOTIPO}" width="32" height="32" alt="" style="display:block;width:32px;height:32px;border-radius:16px;border:0"></td>
          <td valign="middle" style="padding-left:12px;font-size:14px;line-height:1.5;color:#FFFFFF">Suerte en el parcial.<br><a href="https://www.sailab.com.mx" style="color:rgba(255,255,255,.7);text-decoration:none">www.sailab.com.mx</a></td>
        </tr>
      </table>
      <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:rgba(255,255,255,.6)">Recibes este correo porque tienes cuenta en www.sailab.com.mx. Si no quieres avisos como este, responde a este correo y te quito de la lista.</p>
    </td></tr>

  </table>

</td></tr>
</table>
</body>
</html>`;

const ASUNTO_CORRECCION = "Corrección: el parcial es el viernes 11, no el jueves";
const TEXTO_CORRECCION = `Hola:

Una corrección al correo de hace un rato: el parcial es el VIERNES 11, no el jueves. El resto sigue igual: los 20 exámenes simulacro ya están en www.sailab.com.mx.

Perdón por la confusión, y suerte el viernes.
www.sailab.com.mx`;
const HTML_CORRECCION = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ASUNTO_CORRECCION}</title></head>
<body style="margin:0;padding:0;background:#F4F3EF">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F4F3EF"><tr><td align="center" style="padding:28px 16px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
  <tr><td style="border-radius:22px 22px 0 0;background:#276B57;background-image:linear-gradient(124deg,#2A6E96 0%,#2E7A5C 48%,#1F5A3C 100%);padding:30px 36px 26px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <img src="${LOGO}" width="134" height="30" alt="" style="display:block;width:134px;height:30px;border:0">
    <p style="margin:26px 0 8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#D2F0A3">Corrección</p>
    <h1 style="margin:0;font-size:28px;line-height:1.2;font-weight:300;color:#FFFFFF">El parcial es el viernes 11, no el jueves</h1>
  </td></tr>
  <tr><td style="background:#FFFFFF;padding:28px 36px 30px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0D0D0C">
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6">Una corrección al correo de hace un rato: el parcial es el <strong style="font-weight:500">viernes 11</strong>, no el jueves. El resto sigue igual: los 20 exámenes simulacro ya están en la app.</p>
    <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#5C5C55">Perdón por la confusión, y suerte el viernes.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="border-radius:12px;background:#D2F0A3">
      <a href="${ENLACE}" style="display:inline-block;padding:14px 26px;font-size:16px;font-weight:500;color:#14201E;text-decoration:none">Abrir los simulacros</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="border-radius:0 0 22px 22px;background:#1F3634;padding:20px 36px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:rgba(255,255,255,.7)">
    <a href="https://www.sailab.com.mx" style="color:#FFFFFF;text-decoration:none">www.sailab.com.mx</a>
  </td></tr>
</table></td></tr></table></body></html>`;

const ASUNTO_2P = "Bienvenido al segundo parcial: la app ya está lista para el 16 de octubre";
const TEXTO_2P = `Hola:

Pasó el primer parcial y la app ya está acomodada para el segundo, que es el viernes 16 de octubre.

Lo nuevo:

· La app se organiza por parcial. Arriba hay cuatro pestañas: primer, segundo, tercer parcial y final. Con «Segundo parcial» puesto, Casos, el diagnóstico, el repaso, el plan y la cuenta regresiva se acomodan a ese temario.
· 300 preguntas nuevas del segundo parcial en Casos, repartidas en opción múltiple, repaso y escribir el fármaco, y 10 problemas de laboratorio de tres incisos con su procedimiento.
· 20 simulacros del segundo parcial: 150 preguntas y 5 problemas, con reloj, corrección al contestar, la ficha de cada fármaco para repasar y exportación a Anki.
· El apartado de simulacros rediseñado: ves cuál te toca, cuál dejaste a medias y tu calificación en cada uno.

Entra aquí: ${ENLACE}

Los simulacros y el banco completo son parte de los planes de pago. Si todavía no tienes plan, en la app tocas «Ver planes» y lo activas por WhatsApp en dos minutos.

Un simulacro por semana desde ahora, y uno al día la última semana, es la forma de llegar al 16 sabiendo qué te falta.

Suerte,
www.sailab.com.mx

Si no quieres recibir avisos como este, responde a este correo y te quito de la lista.`;
const HTML_2P = HTML
  .replace(/Nuevo en la app/g, "Segundo parcial")
  .replace("Exámenes Simulacros: veinte exámenes completos para el parcial del viernes", "La app ya está lista para el segundo parcial")
  .replace(`<div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">20</div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">exámenes</div>`, `<div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">300</div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">preguntas nuevas</div>`)
  .replace(`<div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">150<span style="font-size:14px;color:#5C5C55"> + 5</span></div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">preguntas y problemas</div>`, `<div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">20</div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">simulacros del 2P</div>`)
  .replace(`<div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">150<span style="font-size:14px;color:#5C5C55"> min</span></div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">con reloj</div>`, `<div style="font-size:30px;line-height:1;font-weight:300;color:#0D0D0C">16<span style="font-size:14px;color:#5C5C55"> oct</span></div>
            <div style="margin-top:8px;font-size:12px;color:#5C5C55">el examen</div>`)
  .replace(/Ya está en <a href="https:\/\/www\.sailab\.com\.mx"[^>]*>www\.sailab\.com\.mx<\/a> el apartado de[\s\S]*?<\/p>/, `Pasó el primer parcial y <a href="https://www.sailab.com.mx" style="color:#0D0D0C;text-decoration:underline">www.sailab.com.mx</a> ya está acomodada para el segundo, que es el <strong style="font-weight:500">viernes 16 de octubre</strong>.</p>`)
  .replace(/<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\s*<tr>\s*<td width="28"[\s\S]*?<\/table>/, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${[
    ["La app por parcial", "Arriba hay cuatro pestañas. Con «Segundo parcial» puesto, Casos, el diagnóstico, el repaso, el plan y la cuenta regresiva se acomodan a ese temario."],
    ["300 preguntas nuevas en Casos", "Repartidas en opción múltiple, repaso y escribir el fármaco, más 10 problemas de laboratorio con su procedimiento."],
    ["20 simulacros del segundo parcial", "150 preguntas y 5 problemas, con reloj y corrección al contestar. La ficha de cada fármaco para repasar, y todo se exporta a Anki."],
    ["El apartado de simulacros, rediseñado", "Ves cuál te toca, cuál dejaste a medias y tu calificación en cada uno."],
  ].map(([t, d]) => `
        <tr>
          <td width="28" valign="top" style="padding:10px 12px 10px 0"><div style="width:10px;height:10px;margin-top:6px;border-radius:5px;background:#5F9E52"></div></td>
          <td valign="top" style="padding:10px 0;border-bottom:1px solid rgba(13,13,12,.11)">
            <div style="font-size:16px;line-height:1.4;color:#0D0D0C">${t}</div>
            <div style="margin-top:3px;font-size:14px;line-height:1.55;color:#5C5C55">${d}</div>
          </td>
        </tr>`).join("")}
      </table>`)
  .replace(/El parcial es el <strong[^>]*>viernes 11<\/strong>\. Un simulacro al día de aquí al viernes es la mejor forma de llegar sabiendo exactamente qué te falta\./, `El examen es el <strong style="font-weight:500;color:#0D0D0C">viernes 16 de octubre</strong>. Un simulacro por semana desde ahora, y uno al día la última semana, es la forma de llegar sabiendo qué te falta.`)
  .replace("Los simulacros son parte de los planes de pago.", "Los simulacros y el banco completo son parte de los planes de pago.");

const asunto = correccion ? ASUNTO_CORRECCION : bienvenida2p ? ASUNTO_2P : ASUNTO;
const texto = correccion ? TEXTO_CORRECCION : bienvenida2p ? TEXTO_2P : TEXTO;
const html = correccion ? HTML_CORRECCION : bienvenida2p ? HTML_2P : HTML;

if (soloHtml) { process.stdout.write(html); process.exit(0); }

/* ── Los destinatarios ──────────────────────────────────────────────────── */

function leerCorreos(ruta) {
  const crudo = readFileSync(ruta.replace(/^~/, process.env.HOME ?? ""), "utf8");
  const patron = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
  const vistos = new Set();
  for (const m of crudo.match(patron) ?? []) vistos.add(m.toLowerCase());
  return [...vistos];
}

const destinatarios = prueba ? [prueba] : leerCorreos(lista);
if (!destinatarios.length) { console.error("No encontré ningún correo en la lista."); process.exit(1); }

console.log(`${destinatarios.length} ${destinatarios.length === 1 ? "destinatario" : "destinatarios"}`);
if (!prueba && !confirmado) {
  console.log(destinatarios.slice(0, 10).join("\n") + (destinatarios.length > 10 ? "\n…" : ""));
  console.log("\nNo se mandó nada. Para mandar de verdad, agrega --si.");
  process.exit(0);
}

/* ── El envío ───────────────────────────────────────────────────────────── */

async function mandarLote(correos) {
  const cuerpo = correos.map((to) => ({
    from: REMITENTE,
    to: [to],
    reply_to: RESPONDER_A,
    subject: asunto,
    text: texto,
    html: html,
  }));
  const r = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${LLAVE}`, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Resend ${r.status}: ${JSON.stringify(d)}`);
  return d?.data?.length ?? correos.length;
}

let enviados = 0;
for (let i = 0; i < destinatarios.length; i += 100) {
  const lote = destinatarios.slice(i, i + 100);
  try {
    enviados += await mandarLote(lote);
    console.log(`enviados ${enviados} de ${destinatarios.length}`);
  } catch (e) {
    console.error(`falló el lote que empieza en ${lote[0]}: ${e.message}`);
    process.exit(1);
  }
  /* Resend admite dos peticiones por segundo; un respiro entre lotes. */
  if (i + 100 < destinatarios.length) await new Promise((r) => setTimeout(r, 600));
}
console.log(prueba ? `Correo de prueba mandado a ${prueba}.` : `Listo: ${enviados} correos.`);
