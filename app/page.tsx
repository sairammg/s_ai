"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Boton } from "@/components/ui/boton";
import { Menisco } from "@/components/ui/menisco";
import { Rotulo } from "@/components/ui/rotulo";

// Crea el cliente solo si hay env vars (evita romper el build/prerender sin llaves)
function getSB() {
  try { return createClient(); } catch { return null; }
}

export default function Landing() {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"idle" | "enviando" | "enviado" | "error">("idle");

  // Si ya hay sesión, manda directo a la app (solo en navegador)
  useEffect(() => {
    const sb = getSB();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => {
      if (data.user) window.location.href = "/app";
    });
  }, []);

  async function enviarLink(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSB();
    if (!sb) { setEstado("error"); return; }
    setEstado("enviando");
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setEstado(error ? "error" : "enviado");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-superficie px-4 py-8">
      <div className="w-full max-w-[420px] text-center">
        <span className="mx-auto mb-5 block h-8 w-8 text-lavanda-600">
          <Menisco nivel={65} className="h-full w-full" />
        </span>

        <h1 className="text-display-m font-display text-tinta">
          s<span className="text-apagado-claro">_</span>ai
        </h1>

        <p className="mx-auto mt-4 max-w-medida text-cuerpo text-apagado">
          Haz tu diagnóstico, practica con casos clínicos y desbloquea tu{" "}
          <b className="font-titulo text-tinta">mapa de estudio con IA</b>.
        </p>

        {estado === "enviado" ? (
          <div className="mt-7 rounded-card border border-menta-600 bg-menta-50 p-5 text-cuerpo-s text-menta-900">
            Te mandamos un enlace a <b className="font-titulo">{email}</b>. Ábrelo en
            este dispositivo para entrar.
          </div>
        ) : (
          <form onSubmit={enviarLink} className="mt-7 grid gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              autoComplete="email"
              className="min-h-tactil appearance-none rounded-campo border border-borde bg-papel px-4 text-cuerpo text-tinta transition-colors duration-hover ease-sai placeholder:text-apagado-claro hover:border-lavanda-300"
            />
            <Boton type="submit" ancho="completo" disabled={estado === "enviando"}>
              {estado === "enviando" ? "Enviando…" : "Entrar con mi correo"}
            </Boton>
            {estado === "error" && (
              <span className="rounded-fila border border-terracota-600 bg-terracota-fondo p-3 text-cuerpo-s text-terracota-tinta">
                No se pudo enviar. Revisa el correo, o que el sitio tenga las llaves
                de Supabase.
              </span>
            )}
          </form>
        )}

        <Rotulo className="mt-5 text-apagado-claro">
          sin contraseña · te llega un enlace
        </Rotulo>
      </div>
    </main>
  );
}
