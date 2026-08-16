/** Columna lateral de 260px. Activo con relleno azul al 5%, nunca con barra lateral de color. */
export interface SidebarItem { id?: string; label: string; meta?: string; disabled?: boolean }
export interface SidebarProps {
  label?: string;
  items?: SidebarItem[];
  value?: string;
  /** Nota al pie: «18 días de ventana». */
  footer?: React.ReactNode;
  onChange?: (id: string) => void;
  style?: React.CSSProperties;
}
export declare function Sidebar(props: SidebarProps): JSX.Element;
