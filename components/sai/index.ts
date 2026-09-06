/**
 * LOS COMPONENTES BASE.
 *
 * Cada uno es un `.jsx` con su `.d.ts` al lado. Importando sin extensión,
 * TypeScript resuelve el `.d.ts` (tipos) y webpack el `.jsx` (runtime).
 *
 * ── QUÉ CAMBIÓ, Y POR QUÉ YA NO DICE «no se edita» ────────────────────────
 *
 * Esto empezó como una copia intacta del paquete V3.6, con la regla de no
 * tocarlo para poder recopiarlo cuando saliera la V3.7. Esa vía llevaba tiempo
 * cerrada: `ajustes.css` lo parcheaba con 909 líneas y dos re-skins encima, así
 * que el paquete original ya no era recuperable en la práctica. Se absorbió en
 * la Fase 2, con acuerdo de Sairam.
 *
 * Sus estilos ya no viven en `style={{}}` sino en `app/estilos/componentes/`.
 * Con eso desaparecieron el hover en estado de React —que en un teléfono no
 * existía y se quedaba pegado tras un toque—, los colores escritos a mano que
 * el modo nocturno no alcanzaba, y los tamaños decimales.
 *
 * En la Fase 5 se borraron los 18 componentes que ninguna pantalla usaba. De
 * 40 quedan 22. Están en el historial de git si alguna vez hacen falta.
 */

// Marca
export { LevelSymbol } from "./brand/LevelSymbol";
export { Wordmark } from "./brand/Wordmark";

// Núcleo
export { Atmosphere } from "./core/Atmosphere";
export { Badge } from "./core/Badge";
export { Button } from "./core/Button";
export { Card } from "./core/Card";
export { Chip } from "./core/Chip";
export { Icon } from "./core/Icon";
export { NumericValue } from "./core/NumericValue";

// Datos
export { DomainMap } from "./data/DomainMap";
export { ProgressBar } from "./data/ProgressBar";
export { Table } from "./data/Table";

// Retroalimentación
export { Banner } from "./feedback/Banner";
export { EmptyState } from "./feedback/EmptyState";
export { FeedbackState } from "./feedback/FeedbackState";
export { Modal } from "./feedback/Modal";
export { Skeleton } from "./feedback/Skeleton";

// Formularios
export { SearchField } from "./forms/SearchField";
export { Stepper } from "./forms/Stepper";
export { Textarea } from "./forms/Textarea";
export { TextField } from "./forms/TextField";

// Navegación
export { Sidebar } from "./navigation/Sidebar";
