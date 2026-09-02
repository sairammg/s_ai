import React from 'react';

/**
 * Identidad · magnitud · magnitud derivada · estado. Siempre en ese orden.
 * Sin reglas verticales y sin zebra: la fila se separa con un filo y aire.
 *
 * Fase 2: estilos a `componentes/hoja-tabla.css`. La fila seleccionada iba en
 * `#F2F5FB` escrito a mano —el mismo hexadecimal que el `CLAUDE.md` señala en
 * `Sidebar.jsx` como «un bloque blanco ilegible en nocturno»— y las celdas a
 * 14.5 px.
 */
export function Table({
  columns = [], rows = [], sortKey, dense = false,
  selectable = false, selected = [], onSelect,
  className = '', style, ...rest
}) {
  const columnas = (selectable ? '28px ' : '') + columns.map((c) => c.width ?? '1fr').join(' ');

  return (
    <div
      className={`sai-tabla ${className}`.trim()}
      data-densa={dense ? 'si' : undefined}
      data-elegible={selectable ? 'si' : undefined}
      /* El reparto de columnas lo decide quien usa la tabla: valor dinámico,
         así que variable CSS. */
      style={{ '--sai-tabla-columnas': columnas, ...style }}
      {...rest}
    >
      <div className="sai-tabla-cabecera">
        {selectable ? <div /> : null}
        {columns.map((c) => (
          <div
            key={c.key}
            className="sai-tabla-celda"
            data-alineada={c.align}
            data-ordenada={sortKey === c.key ? 'si' : undefined}
          >
            {c.label}{sortKey === c.key ? ' ↓' : null}
          </div>
        ))}
      </div>

      {rows.map((r, i) => {
        const puesta = selected.includes(r.id ?? i);
        return (
          <div
            key={r.id ?? i}
            className="sai-tabla-fila"
            data-puesta={puesta ? 'si' : undefined}
            onClick={selectable && onSelect ? () => onSelect(r.id ?? i) : undefined}
          >
            {selectable ? <div><span className="sai-tabla-marca" /></div> : null}
            {columns.map((c) => (
              <div key={c.key} className="sai-tabla-celda" data-alineada={c.align}>{r[c.key]}</div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
