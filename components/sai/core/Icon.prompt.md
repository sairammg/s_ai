Los trece glifos propios del sistema, dibujados a trazo 1.35 en caja de 24.

```jsx
<Icon name="matraz" size={20} color="var(--sai-color-texto-medio)" />
<Icon name="correcto" size={18} color="var(--sai-color-menta-600)" label="verificado" />
<Icon name="reporte" circle circleSize={58} />
```

- **No se importa otra librería** por un icono que falte: se dibuja a trazo 1.35 en caja 24 y se suma al set.
- Prohibido: focos, cohetes y cerebros; emoji como iconografía; caracteres unicode en lugar de un glifo. Solo `≠` y `→` son tipográficos.
- El icono de estado toma el color de su orilla: menta en correcto, terracota en revisar, azul clínico en foco.
