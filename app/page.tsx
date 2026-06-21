"use client";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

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
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ width: "min(420px, 100%)", textAlign: "center" }}>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>
          s<span style={{ color: "#9b948a" }}>_</span>ai
        </div>
        <p style={{ color: "#b9b2a8", marginTop: 8, lineHeight: 1.5 }}>
          Por la que escribe el examen. Haz tu diagnóstico, practica con casos clínicos y
          desbloquea tu <b>mapa de estudio con IA</b>.
        </p>

        {estado === "enviado" ? (
          <div style={{ marginTop: 28, padding: 18, borderRadius: 16, background: "rgba(255,255,255,.06)" }}>
            ✉️ Te mandé un link a <b>{email}</b>. Ábrelo en este dispositivo para entrar.
          </div>
        ) : (
          <form onSubmit={enviarLink} style={{ marginTop: 28, display: "grid", gap: 12 }}>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              style={{ padding: "14px 16px", borderRadius: 14, border: "1px solid #2a2521",
                       background: "rgba(255,255,255,.05)", color: "#fff", fontSize: 16 }}
            />
            <button type="submit" disabled={estado === "enviando"}
              style={{ padding: "14px 16px", borderRadius: 999, border: "none", background: "#fff",
                       color: "#111", fontWeight: 700, fontSize: 16, cursor: "pointer" }}>
              {estado === "enviando" ? "Enviando…" : "Entrar con mi correo"}
            </button>
            {estado === "error" && <span style={{ color: "#e08a7a" }}>No se pudo enviar. Revisa el correo (o que el sitio tenga las llaves de Supabase).</span>}
          </form>
        )}
        <p style={{ color: "#6e675c", fontSize: 12, marginTop: 18 }}>Sin contraseña. Te llega un enlace mágico.</p>
      </div>
    </main>
  );
}
