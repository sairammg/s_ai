El campo donde se escribe un dato: recuadro de 28, relleno gris, unidad a la derecha.

```jsx
<AnswerField label="Tu respuesta" value="12.50" unit="g" state="foco" />
<AnswerField label="Tu respuesta" value="10.00" state="corregido" note="Usaste densidad 1.0 para el etanol. El correcto es 0.79 g/mL." />
```

- **La forma separa lo que se escribe de lo que se pulsa**: campo = recuadro 28, botón = píldora 999.
- El foco es el anillo de 4px (filo de 1px + halo de 3px) y no cambia el tamaño del elemento.
- `corregido` nombra el error, no lo tacha. Se valida al salir del campo, nunca mientras escribes.
