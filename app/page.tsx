"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Menisco } from "@/components/ui/menisco";
import { Rotulo } from "@/components/ui/rotulo";
import { sitio } from "@/lib/sitio";
// Con alias: el componente por omisión de esta ruta ya se llama `Landing`
// (es la pantalla de entrada). `Portada` además dice mejor qué es.
import { Landing as Portada } from "@/components/inicio/landing";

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
    return "Correo o contraseña incorrectos. Si nunca pusiste una, toca «Mejor mándame un código» y entra por correo.";
  if (m.includes("email not confirmed"))
    return "Falta confirmar tu correo. Toca «Entrar con un código» y escribe el que te llegue.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Ese correo ya tiene cuenta. Entra con tu contraseña, o pide una nueva desde «Olvidé mi contraseña».";
  if (m.includes("password should be"))
    return "La contraseña es muy corta: mínimo 8 caracteres.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
  if (m.includes("token has expired") || m.includes("expired"))
    return "Ese código no sirve: o ya venció, o no coincide, o ya se usó. Pide uno nuevo y usa el del último correo.";
  if (m.includes("invalid") && m.includes("token"))
    return "Ese código no es. Revísalo o pide uno nuevo.";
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
  | "codigo-enviado"
  | "poner-clave";

/**
 * A quién ya se le ofreció poner contraseña en este dispositivo.
 *
 * Quien entra por código no tiene contraseña, y hasta ahora la única forma de
 * conseguir una era «Olvidé mi contraseña» — un camino absurdo para alguien
 * que nunca tuvo ninguna. Ahora se ofrece justo después de confirmar el
 * código, que es el momento en que el alumno ya demostró que el correo es
 * suyo. Si dice que no, no se le vuelve a preguntar aquí: lo tiene en Cuenta.
 */
const CLAVE_OFRECIDA = "sai-clave-ofrecida";

function yaSeOfrecio(correo: string): boolean {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_OFRECIDA) || "[]");
    return Array.isArray(v) && v.includes(correo.toLowerCase());
  } catch { return false; }
}

function marcarOfrecida(correo: string) {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_OFRECIDA) || "[]");
    const lista = Array.isArray(v) ? v : [];
    lista.push(correo.toLowerCase());
    localStorage.setItem(CLAVE_OFRECIDA, JSON.stringify(lista.slice(-20)));
  } catch {}
}

/** Segundos antes de poder pedir otro código. Evita machacar el correo. */
const ESPERA_REENVIO = 45;

export default function Landing() {
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<Estado>("idle");
  const [fallo, setFallo] = useState<string | null>(null);
  const [salio, setSalio] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [espera, setEspera] = useState(0);
  /** Guardando la contraseña recién elegida. Separado de `trabajando`: ese
   *  estado saca de la pantalla, y además se enciende al entrar con
   *  contraseña, que también tiene `clave` llena. */
  const [guardando, setGuardando] = useState(false);
  /** Para qué se pidió el código: entrar, o poner contraseña nueva. */
  const [proposito, setProposito] = useState<"entrar" | "recuperar">("entrar");
  /** El correo del alta ya tenía cuenta: se le manda código de entrada, no de alta. */
  const [yaTeniaCuenta, setYaTeniaCuenta] = useState(false);
  /**
   * Si se muestra el campo de contraseña.
   *
   * Arranca apagado: el camino normal es el código. Quien se dio de alta por
   * código no tiene contraseña, y pedírsela de entrada es enseñarle un
   * formulario que no puede llenar. El que sí la tiene la pide en un toque.
   */
  /**
   * Si se pide la contraseña en el formulario.
   *
   * Entrar arranca CON ella: quien vuelve ya tiene cuenta y la contraseña es
   * más rápida que esperar un correo. Crear cuenta arranca sin ella y siempre
   * confirma con código — la contraseña se ofrece después, cuando el correo ya
   * quedó verificado y no hay que pedirla dos veces.
   */
  const [conClave, setConClave] = useState(true);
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

  // Cuenta atrás del reenvío. Sin esto, el botón invita a pedir cinco códigos
  // seguidos y solo el último sirve.
  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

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
    const email = leer("correo");
    const clave = leer("clave");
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
      options: {
        emailRedirectTo: `${sitio()}/auth/callback`,
        // Se marca desde el alta: esta cuenta nace CON contraseña, así que al
        // confirmar el código no hay que volver a pedirla. Sin esto, quien se
        // registraba eligiendo contraseña la escribía dos veces seguidas.
        data: { tiene_clave: true },
      },
    });
    if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
    // Con confirmación de correo activada no hay sesión todavía: hay que
    // confirmar el correo. Eso llega como código, igual que al entrar, así
    // que se manda al mismo paso en vez de anunciar un enlace que ya no
    // existe. `verificarCodigo` prueba el tipo `signup`, que es el que le
    // toca a una cuenta recién creada.
    if (data.session) { window.location.href = "/app"; return; }
    setProposito("entrar");
    setCodigo("");
    setEspera(ESPERA_REENVIO);
    setEstado("codigo-enviado");
  }

  /**
   * Manda un código de seis dígitos al correo.
   *
   * Reemplaza al enlace mágico, que era la fuente de casi todos los problemas
   * de entrada: se abre en otro navegador, se vence, o llega al correo del
   * celular mientras la app está en la laptop. El código se escribe donde ya
   * estás. `emailRedirectTo` se manda igual por si el correo del alumno trae
   * la plantilla vieja con enlace: así los dos caminos funcionan.
   */
  async function mandarCodigo() {
    const sb = getSB();
    const email = leer("correo");
    if (!sb || !email) { setFallo("Escribe tu correo primero."); return; }
    empezar();
    const opciones = { emailRedirectTo: `${sitio()}/auth/callback` };
    let existia = false;

    /**
     * Al crear cuenta se pregunta primero SIN permitir alta.
     *
     * `signInWithOtp` no distingue: a un correo ya registrado le manda un
     * código de entrada tan campante, y la pantalla acababa diciendo «cuenta
     * creada» sobre una cuenta que ya existía. Con `shouldCreateUser: false`
     * la llamada falla si el correo no existe —sin mandar nada— y funciona si
     * existe, que es justo la señal que hacía falta. El alta de verdad se hace
     * en el segundo intento.
     *
     * Esto revela si un correo tiene cuenta. Es un intercambio consciente:
     * para un grupo de compañeros de clase pesa más que el alumno entienda
     * qué está pasando que esconder quién está registrado.
     */
    if (modo === "crear") {
      const sonda = await sb.auth.signInWithOtp({
        email,
        options: { ...opciones, shouldCreateUser: false },
      });
      existia = !sonda.error;
    }

    if (!existia) {
      const { error } = await sb.auth.signInWithOtp({
        email,
        options: { ...opciones, shouldCreateUser: true },
      });
      if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
    }
    setYaTeniaCuenta(existia);
    setProposito("entrar");
    setCodigo("");
    setEspera(ESPERA_REENVIO);
    setEstado("codigo-enviado");
  }

  /** Canjea el código por una sesión. */
  async function verificarCodigo(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSB();
    const token = codigo.replace(/\D/g, "");
    if (!sb || token.length < 6) { setFallo("El código son seis dígitos."); return; }
    empezar();

    // Supabase guarda el código bajo un tipo distinto según cómo nació: quien
    // ya tenía cuenta recibe uno de `magiclink`, quien se está creando uno de
    // `signup`, y `email` es el alias genérico. Desde el cliente no hay forma
    // de saber cuál toca, así que se prueban los tres en vez de dejar al
    // alumno con un error que no explica nada. Un tipo que no aplica falla sin
    // consumir el código, así que reintentar es seguro.
    // Recuperar usa su propio tipo: el código nace de `resetPasswordForEmail`
    // y solo `recovery` lo encuentra.
    const tipos = proposito === "recuperar"
      ? (["recovery"] as const)
      : (["email", "magiclink", "signup"] as const);

    let error = null as { message: string } | null;
    for (const tipo of tipos) {
      const intento = await sb.auth.verifyOtp({ email, token, type: tipo });
      if (!intento.error) { error = null; break; }
      error = intento.error;
      // Deja rastro en la consola: el mensaje que ve el alumno es el mismo
      // para «venció», «no coincide» y «ya se usó», y sin esto no hay forma
      // de distinguirlos cuando alguien reporta que no puede entrar.
      console.error(`[otp] tipo=${tipo}`, intento.error);
    }
    if (error) { setFallo(traducir(error.message)); setEstado("codigo-enviado"); return; }

    if (proposito === "recuperar") { window.location.href = "/auth/recuperar"; return; }

    // Ya está dentro: la sesión existe pase lo que pase de aquí en adelante.
    // Si ya tiene contraseña, o ya dijo que no en este dispositivo, se va
    // directo; si no, se le ofrece ponerla ahora que el correo está
    // confirmado y no hace falta pedírselo otra vez.
    const { data } = await sb.auth.getUser();
    if (data.user?.user_metadata?.tiene_clave || yaSeOfrecio(email)) {
      window.location.href = "/app";
      return;
    }
    setClave("");
    setFallo(null);
    setEstado("poner-clave");
  }

  /** Guarda la contraseña recién elegida y entra. */
  async function guardarClave(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSB();
    if (!sb) return;
    if (clave.length < MINIMO) {
      setFallo(`La contraseña debe tener al menos ${MINIMO} caracteres.`);
      return;
    }
    setFallo(null);
    setGuardando(true);
    // `tiene_clave` es lo que evita volver a ofrecerlo desde cualquier
    // dispositivo: vive en la cuenta, no en este navegador.
    const { error } = await sb.auth.updateUser({
      password: clave,
      data: { tiene_clave: true },
    });
    if (error) { setFallo(traducir(error.message)); setGuardando(false); return; }
    marcarOfrecida(email);
    window.location.href = "/app";
  }

  /** Entra sin poner contraseña. No se vuelve a ofrecer en este dispositivo. */
  function saltarClave() {
    marcarOfrecida(email);
    window.location.href = "/app";
  }

  async function recuperar() {
    const sb = getSB();
    const email = leer("correo");
    if (!sb || !email) { setFallo("Escribe tu correo primero."); return; }
    empezar();
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${sitio()}/auth/callback?next=/auth/recuperar`,
    });
    if (error) { setFallo(traducir(error.message)); setEstado("idle"); return; }
    setProposito("recuperar");
    setCodigo("");
    setEspera(ESPERA_REENVIO);
    setEstado("codigo-enviado");
  }

  /**
   * Lo que hay escrito en un campo, venga de React o del autorrelleno.
   *
   * Chrome rellena correo y contraseña sin disparar `change`, así que el
   * estado se queda vacío mientras la pantalla muestra el dato. Sin esto, el
   * alumno ve su correo escrito y la app le contesta «Escribe tu correo
   * primero». Se lee del DOM y de paso se sincroniza el estado.
   */
  function leer(id: "correo" | "clave"): string {
    const campo = typeof document !== "undefined"
      ? (document.getElementById(id) as HTMLInputElement | null)
      : null;
    const valor = (campo?.value ?? "").trim();
    if (id === "correo") { if (valor && valor !== email) setEmail(valor); return valor || email.trim(); }
    if (valor && valor !== clave) setClave(valor);
    return valor || clave;
  }

  const trabajando = estado === "trabajando";

  /** Baja al formulario. `scrollIntoView` y no un `href="#entrar"`: el ancla
   *  salta de golpe y además deja el hash pegado en la barra de direcciones. */
  function irAEntrar() {
    document.getElementById("entrar")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <>
      {/* LA PORTADA VA ENCIMA DEL LOGIN, no en otra ruta.
          `/app` redirige a `/` cuando no hay sesión, así que quien llega sin
          cuenta aterriza aquí y lee de qué va antes de ver un formulario. Y
          quien ya la tiene no pierde nada: el botón lo baja al mismo sitio de
          siempre, que sigue existiendo tal cual.
          Mover el login a otra ruta habría roto ese redirect y le habría
          cambiado el marcador a las cuentas que ya existen. */}
      <Portada onEntrar={irAEntrar} />

      {/* Las LLAVES son obligatorias.
          Un comentario de bloque suelto dentro del JSX no es un comentario:
          es TEXTO, y React lo pinta en la página. Se me coló uno al meter la
          portada y el párrafo entero salió a la vista, entre la banda verde y
          el formulario. Sairam lo vio antes que yo.
          (Y al arreglarlo metí la pos, dentro de este mismo comentario, la
          secuencia que lo cierra: un comentario de bloque termina en la
          PRIMERA que aparece, no en la última. Por eso aquí ya no se escribe.)
          `sai-lienzo` trae el lenguaje de la entrada: la esfera de luz, el
          vidrio y las píldoras. Vive en `app/estilos/lienzo.css` y se aplica
          solo aquí. */}
      <main className="sai-lienzo px-4" id="entrar">
      <div className="w-full max-w-[440px]">
        {/* El titular a dos tonos, que es lo que hace que la referencia se lea
            como producto y no como formulario. El menisco baja de tamaño y se
            pone al lado: era el único elemento de marca y competía con él. */}
        <header className="sai-lienzo-cabecera">
          {/* El isotipo va en tinta, no en lavanda: era la única nota fría de
              una pantalla cálida y se peleaba con la esfera. */}
          <span className="sai-lienzo-isotipo mb-3 block h-7 w-7">
            <Menisco nivel={65} className="h-full w-full" />
          </span>
          <h1 className="sai-lienzo-marca">s_ai</h1>
          <p className="sai-lienzo-entrada">
            Diagnostica lo que traes flojo, practica con casos clínicos y
            pregúntale al tutor lo que no te cuadre.
          </p>
        </header>

        <div className="sai-lienzo-caja">

        {fallo && <Aviso className="mt-7">{fallo}</Aviso>}
        {salio && <Aviso tono="bien" className="mt-7">Cerraste sesión.</Aviso>}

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
        ) : estado === "poner-clave" ? (
          /* El correo ya quedó confirmado con el código, así que aquí no se
             vuelve a validar nada: solo se elige contraseña. Es opcional a
             propósito — obligarla convierte un alta de dos pasos en una de
             tres y el código por sí solo ya sirve para entrar siempre. */
          <form onSubmit={guardarClave} className="mt-7 grid gap-4">
            <Aviso tono="bien">
              Listo, ya estás dentro. ¿Quieres una contraseña para la próxima?
              Así entras sin esperar el correo.
            </Aviso>

            <Campo
              id="clave-nueva"
              etiqueta="Contraseña"
              type="password"
              minLength={MINIMO}
              required
              autoFocus
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              pista={`Mínimo ${MINIMO} caracteres. Tu correo seguirá funcionando igual.`}
            />

            <Boton type="submit" ancho="completo" disabled={guardando || clave.length < MINIMO}>
              {guardando ? "Guardando…" : "Guardar y entrar"}
            </Boton>

            <div className="flex justify-center">
              <Boton variante="fantasma" disabled={guardando} onClick={saltarClave}>
                Ahora no, entrar directo
              </Boton>
            </div>
          </form>
        ) : estado === "codigo-enviado" || estado === "trabajando" && codigo ? (
          /* Paso del código. Ocupa la pantalla completa: pedir seis dígitos y
             al mismo tiempo mostrar el formulario de contraseña sería ruido. */
          <form onSubmit={verificarCodigo} className="mt-7 grid gap-4">
            <Aviso tono="bien">
              {proposito === "recuperar"
                ? "Para poner contraseña nueva te mandé un código de seis dígitos a "
                : yaTeniaCuenta
                ? "Ese correo ya tiene cuenta, así que no creé otra. Te mandé un código de seis dígitos a "
                : modo === "crear"
                ? "Cuenta creada. Para confirmar tu correo te mandé un código de seis dígitos a "
                : "Te mandé un código de seis dígitos a "}
              <b className="font-titulo">{email}</b>. Escríbelo aquí.
            </Aviso>

            <Campo
              etiqueta="Código"
              // `one-time-code` es lo que hace que iOS lo ofrezca solo desde
              // el correo, sin salir de la app.
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              autoFocus
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
              className="sai-tipo-propia text-center text-display-m font-dato tracking-[.32em]"
            />

            <Boton type="submit" ancho="completo" disabled={trabajando || codigo.length < 6}>
              {trabajando
                ? (proposito === "recuperar" ? "Comprobando…" : "Entrando…")
                : (proposito === "recuperar" ? "Continuar" : "Entrar")}
            </Boton>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <Boton
                variante="fantasma"
                disabled={espera > 0 || trabajando}
                onClick={proposito === "recuperar" ? recuperar : mandarCodigo}
              >
                {espera > 0 ? `Reenviar en ${espera}s` : "Reenviar código"}
              </Boton>
              <Boton
                variante="fantasma"
                onClick={() => {
                  setEstado("idle"); setCodigo(""); setFallo(null);
                  setProposito("entrar"); setYaTeniaCuenta(false);
                }}
              >
                Usar contraseña
              </Boton>
            </div>
          </form>
        ) : (
          <>
            {/* Sobre una pista común: medían igual, pero solo una tenía caja
                y la fila se leía cargada a la izquierda. */}
            <div className="sai-lienzo-conmutador mt-7">
              <Boton
                variante={modo === "entrar" ? "sobrio" : "fantasma"}
                ancho="completo"
                onClick={() => { setModo("entrar"); setFallo(null); setConClave(true); }}
              >
                Entrar
              </Boton>
              <Boton
                variante={modo === "crear" ? "sobrio" : "fantasma"}
                ancho="completo"
                onClick={() => { setModo("crear"); setFallo(null); setConClave(false); }}
              >
                Crear cuenta
              </Boton>
            </div>

            <form
              onSubmit={conClave ? enviar : (e) => { e.preventDefault(); mandarCodigo(); }}
              className="mt-5 grid gap-4"
            >
              <Campo
                id="correo"
                etiqueta="Correo"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                autoComplete="email"
                pista={
                  conClave
                    ? undefined
                    : modo === "crear"
                      ? "Te mando un código de seis dígitos para confirmar que el correo es tuyo."
                      : "Te mando un código de seis dígitos. No necesitas contraseña."
                }
              />
              {conClave && (
                <Campo
                  id="clave"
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
              )}
              <Boton type="submit" ancho="completo" disabled={trabajando}>
                {trabajando
                  ? "Un momento…"
                  : modo === "entrar"
                    ? "Entrar"
                    : "Crear mi cuenta"}
              </Boton>
            </form>

            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {conClave ? (
                <>
                  <Boton
                    variante="fantasma"
                    disabled={trabajando}
                    onClick={() => { setConClave(false); setClave(""); setFallo(null); }}
                  >
                    Mejor mándame un código
                  </Boton>
                  {modo === "entrar" && (
                    <Boton variante="fantasma" disabled={trabajando} onClick={recuperar}>
                      Olvidé mi contraseña
                    </Boton>
                  )}
                </>
              ) : modo === "entrar" ? (
                <Boton
                  variante="fantasma"
                  disabled={trabajando}
                  onClick={() => { setConClave(true); setFallo(null); }}
                >
                  Tengo contraseña
                </Boton>
              ) : null}
            </div>
          </>
        )}

        <Rotulo className="mt-5 text-center text-apagado-claro">
          farmacología · uanl
        </Rotulo>
        </div>
      </div>
    </main>
    </>
  );
}
