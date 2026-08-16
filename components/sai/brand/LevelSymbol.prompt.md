El símbolo de marca —un recipiente con líquido a nivel— usado como isotipo, como reporte de progreso y como única ilustración de los estados vacíos.

```jsx
<LevelSymbol level={65} size={72} title="progreso del bloque, 65 de 100" />
```

- `level`: 0 vacío · 25 primer bloque · 50 mitad · **65 nivel de marca** · 75 se gana practicando · 100 bloque cerrado. 75 y 100 no se usan en material de marca.
- Monocromo siempre: tinta sobre claro, papel sobre oscuro. Nunca teñido, nunca con degradado, nunca con una atmósfera dentro.
- Nunca directo sobre una atmósfera: va dentro de un disco de papel que le da su resguardo.
- Por debajo de 24px el menisco se aplana solo (`wave={false}` para forzarlo).
