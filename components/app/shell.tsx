"use client";

/**
 * Solo `useModo`. El componente `Shell` que daba nombre a este archivo —un
 * riel lateral de 260 px con su propia navegación de cinco entradas— llevaba
 * tiempo sin que lo importara nadie: la app la monta `aplicacion.tsx` con
 * `marco.tsx`. Se fue en la migración de `/entrar` porque era el último sitio
 * de la app que montaba `components/ui/`, y mantener vivo un armazón muerto
 * solo para poder borrarlo más tarde no compensaba.
 *
 * El archivo conserva el nombre para no mover dos importaciones por gusto.
 */

import * as React from "react";

export function useModo() {
  const [modo, setModo] = React.useState<"claro" | "nocturno">("claro");
  // Sin esta bandera, el efecto que guarda corría en el primer render con el
  // valor por defecto y pisaba la preferencia guardada: el nocturno no
  // sobrevivía a una recarga.
  const [leido, setLeido] = React.useState(false);

  React.useEffect(() => {
    let g: string | null = null;
    try { g = localStorage.getItem("sai-modo"); } catch {}
    setModo(
      g === "nocturno" || g === "claro"
        ? g
        : matchMedia("(prefers-color-scheme: dark)").matches
          ? "nocturno"
          : "claro"
    );
    setLeido(true);
  }, []);

  React.useEffect(() => {
    if (!leido) return;
    if (modo === "nocturno") document.documentElement.setAttribute("data-modo", "nocturno");
    else document.documentElement.removeAttribute("data-modo");
    try { localStorage.setItem("sai-modo", modo); } catch {}
  }, [modo, leido]);

  return { modo, setModo };
}
