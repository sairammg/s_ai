"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Banner } from "@/components/sai";

/**
 * Poner contraseña nueva. Se llega aquí desde el correo de recuperación, que
 * pasa antes por /auth/callback: ahí se canjea el código y queda la sesión, así
 * que `updateUser` ya tiene a quién cambiarle la contraseña.
 *
 * También sirve para el alumno que entró por enlace y nunca tuvo contraseña:
 * es la misma pantalla.
 */
const MINIMO = 8;

function getSB() {
  try { return createClient(); } catch { return null; }
}

export default function Recuperar() {
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<"revisando" | "listo" | "sin-sesion" | "guardando">("revisando");
  const [fallo, setFallo] = useState<string | null>(null);

  useEffect(() => {
    const sb = getSB();
    if (!sb) { setEstado("sin-sesion"); return; }
    sb.auth
      .getUser()
      .then(({ data }) => setEstado(data.user ? "listo" : "sin-sesion"))
      .catch(() => setEstado("sin-sesion"));
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSB();
    if (!sb) return;
    if (clave.length < MINIMO) {
      setFallo(`La contraseña debe tener al menos ${MINIMO} caracteres.`);
      return;
    }
    setFallo(null);
    setEstado("guardando");
    const { error } = await sb.auth.updateUser({ password: clave });
    if (error) { setFallo(error.message); setEstado("listo"); return; }
    window.location.href = "/app";
  }

  return (
    /* El mismo armazón que `/entrar`, portado del catálogo: se llega aquí DESDE
       el acceso, y cambiar de idioma a media tarea es lo que hacía esta
       pantalla cuando se quedó con Tailwind crudo. */
    <main className="auth">
      <div className="auth-form">
        <span className="logo"><span className="orb" aria-hidden />s_ai</span>

        <div>
          {fallo && <Banner tone="aviso">{fallo}</Banner>}

          {estado === "sin-sesion" ? (
            <>
              <h1 className="h-xl">Ese enlace ya no vale</h1>
              <p className="mute auth-entrada">
                Los enlaces de recuperación sirven una sola vez y vencen. Pide
                otro desde el acceso y usa el del último correo.
              </p>
              <button className="btn btn-dark btn-block"
                      onClick={() => { window.location.href = "/entrar"; }}>
                Volver a entrar
              </button>
            </>
          ) : estado === "revisando" ? (
            /* Hueco de la altura de un control mientras se comprueba la
               sesión: sin él la columna da un salto al resolverse. */
            <div className="auth-espera" />
          ) : (
            <form onSubmit={guardar}>
              <h1 className="h-xl">Recupera tu acceso</h1>
              <p className="mute auth-entrada">
                Elige una contraseña nueva. Con ella entras sin esperar el
                correo la próxima vez.
              </p>
              <div className="row">
                <label className="label" htmlFor="clave-nueva">Contraseña nueva</label>
                <input
                  id="clave-nueva"
                  className="field"
                  type="password"
                  required
                  minLength={MINIMO}
                  autoFocus
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  placeholder={`Mínimo ${MINIMO} caracteres`}
                  autoComplete="new-password"
                />
              </div>
              <button className="btn btn-dark btn-block" type="submit"
                      disabled={estado === "guardando"}>
                {estado === "guardando" ? "Guardando…" : "Guardar y entrar"}
              </button>

              <div className="card auth-nota">
                <p className="tiny">
                  Si no eras tú quien pidió el cambio, cierra esta página: sin
                  guardar nada, tu contraseña de siempre sigue sirviendo.
                </p>
              </div>
            </form>
          )}
        </div>

        <p className="auth-foot">farmacología · uanl</p>
      </div>

      <div className="auth-art soft-grad">
        <div className="q">
          <h3 className="h-lg">Sin contraseñas<br />que olvidar.</h3>
        </div>
      </div>
    </main>
  );
}
