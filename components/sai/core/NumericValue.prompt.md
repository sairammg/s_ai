Cómo se escribe un dato. Es el componente más aburrido del sistema y el que evita el error más caro.

```jsx
<NumericValue value={58.5} unit="g" />
<NumericValue value={0.3} unit="%" inferred />       {/* ≈ 0.30 % en lavanda */}
<NumericValue value={1.42} unit="g/mL" outOfRange />
<NumericValue absent />                              {/* — */}
```

- **Dos decimales sin excepción**, aunque sean ceros. Cifras tabulares siempre. Se redondea solo al final.
- `absent` (—) no es lo mismo que `0.00`: el cero afirma una medición, la raya dice que nadie midió.
- El signo ≈ es exclusivo de lo inferido. Un valor del motor nunca lo lleva.
