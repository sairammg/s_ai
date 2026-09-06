/**
 * El mapa de dominio: seis ejes, cuatro anillos y un solo polígono.
 *
 * Fase 2: los rótulos dejaron de ser `<text>` de SVG y pasaron a HTML. Dentro
 * del SVG no se envolvían —había que abreviarlos a 18 caracteres— y su tamaño
 * quedaba a merced de la escala del `viewBox`: un `fontSize: 15` acababa
 * renderizándose a 10.6 px. Fuera, se envuelven solos y usan la escala del
 * sistema.
 *
 * El contrato ahora extiende los atributos de un `<div>`, así que `className`
 * y `style` son válidos. No lo eran, y el componente los propagaba igual — el
 * mismo desajuste que el `CLAUDE.md` documentaba en `Chip` con `onClick`.
 */
export interface DomainMapProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Seis nombres de bloque. Se pintan enteros: no hace falta abreviarlos. */
  axes?: string[];
  /** Seis valores 0–100, en el mismo orden. Cada uno se enseña junto a su eje. */
  values?: number[];
  /** Qué es cada punto. `sinDatos` lo pinta apagado; el resto, en tinta. */
  kinds?: Array<'motor' | 'inferido' | 'cerrado' | 'sinDatos'>;
}
export declare function DomainMap(props: DomainMapProps): JSX.Element;
