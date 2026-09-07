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
  cerrar: () => void,
  /*
   * SI EL MODAL ESTÁ ABIERTO. Es el parámetro que faltaba, y su ausencia
   * causaba un defecto que Sairam encontró en su teléfono: «cada vez que
   * cambio de pantalla, me pone directo en el buscador de temas».
   *
   * Los dos que usan este gancho —`guia.tsx` y `muro.tsx`— lo llaman ENCIMA de
   * su `return null`, a propósito y por una buena razón: si el gancho quedara
   * debajo, aparecería y desaparecería de la lista de hooks al abrir el modal,
   * y eso es «Rendered more hooks than during the previous render». Está
   * contado en los dos archivos.
   *
   * La consecuencia era que este efecto corría SIEMPRE, también con el modal
   * cerrado. Y su limpieza hace `previo?.focus?.()`.
   *
   * Y corría en cada render, no una vez: los dos se montan con `onCerrar={() =>
   * setX(false)}` escrito en línea en `aplicacion.tsx`, así que la función es
   * nueva en cada render del árbol y la dependencia del efecto cambia siempre.
   * Cambiar de zona repinta `Aplicacion` → el efecto se rehace → la limpieza
   * devuelve el foco a lo que estuviera guardado en `previo`.
   *
   * Medido en el navegador: tocando el buscador una vez y cambiando de zona
   * tres veces, el foco se iba solo las tres. En un teléfono, si eso que se
   * enfoca es un campo de texto, el teclado sube en cada navegación.
   *
   * Con este parámetro el gancho se sigue LLAMANDO siempre —el orden de los
   * hooks no cambia, que era el punto— pero no hace nada mientras esté cerrado.
   */
  abierto: boolean
) {
  /*
   * `cerrar` en una referencia y NO en las dependencias. Es la otra mitad del
   * arreglo: aunque el efecto ya no haga nada con el modal cerrado, con la
   * dependencia puesta seguiría desmontándose y montándose en cada render
   * MIENTRAS EL MODAL ESTÁ ABIERTO, robando el foco al primer enfocable cada
   * vez que el alumno escribe una letra en el campo del código.
   */
  const alCerrar = React.useRef(cerrar);
  React.useEffect(() => { alCerrar.current = cerrar; }, [cerrar]);

  React.useEffect(() => {
    if (!abierto) return;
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
      if (e.key === "Escape") { e.preventDefault(); alCerrar.current(); return; }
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
  }, [caja, abierto]);
}
