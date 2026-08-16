/** Ruta. Solo con tres niveles o más. En móvil se cambia por el botón de volver, que dice a dónde regresa. */
export interface BreadcrumbProps {
  items?: string[];
  style?: React.CSSProperties;
}
export declare function Breadcrumb(props: BreadcrumbProps): JSX.Element;
