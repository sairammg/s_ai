/**
 * Puente al sistema de diseño v3.6.
 *
 * Los componentes son `.jsx` con estilos en línea sobre `var(--sai-*)`, y cada
 * uno trae su `.d.ts` al lado. Importando sin extensión, TypeScript resuelve el
 * `.d.ts` (tipos) y webpack el `.jsx` (runtime): tipado completo sin compilar
 * nada ni tocar los archivos del paquete.
 *
 * Regla: aquí no se edita nada del sistema. Si un componente no alcanza, se
 * compone encima en `components/app/`, no se modifica el original — así el
 * paquete se puede volver a copiar cuando salga la V3.7.
 */

// Marca
export { IsotypeBadge } from "./brand/IsotypeBadge";
export { LevelSymbol } from "./brand/LevelSymbol";
export { Wordmark } from "./brand/Wordmark";

// Núcleo
export { Atmosphere } from "./core/Atmosphere";
export { Badge } from "./core/Badge";
export { Button } from "./core/Button";
export { Card } from "./core/Card";
export { Chip } from "./core/Chip";
export { Icon } from "./core/Icon";
export { IconButton } from "./core/IconButton";
export { NumericValue } from "./core/NumericValue";

// Datos
export { ConfidenceMeter } from "./data/ConfidenceMeter";
export { DomainMap } from "./data/DomainMap";
export { ProgressBar } from "./data/ProgressBar";
export { SourceCite } from "./data/SourceCite";
export { Table } from "./data/Table";

// Retroalimentación
export { Banner } from "./feedback/Banner";
export { EmptyState } from "./feedback/EmptyState";
export { ErrorState } from "./feedback/ErrorState";
export { FeedbackState } from "./feedback/FeedbackState";
export { Modal } from "./feedback/Modal";
export { Popover } from "./feedback/Popover";
export { Skeleton } from "./feedback/Skeleton";
export { Toast } from "./feedback/Toast";
export { Tooltip } from "./feedback/Tooltip";

// Formularios
export { AnswerField } from "./forms/AnswerField";
export { Checkbox } from "./forms/Checkbox";
export { FormSteps } from "./forms/FormSteps";
export { Radio } from "./forms/Radio";
export { SearchField } from "./forms/SearchField";
export { Slider } from "./forms/Slider";
export { Stepper } from "./forms/Stepper";
export { Switch } from "./forms/Switch";
export { Textarea } from "./forms/Textarea";
export { TextField } from "./forms/TextField";

// Navegación
export { BottomNav } from "./navigation/BottomNav";
export { Breadcrumb } from "./navigation/Breadcrumb";
export { Pagination } from "./navigation/Pagination";
export { Sidebar } from "./navigation/Sidebar";
export { Tabs } from "./navigation/Tabs";
