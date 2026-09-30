"use client";

import * as React from "react";

/**
 * «Alguien acaba de activar el semestre» — el aviso flotante de la portada.
 *
 * Cada aviso es un canje REAL de la última semana, leído de `/api/actividad`.
 * Si no hubo canjes, no aparece nada: no hay lista de respaldo ni nombres
 * de relleno, y no debe haberla. Es prueba social mientras sea cierta.
 *
 * Anónimo a propósito: no hay consentimiento de nadie para salir con nombre.
 *
 * Ritmo: el primero a los 6 s, cada uno visible 7 s, 25 s entre uno y otro,
 * y cada canje se enseña una sola vez por visita. La × lo apaga para el
 * resto de la visita.
 */

const PRIMERO_MS = 6_000;
const VISIBLE_MS = 7_000;
const ENTRE_MS = 25_000;

function haceCuanto(iso: string, ahora: number): { titulo: string; cuando: string } | null {
  const min = Math.floor((ahora - new Date(iso).getTime()) / 60_000);
  if (!Number.isFinite(min) || min < 0) return null;
  // «Acaba de» solo cuando de verdad acaba de pasar.
  const titulo = min < 60 ? "Alguien acaba de activar el semestre" : "Alguien activó el semestre";
  const h = Math.floor(min / 60);
  const d = Math.floor(h / 24);
  const cuando =
    min < 2 ? "hace un momento"
    : min < 60 ? `hace ${min} min`
    : h < 24 ? `hace ${h} h`
    : d === 1 ? "ayer"
    : `hace ${d} días`;
  return { titulo, cuando };
}

export function Activaciones() {
  const [recientes, setRecientes] = React.useState<string[]>([]);
  const [actual, setActual] = React.useState<number | null>(null);
  const [cerrado, setCerrado] = React.useState(false);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/actividad")
      .then((r) => (r.ok ? r.json() : { recientes: [] }))
      .then((j) => { if (vivo && Array.isArray(j?.recientes)) setRecientes(j.recientes); })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  React.useEffect(() => {
    if (cerrado || recientes.length === 0) return;
    const timers: number[] = [];
    let t = PRIMERO_MS;
    recientes.forEach((_, i) => {
      timers.push(window.setTimeout(() => setActual(i), t));
      timers.push(window.setTimeout(() => setActual(null), t + VISIBLE_MS));
      t += VISIBLE_MS + ENTRE_MS;
    });
    return () => timers.forEach(clearTimeout);
  }, [recientes, cerrado]);

  if (cerrado || actual === null) return null;
  const texto = haceCuanto(recientes[actual], Date.now());
  if (!texto) return null;

  return (
    <div className="activacion" role="status" aria-live="polite" key={actual}>
      <i className="punto" aria-hidden="true" />
      <div className="txt">
        <strong>{texto.titulo}</strong>
        <span>{texto.cuando}</span>
      </div>
      <button type="button" className="cerrar" aria-label="Cerrar aviso" onClick={() => setCerrado(true)}>×</button>
    </div>
  );
}
