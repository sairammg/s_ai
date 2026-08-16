Chip de filtro. **Filtra, no reporta estado** — para estado se usa `Badge`.

```jsx
<Chip active>Todos</Chip>
<Chip>Soluciones</Chip>
<Chip disabled>Cinética</Chip>
<Chip onRemove={() => {}}>Con error de unidades</Chip>
```

Nunca dos activos, salvo filtro múltiple (`multiple`). Deshabilitado es 38% de opacidad y nada más.
