/**
 * EL BUSCADOR DE LA BARRA, ALCANZABLE DESDE CUALQUIER PANTALLA.
 *
 * Al irse la zona Temario con el cambio de navegación, el buscador de la barra
 * pasó a ser el único sitio donde se elige un tema por su nombre. Pero vive en
 * el armazón, y quien necesita mandar a alguien ahí —«Escribir el fármaco», que
 * pide tema— está tres componentes más abajo.
 *
 * Se resuelve con un evento y no pasando una `ref` por cuatro props: el
 * buscador es un servicio de la ventana, como el atajo `⌘K`, no un hijo de
 * nadie. Quien no lo tenga montado simplemente no escucha.
 */
export const ABRIR_BUSCADOR = "sai-abrir-buscador";

export function abrirBuscador(consulta = "") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ABRIR_BUSCADOR, { detail: consulta }));
}
