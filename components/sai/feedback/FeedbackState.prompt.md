```jsx
<FeedbackState tone="correcto" hint="Cuatro seguidos sin error de unidades.">
  Correcto. Unidades y planteamiento coinciden.
</FeedbackState>
<FeedbackState tone="revisar" hint="Vuelve a plantearlo. Empieza por definir qué te piden.">
  Usaste densidad 1.0 para el etanol. El correcto es 0.79 g/mL.
</FeedbackState>
```

Dos niveles: el conceptual, que nombra el error, y el de sistema (`tone="sistema"`), en neutro. **No hay rojo puro** — terracota, porque el contexto es educativo.
