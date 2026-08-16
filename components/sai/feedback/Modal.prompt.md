```jsx
<Modal title="Vas a cerrar el bloque" footer={<>
  <Button variant="secundaria" size="medio">Seguir practicando</Button>
  <Button size="medio">Cerrar bloque</Button>
</>}>
  Quedan 3 problemas sin resolver. Si cierras, el bloque queda con lo que llevas.
</Modal>
```

Atrapa el foco y lo devuelve al disparador al cerrar. Escape cierra; Enter confirma la acción segura.
