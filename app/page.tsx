"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Menisco } from "@/components/ui/menisco";
import { Rotulo } from "@/components/ui/rotulo";
import { sitio } from "@/lib/sitio";

/** Traduce el código que manda Supabase en la URL a algo que el alumno entienda. */
function motivo(codigo: string): string {
  if (codigo === "otp_expired" || codigo === "enlace_invalido")
    return "Ese enlace ya se usó o se venció. Cada enlace sirve una sola vez.";
  if (codigo === "access_denied" || codigo === "sin_codigo")
    return "El enlace no se pudo validar. Entra con tu contraseña o pide otro.";
  return "No se pudo iniciar sesión. Intenta de nuevo.";
}

/** Lo mismo para los errores que devuelve el SDK, que vienen en inglés. */
function traducir(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "Correo o contraseña incorrectos. Si nunca creaste contraseña, usa «Entrar con un enlace».";
  if (m.includes("email not confirmed"))
    return "Falta confirmar tu correo: abre el enlace que te mandamos.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Ese correo ya tiene cuenta. Entra con tu contraseña, o pide una nueva desde «Olvidé mi contraseña».";
  if (m.includes("password should be"))
    return "La contraseña es muy corta: mínimo 8 caracteres.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
  return mensaje;
}

// Crea el cliente solo si hay env vars (evita romper el build/prerender sin llaves)
function getSB() {
  try { return createClient(); } catch { return null; }
}

const MINIMO = 8;

type Estado =
  | "idle"
  | "trabajando"
  | "enlace-enviado"
  | "reset-enviado"
  | "confirma-correo";

export default function Landing() {
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<Estado>("idle");
  const [fallo, setFallo] = useState<string | null>(null);
  const [salio, setSalio] = useState(false);
  /**
   * El correo de la sesión, o `""` si no hay.
   *
   * Arranca en `""` a propósito: así el formulario existe en el HTML que manda
   * el servidor. Antes esperaba a saber si había sesión, y eso dejaba la
   * pantalla de entrada en blanco hasta que respondiera Supabase — o para
   * siempre, si el JavaScript no cargaba. Quien sí tenga sesión ve el
   * formulario un instante antes de que aparezca su panel; ese es el caso raro
   * en una pantalla de login, y es el barato de los dos.
   */
  const [cuenta, setCuenta] = useState("");

  // Supabase manda el error del enlace en el fragmento (#error=...), que nunca
  // llega al servidor; el callback lo repite en ?error=... cuando sí lo ve.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const codigo =
      query.get("error") || hash.get("error_code") || hash.get("error") || null;
    if (codigo) setFallo(motivo(codigo));
    if (query.get("salio")) setSalio(true);
    if (codigo || query.get("salio")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  // Con sesión abierta se dice quién está adentro y se deja elegir, en vez de
  // rebotar a /app sin forma de volver.
  useEffect(() => {
    const sb = getSB();
    if (!sb) { setCuenta(""); return; }
    sb.auth
      .getUser()
      .then(({ data }) => setCuenta(data.user?.email ?? ""))
      .catch(() => setCuenta(""));
  }, []);

  function empezar() {
    setFallo(null);
    setEstado("trabajando");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSB();
    if (!sb) { setFallo("Al sitio le faltan las llaves de Supabase."); return; }
    if (clave.length < MINIMO) {
      setFallo(`La contraseña debe tener al menos ${MINIMO} caracteres.`);
      return;
    }
    empezar();

    if (modo === "entrar") {
      const { error } = await sb.auth.signInWithPassword({ email, password: clave });
      if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
      window.location.href = "/app";
      return;
    }

    const { data, error } = await sb.auth.signUp({
      email,
      password: clave,
      options: { emailRedirectTo: `${sitio()}/auth/callback` },
    });
    if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
    // Con confirmación de correo activada no hay sesión todavía.
    if (data.session) window.location.href = "/app";
    else setEstado("confirma-correo");
  }

  /** Para quien ya tiene cuenta pero nunca puso contraseña. */
  async function mandarEnlace() {
    const sb = getSB();
    if (!sb || !email) { setFallo("Escribe tu correo primero."); return; }
    empezar();
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${sitio()}/auth/callback` },
    });
    if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
    setEstado("enlace-enviado");
  }

  async function recuperar() {
    const sb = getSB();
    if (!sb || !email) { setFallo("Escribe tu correo primero."); return; }
    empezar();
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${sitio()}/auth/callback?next=/auth/recuperar`,
    });
    if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
    setEstado("reset-enviado");
  }

  const trabajando = estado === "trabajando";

  return (
    <main className="grid min-h-screen place-items-center bg-superficie px-4 py-8">
      <div className="w-full max-w-[420px]">
        <span className="mx-auto mb-5 block h-8 w-8 text-lavanda-600">
          <Menisco nivel={65} className="h-full w-full" />
        </span>

        <h1 className="text-center text-display-m font-display text-tinta">
          s<span className="text-apagado-claro">_</span>ai
        </h1>

        <p className="mx-auto mt-4 max-w-medida text-center text-cuerpo text-apagado">
          Haz tu diagnóstico, practica con casos clínicos y desbloquea tu{" "}
          <b className="font-titulo text-tinta">mapa de estudio con IA</b>.
        </p>

        {fallo && <Aviso className="mt-7">{fallo}</Aviso>}
        {salio && <Aviso tono="bien" className="mt-7">Cerraste sesión.</Aviso>}
        {estado === "enlace-enviado" && (
          <Aviso tono="bien" className="mt-7">
            Te mandamos un enlace a <b className="font-titulo">{email}</b>. Ábrelo en
            este dispositivo para entrar.
          </Aviso>
        )}
        {estado === "reset-enviado" && (
          <Aviso tono="bien" className="mt-7">
            Te mandamos un correo a <b className="font-titulo">{email}</b> para poner
            una contraseña nueva.
          </Aviso>
        )}
        {estado === "confirma-correo" && (
          <Aviso tono="bien" className="mt-7">
            Cuenta creada. Confirma tu correo con el enlace que te mandamos a{" "}
            <b className="font-titulo">{email}</b> y luego entra con tu contraseña.
          </Aviso>
        )}

        {cuenta ? (
          <div className="mt-7 grid gap-3">
            <p className="text-center text-cuerpo-s text-apagado">
              Ya iniciaste sesión como{" "}
              <b className="font-titulo text-tinta">{cuenta}</b>.
            </p>
            <Boton ancho="completo" onClick={() => { window.location.href = "/app"; }}>
              Entrar a la app
            </Boton>
            <Boton
              variante="sobrio"
              ancho="completo"
              onClick={() => { window.location.href = "/auth/salir"; }}
            >
              Salir y usar otro correo
            </Boton>
          </div>
        ) : (
          <>
            <div className="mt-7 flex gap-2">
              <Boton
                variante={modo === "entrar" ? "sobrio" : "fantasma"}
                ancho="completo"
                onClick={() => { setModo("entrar"); setFallo(null); }}
              >
                Entrar
              </Boton>
              <Boton
                variante={modo === "crear" ? "sobrio" : "fantasma"}
                ancho="completo"
                onClick={() => { setModo("crear"); setFallo(null); }}
              >
                Crear cuenta
              </Boton>
            </div>

            <form onSubmit={enviar} className="mt-5 grid gap-4">
              <Campo
                etiqueta="Correo"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                autoComplete="email"
              />
              <Campo
                etiqueta="Contraseña"
                type="password"
                required
                minLength={MINIMO}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="••••••••"
                autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                pista={modo === "crear" ? `Mínimo ${MINIMO} caracteres.` : undefined}
              />
              <Boton type="submit" ancho="completo" disabled={trabajando}>
                {trabajando
                  ? "Un momento…"
                  : modo === "entrar"
                    ? "Entrar"
                    : "Crear mi cuenta"}
              </Boton>
            </form>

            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Boton variante="fantasma" disabled={trabajando} onClick={recuperar}>
                Olvidé mi contraseña
              </Boton>
              <Boton variante="fantasma" disabled={trabajando} onClick={mandarEnlace}>
                Entrar con un enlace
              </Boton>
            </div>
          </>
        )}

        <Rotulo className="mt-5 text-center text-apagado-claro">
          farmacología · uanl
        </Rotulo>
      </div>
    </main>
  );
}
