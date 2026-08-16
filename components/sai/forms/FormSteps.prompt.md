Los pasos de un formulario largo.

```jsx
<FormSteps steps={['Ventana', 'Pago', 'Acceso']} current={1} />
```

- El paso se **nombra**, no solo se numera. Se guarda al pasar de paso; regresar nunca valida ni pierde lo escrito.
- El botón de enviar no se deshabilita: lo que responde es la validación, que explica.
