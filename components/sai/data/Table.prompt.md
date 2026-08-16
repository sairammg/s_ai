```jsx
<Table sortKey="peso"
  columns={[{ key: 'nombre', label: 'Compuesto', width: '2fr' },
            { key: 'peso', label: 'Peso molar', align: 'right' },
            { key: 'conc', label: 'Concentración', align: 'right' },
            { key: 'estado', label: 'Estado' }]}
  rows={[{ nombre: 'Cloruro de sodio', peso: <NumericValue value={58.5} unit="g" size={14.5} />, conc: <NumericValue value={0.9} unit="%" size={14.5} />, estado: <Badge tone="verificado" plain>Verificado</Badge> }]} />
```

- **Nunca el estado primero**: se lee antes el qué que el cómo.
- Sin reglas verticales y sin zebra completa. La fila elegida se marca con relleno azul al 5%.
- El encabezado se pega bajo la barra superior con fondo papel opaco — nunca translúcido sobre datos.
