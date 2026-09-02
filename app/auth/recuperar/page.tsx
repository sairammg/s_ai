"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Banner, Button, TextField, Wordmark } from "@/components/sai";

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
    /* El mismo armazón que `/entrar`, y no por gusto: se llega aquí DESDE el
       login, y hasta ahora esta pantalla era la única del acceso que se había
       quedado con Tailwind crudo —fondo, centrado y anchos escritos a mano—,
       así que el salto desde el correo cambiaba de idioma a media tarea. */
    <main className="sai-entrar">
      <div className="sai-entrar-columna">
        <header className="sai-entrar-cabecera">
          <h1 className="sai-entrar-marca">
            <Wordmark size={44} style={{ fontSize: "inherit" }} />
          </h1>
          <p className="sai-entrar-entrada">Pon tu contraseña nueva.</p>
        </header>

        <div className="sai-entrar-caja">
          {fallo && <Banner tone="aviso">{fallo}</Banner>}

          {estado === "sin-sesion" ? (
            <div className="sai-entrar-grupo">
              <Banner tone="aviso">
                Este enlace ya no es válido. Pide otro desde el login.
              </Banner>
              <Button
                ancho="completo"
                revelar
                onClick={() => { window.location.href = "/"; }}
              >
                Volver al login
              </Button>
            </div>
          ) : estado === "revisando" ? (
            /* Hueco de la altura de un control mientras se comprueba la
               sesión: sin él la caja da un salto al resolverse. */
            <div className="sai-entrar-espera" />
          ) : (
            <form onSubmit={guardar}>
              <TextField
                id="clave-nueva"
                label="Contraseña nueva"
                type="password"
                required
                minLength={MINIMO}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                help={`Mínimo ${MINIMO} caracteres.`}
              />
              <Button
                type="submit"
                ancho="completo"
                revelar
                disabled={estado === "guardando"}
              >
                {estado === "guardando" ? "Guardando…" : "Guardar y entrar"}
              </Button>
            </form>
          )}

          <p className="sai-entrar-pie">farmacología · uanl</p>
        </div>
      </div>
    </main>
  );
}
