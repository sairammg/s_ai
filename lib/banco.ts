/**
 * Cuántos elementos tiene el banco completo.
 *
 * Vive aquí y no escrito a mano en cada pantalla: estaba en cuatro lugares
 * (muro, guía, cuenta y CLAUDE.md) y al crecer el banco los cuatro quedaron
 * mintiendo. El número se le promete al alumno que paga, así que tiene que
 * cuadrar con `data/contenido.json`.
 *
 * Para recalcularlo tras editar el banco:
 *   node -e 'const b=require("./data/contenido.json");console.log(Object.values(b).reduce((a,v)=>a+v.length,0))'
 */
export const TOTAL_ELEMENTOS = 864;
