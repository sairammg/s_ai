/** Pestañas. Píldora para cambiar de zona, subrayado para filtrar dentro de una. Nunca las dos en la misma pantalla. */
export interface TabsProps {
  items?: string[];
  value?: string;
  onChange?: (v: string) => void;
  variant?: 'pildora' | 'subrayado';
  style?: React.CSSProperties;
}
export declare function Tabs(props: TabsProps): JSX.Element;
