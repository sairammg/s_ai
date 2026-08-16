```jsx
<EmptyState description="Todavía no hay problemas resueltos en este bloque. Te conviene empezar por soluciones."
  action={<Button>Abrir primer problema</Button>} />
```

**No se usa cuando hay filtros aplicados**: ese vacío dice «sí hay, están filtrados» y se resuelve nombrando los filtros y ofreciendo quitar el más restrictivo.
