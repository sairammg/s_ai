"use client";

import * as React from "react";

/**
 * Lo que a un modal le falta para poder usarse sin ratón.
 *
 * `Modal` del paquete pone `role="dialog"` y `aria-modal`, que es la mitad del
 * trabajo: declara que hay un diálogo, pero no hace nada para que el teclado se
 * quede dentro. Sin esto, al abrirse el foco seguía en el `body` y el Tab
 * navegaba la página de atrás, que sigue visible detrás del velo. En la guía es
 * peor, porque se abre sola en el primer arranque: el alumno ve un modal y su
 * teclado está en otro lado.
 *
 * Va aquí y no dentro de `components/sai/`, que no se toca.
 *
 * Tres cosas, que son las tres que se esperan de un diálogo:
 * 1. El foco entra al abrir, y vuelve a donde estaba al cerrar.
 * 2. Escape cierra.
 * 3. El Tab da la vuelta dentro del diálogo en vez de escaparse.
 */
export function useModalAccesible(
  caja: React.RefObject<HTMLElement>,
  cerrar: () => void
) {
  React.useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;

    const enfocables = () =>
      Array.from(
        caja.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((el) => el.offsetParent !== null);

    // Al primero que se pueda usar, no al contenedor: aterrizar en el `div`
    // obliga a tabular a ciegas para saber qué hay dentro.
    enfocables()[0]?.focus();

    function alTeclado(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); cerrar(); return; }
      if (e.key !== "Tab") return;

      const lista = enfocables();
      if (!lista.length) return;
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      const activo = document.activeElement;

      // Da la vuelta en los extremos. Si el foco anda fuera del diálogo —pasa
      // cuando algo de dentro se desmonta— se le trae de regreso.
      if (e.shiftKey && (activo === primero || !caja.current?.contains(activo))) {
        e.preventDefault(); ultimo.focus();
      } else if (!e.shiftKey && activo === ultimo) {
        e.preventDefault(); primero.focus();
      }
    }

    document.addEventListener("keydown", alTeclado);
    return () => {
      document.removeEventListener("keydown", alTeclado);
      // Devolver el foco importa tanto como quitarlo: sin esto, cerrar el
      // modal deja al teclado al principio de la página.
      previo?.focus?.();
    };
  }, [caja, cerrar]);
}
