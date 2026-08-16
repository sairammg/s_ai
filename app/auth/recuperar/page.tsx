"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Menisco } from "@/components/ui/menisco";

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
    <main className="grid min-h-screen place-items-center bg-superficie px-4 py-8">
      <div className="w-full max-w-[420px]">
        <span className="mx-auto mb-5 block h-8 w-8 text-lavanda-600">
          <Menisco nivel={65} className="h-full w-full" />
        </span>

        <h1 className="text-center text-titulo font-titulo text-tinta">
          Pon tu contraseña
        </h1>

        {fallo && <Aviso className="mt-7">{fallo}</Aviso>}

        {estado === "sin-sesion" ? (
          <>
            <Aviso className="mt-7">
              Este enlace ya no es válido. Pide otro desde el login.
            </Aviso>
            <Boton
              className="mt-4"
              ancho="completo"
              onClick={() => { window.location.href = "/"; }}
            >
              Volver al login
            </Boton>
          </>
        ) : estado === "revisando" ? (
          <div className="mt-7 min-h-tactil" />
        ) : (
          <form onSubmit={guardar} className="mt-7 grid gap-4">
            <Campo
              etiqueta="Contraseña nueva"
              type="password"
              required
              minLength={MINIMO}
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              pista={`Mínimo ${MINIMO} caracteres.`}
            />
            <Boton type="submit" ancho="completo" disabled={estado === "guardando"}>
              {estado === "guardando" ? "Guardando…" : "Guardar y entrar"}
            </Boton>
          </form>
        )}
      </div>
    </main>
  );
}
