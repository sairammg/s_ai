"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Banner } from "@/components/sai";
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

export default function Entrar() {
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  /* «Crear cuenta» desde la portada llega como `/entrar?modo=crear` y abre la
     pestaña de alta. Se lee en un efecto y no con `useSearchParams`: ese
     gancho exige un `Suspense` alrededor en el build de Next 14, y para una
     sola letra de la URL no vale la pena el andamio. */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("modo") === "crear") setModo("crear");
  }, []);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [nombre, setNombre] = useState("");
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
        //
        // EL NOMBRE ES NUEVO, y viene de la pantalla del catálogo: su alta
        // pide «Nombre · como te dicen en clase». Se guarda en los metadatos
        // del usuario, que es donde Supabase los pone sin tabla propia. Con
        // esto el Tutor puede saludar por el nombre, que era lo único que le
        // faltaba: hoy dice «Hola de nuevo» a secas porque no había de dónde
        // sacarlo. Las cuentas que ya existen no lo tienen, así que el saludo
        // sigue funcionando sin él.
        data: { tiene_clave: true, ...(nombre.trim() ? { nombre: nombre.trim() } : {}) },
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


  /* La lámina de la derecha cambia con el paso, como en el catálogo. */
  const lamina = estado === "codigo-enviado" || (estado === "trabajando" && codigo)
    ? { titulo: <>Sin contraseñas<br />que olvidar.</>, pie: null }
    : modo === "crear"
      ? { titulo: <>Empieza por<br />lo que no sabes.</>, pie: "Gratis mientras seas estudiante." }
      : { titulo: <>Cada materia.<br />Un solo lab.</>, pie: "Estudia lo que sí traes débil, no lo que ya te sabes." };

  return (
    /* Esta ruta ES el destino de «Entrar», así que no lleva ancla ni
       desplazamiento: se llega aquí, no se baja hasta aquí. */
    <main className="auth">
      <div className="auth-form">
        <span className="logo"><span className="orb" aria-hidden />s_ai</span>

        <div>
          {fallo && <Banner tone="aviso">{fallo}</Banner>}
          {salio && <Banner tone="info">Cerraste sesión.</Banner>}

          {cuenta ? (
            <>
              <h1 className="h-xl">Ya estás dentro</h1>
              <p className="mute auth-entrada">
                Iniciaste sesión como <b>{cuenta}</b>.
              </p>
              <button className="btn btn-dark btn-block"
                      onClick={() => { window.location.href = "/app"; }}>
                Entrar a la app
              </button>
              <div className="auth-salida">
                <button className="btn btn-line btn-block"
                        onClick={() => { window.location.href = "/auth/salir"; }}>
                  Salir y usar otro correo
                </button>
              </div>
            </>
          ) : estado === "poner-clave" ? (
            /* El correo ya quedó confirmado con el código, así que aquí no se
               vuelve a validar nada: solo se elige contraseña. Es opcional a
               propósito — obligarla convierte un alta de dos pasos en una de
               tres, y el código por sí solo ya sirve para entrar siempre. */
            <form onSubmit={guardarClave}>
              <h1 className="h-xl">Listo, ya estás dentro</h1>
              <p className="mute auth-entrada">
                ¿Quieres una contraseña para la próxima? Así entras sin esperar
                el correo. Tu correo seguirá funcionando igual.
              </p>
              <div className="row">
                <label className="label" htmlFor="clave-nueva">Contraseña</label>
                <input
                  id="clave-nueva"
                  className="field"
                  type="password"
                  minLength={MINIMO}
                  required
                  autoFocus
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  placeholder={`Mínimo ${MINIMO} caracteres`}
                  autoComplete="new-password"
                />
              </div>
              <button className="btn btn-dark btn-block" type="submit"
                      disabled={guardando || clave.length < MINIMO}>
                {guardando ? "Guardando…" : "Guardar y entrar"}
              </button>
              <div className="auth-salida">
                <button type="button" className="btn btn-ghost btn-sm auth-ghost"
                        disabled={guardando} onClick={saltarClave}>
                  Ahora no, entrar directo
                </button>
              </div>
            </form>
          ) : estado === "codigo-enviado" || (estado === "trabajando" && codigo) ? (
            <form onSubmit={verificarCodigo}>
              <h1 className="h-xl">Revisa tu correo</h1>
              <p className="mute auth-entrada">
                {proposito === "recuperar"
                  ? "Para poner contraseña nueva te mandamos un código de seis dígitos a "
                  : yaTeniaCuenta
                  ? "Ese correo ya tiene cuenta, así que no creamos otra. Te mandamos un código de seis dígitos a "
                  : modo === "crear"
                  ? "Cuenta creada. Para confirmar tu correo te mandamos un código de seis dígitos a "
                  : "Mandamos un código de seis dígitos a "}
                <b>{email}</b>. Vence en diez minutos.
              </p>

              <Digitos valor={codigo} onCambio={setCodigo} />

              <p className="tiny auth-reenvio">
                {espera > 0 ? <>¿No llegó? Reenviar en <span className="num">{espera}</span> s</> : "¿No llegó?"}
                {espera === 0 && (
                  <button type="button" className="btn btn-ghost btn-sm auth-ghost"
                          disabled={trabajando}
                          onClick={proposito === "recuperar" ? recuperar : mandarCodigo}>
                    Reenviar código
                  </button>
                )}
              </p>

              <button className="btn btn-dark btn-block" type="submit"
                      disabled={trabajando || codigo.length < 6}>
                {trabajando
                  ? (proposito === "recuperar" ? "Comprobando…" : "Entrando…")
                  : "Confirmar"}
              </button>
              <div className="auth-salida">
                <button type="button" className="btn btn-ghost btn-sm auth-ghost"
                        onClick={() => {
                          setEstado("idle"); setCodigo(""); setFallo(null);
                          setProposito("entrar"); setYaTeniaCuenta(false);
                        }}>
                  Usar mi contraseña
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="tabs" role="tablist" aria-label="Entrar o crear cuenta">
                <button type="button" role="tab" aria-selected={modo === "entrar"}
                        className={modo === "entrar" ? "on" : undefined}
                        onClick={() => { setModo("entrar"); setFallo(null); setConClave(true); }}>
                  Entrar
                </button>
                <button type="button" role="tab" aria-selected={modo === "crear"}
                        className={modo === "crear" ? "on" : undefined}
                        onClick={() => { setModo("crear"); setFallo(null); setConClave(false); }}>
                  Crear cuenta
                </button>
              </div>

              <h1 className="h-xl">
                {modo === "crear" ? "Crea tu cuenta" : "Bienvenido de vuelta"}
              </h1>
              <p className="mute auth-entrada">
                {modo === "crear"
                  ? "Gratis mientras seas estudiante. Toma menos de un minuto."
                  : "Diagnostica lo que traes débil, practica con casos clínicos y pregúntale al tutor lo que no te cuadre."}
              </p>

              <form onSubmit={conClave ? enviar : (e) => { e.preventDefault(); mandarCodigo(); }}>
                {modo === "crear" && (
                  <div className="row">
                    <label className="label" htmlFor="nombre">Nombre</label>
                    <input
                      id="nombre"
                      className="field"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Como te dicen en clase"
                      autoComplete="given-name"
                    />
                  </div>
                )}

                <div className="row">
                  <label className="label" htmlFor="correo">
                    {modo === "crear" ? "Correo institucional" : "Correo"}
                  </label>
                  <input
                    id="correo"
                    className="field"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    autoComplete="email"
                  />
                </div>

                {conClave && (
                  <div className="row">
                    <label className="label" htmlFor="clave">Contraseña</label>
                    <input
                      id="clave"
                      className="field"
                      type="password"
                      required
                      minLength={MINIMO}
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      placeholder={modo === "crear" ? `Mínimo ${MINIMO} caracteres` : "••••••••"}
                      autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                    />
                  </div>
                )}

                <button className="btn btn-dark btn-block" type="submit" disabled={trabajando}>
                  {trabajando ? "Un momento…" : modo === "entrar" ? "Entrar" : "Crear cuenta"}
                </button>
              </form>

              {/* El «o» y la segunda forma de entrar. En «crear» no aparece: el
                  alta sin contraseña ya ES por código, y ofrecer las dos al
                  mismo tiempo obliga a elegir entre dos cosas iguales. */}
              {modo === "entrar" && (
                <>
                  <div className="divider">o</div>
                  <button type="button" className="btn btn-line btn-block"
                          disabled={trabajando}
                          onClick={() => {
                            if (conClave) { setConClave(false); setClave(""); setFallo(null); }
                            else mandarCodigo();
                          }}>
                    {conClave ? "Mejor mándame un código" : "Mándame el código"}
                  </button>
                  <div className="auth-salida">
                    <button type="button" className="btn btn-ghost btn-sm auth-ghost"
                            disabled={trabajando} onClick={recuperar}>
                      Olvidé mi contraseña
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <p className="auth-foot">farmacología</p>
      </div>

      <div className="auth-art soft-grad">
        <div className="q">
          <h3 className="h-lg">{lamina.titulo}</h3>
          {lamina.pie && <p className="mute auth-lamina-pie">{lamina.pie}</p>}
        </div>
      </div>
    </main>
  );
}

/**
 * LOS SEIS DÍGITOS.
 *
 * El catálogo dibuja seis cajas y el campo anterior era una sola. Seis cajas
 * se leen mejor —el alumno ve cuántas faltan sin contar— pero solo si se
 * comportan como una: pegar el código entero tiene que repartirlo, borrar
 * tiene que retroceder, y las flechas tienen que moverse. Sin eso, seis cajas
 * son seis oportunidades de quedarte atascado.
 */
function Digitos({ valor, onCambio }: { valor: string; onCambio: (v: string) => void }) {
  const cajas = React.useRef<(HTMLInputElement | null)[]>([]);
  const d = valor.padEnd(6, " ").slice(0, 6).split("");

  function escribir(i: number, texto: string) {
    const limpio = texto.replace(/\D/g, "");
    if (!limpio) return;
    /* Pegar el código entero: se reparte desde donde estás. */
    const siguiente = (valor.slice(0, i) + limpio + valor.slice(i + limpio.length)).replace(/\D/g, "").slice(0, 6);
    onCambio(siguiente);
    const destino = Math.min(i + limpio.length, 5);
    cajas.current[destino]?.focus();
  }

  return (
    <div className="code-row">
      {d.map((c, i) => (
        <input
          key={i}
          /* `sai-tipo-propia` NO es decoración: es lo que impide que estos seis
             dígitos se encojan en el teléfono.

             `global.css` fuerza `font-size: 16px !important` a todo input bajo
             900 px, porque iOS hace zoom al enfocar un campo de menos de 16 y
             la pantalla salta. Y deja una salida para lo que mide grande a
             propósito: esta clase. Existía desde entonces y NO ESTABA PUESTA
             EN NINGÚN COMPONENTE del repo, así que la casilla —24 px en
             escritorio— se pintaba a 16 en cualquier celular. Los seis dígitos
             son lo único que hay en esa pantalla; que sean grandes es el
             diseño.

             24 pasa el suelo de 16 con holgura, así que el zoom no se dispara
             igual. */
          className="sai-tipo-propia"
          ref={(el) => { cajas.current[i] = el; }}
          value={c.trim()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={6}
          aria-label={`Dígito ${i + 1} de 6`}
          autoFocus={i === 0}
          onChange={(e) => escribir(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !c.trim() && i > 0) {
              e.preventDefault();
              onCambio(valor.slice(0, i - 1));
              cajas.current[i - 1]?.focus();
            }
            if (e.key === "ArrowLeft" && i > 0) cajas.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < 5) cajas.current[i + 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}
