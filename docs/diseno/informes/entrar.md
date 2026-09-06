# Informe · La migración de `/entrar`

Rama `diseno/entrar`, sobre `diseno/fase-0`. Era la deuda nº 2 de la Fase 5: la
única pantalla que seguía con el sistema anterior.

---

## 1 · Por qué el login era el trabajo siguiente

Es **la primera pantalla que ve un alumno**, y era la única que no hablaba el
idioma del resto. Además sostenía sola tres cosas que no se podían borrar sin
tocarla: los nueve archivos de `components/ui/`, la hoja `lienzo.css` y las
cuatro últimas familias de Tailwind con nombre de color.

Y no era solo `/entrar`. El inventario sacó dos cosas que el plan no tenía:

- **`/auth/recuperar` comparte cuatro de los cinco componentes**, así que tenía
  que migrar en la misma pasada. Encima nunca había recibido el reskin de v3.6:
  seguía con Tailwind crudo —fondo, centrado y anchos escritos a mano—, o sea
  que el salto desde el correo de recuperación cambiaba de idioma a media tarea.
- **`menisco` se había filtrado fuera del login**, hasta la portada y hasta un
  armazón de la app. La carpeta no se podía borrar de un tirón.

---

## 2 · Los 28 `!important`, y por qué desaparecen solos

`lienzo.css` tenía **28 de las 43 declaraciones** que quedaban en el repo.
Ninguna era caprichosa: `components/ui/` escribía sus colores y sus altos en
clases de Tailwind, y contra un estilo que ya está en la clase del elemento, la
única forma de llegar desde fuera es ganar en especificidad.

El selector que mejor lo cuenta:

```css
.sai-lienzo button[class*="bg-[image"] { … !important }
```

Enganchado a un **trozo del nombre de una clase generada**. Cualquier cambio en
cómo Tailwind nombra esa utilidad lo rompía en silencio.

Al montar el login sobre `Button` y `TextField` —que visten con tokens— no queda
nada que pisar. La hoja nueva tiene **cero**, y el repo baja de 43 a **15**.

> Es el patrón general, no una anécdota del login: si hace falta `!important`,
> el problema está en cómo se estiló lo de abajo.

---

## 3 · Lo que el diagnóstico daba por bueno y no lo era

**El comentario de superficies de `lienzo.css` era falso.** Decía, con estas
palabras, que «la página usa `superficie` (blanco) y la caja usa `papel`
(#F8F8F8)» — la inversión que venía de la referencia Zuno. Pero **la Fase 1 dio
la vuelta a esos dos tokens**: hoy `papel` es #FFFFFF y `superficie` es #F4F5F7.
Desde entonces la pantalla hacía exactamente lo contrario de lo que su propia
hoja describía, y nadie lo notó porque el resultado —marco gris, tarjeta
blanca— es la dirección convencional y se ve bien.

**El degradado de cuatro familias del botón principal llevaba tiempo sin
verse.** El componente lo pintaba, sí, pero el `!important` de la propia hoja lo
tapaba con la lima. Así que al migrar no se sacrificó nada: lo que se ve hoy en
producción ya era el botón lima.

**`menisco` era un duplicado exacto de `LevelSymbol`.** Los mismos trazos SVG,
carácter por carácter. La copia ignoraba las dos reglas que el original sí
aplica —menisco plano por debajo de 40 px, anillo más grueso en tamaños
chicos—, así que en la portada dibujaba un aro de 1.6 a 18 px, más fino de lo
que ese tamaño aguanta. Sus cuatro usos pasan al componente del sistema.

---

## 4 · Un fallo de accesibilidad real en `TextField`

No estaba en ninguna lista. `TextField` generaba siempre un id automático para
el `htmlFor` de su rótulo, y `{...rest}` pisaba por detrás el del input. O sea
que un `<TextField id="correo">` dejaba **la etiqueta apuntando a un elemento
que no existe**: campo sin nombre accesible.

No era teórico: `/entrar` lee el valor autocompletado con
`document.getElementById("correo")`, así que pasa el id de verdad. El id que
llega de fuera ahora manda en los tres sitios a la vez —input, `htmlFor` y
`aria-describedby`—.

---

## 5 · Dos cambios visibles, los dos de unificación

**El titular decía «s_ai».** La portada y la app dicen «s.ai lab»: el login era
el único sitio de todo el producto con el otro nombre. Ahora monta `Wordmark`,
el lockup entero, que lleva el símbolo **dentro**, ocupando el punto de «s.ai».

El isotipo suelto que iba encima no se pierde: se integra. Y era justo la queja
que la hoja anterior dejaba escrita — «era el único elemento de marca y competía
con él».

**Las salidas bajan de 52 a 44 px.** «Reenviar código», «Usar contraseña»,
«Olvidé mi contraseña». Son salidas, no la acción de la pantalla, y apiladas en
un teléfono —donde dos no caben en un renglón— dos controles de 52 abrían una
banda que pesaba más que el formulario. 44 es el suelo táctil, así que no se
pierde nada.

Lo que **sí** se conserva es el relevo de etiqueta del botón principal: la de
reposo se desliza y sale, y una copia con flecha entra desde la derecha. Vivía
en el componente que se borró, así que sube a `Button` como prop `revelar`,
apagada por omisión.

---

## 6 · Lo que se borró

| Qué | |
|---|---|
| `components/ui/` | 9 archivos, 298 líneas |
| `app/estilos/lienzo.css` | 251 líneas, 28 `!important` |
| `Shell` y su `NAV` en `shell.tsx` | 56 de 102 líneas |
| Familias `azul`, `menta`, `lavanda`, `terracota` | de `tailwind.config.ts` |

De los nueve de `components/ui/`, **cuatro ya no los usaba nadie** (`card`,
`escala`, `tarjeta-tema`, `distintivo`).

`Shell` era un riel lateral de 260 px con su propia navegación de cinco
entradas, sin que lo importara nadie: la app la monta `aplicacion.tsx` con
`marco.tsx`. Del archivo solo sobrevivía `useModo` — y era el último sitio de la
app que montaba `components/ui/`.

Las cuatro familias de Tailwind ya apuntaban a los tokens nuevos desde la Fase
5, así que no había dos verdades; lo que quedaba era el nombre, y solo lo usaban
las 23 clases de la carpeta borrada.

---

## Verificación

Medido en el navegador con la app corriendo, no deducido.

| Comprobación | Claro | Nocturno |
|---|---|---|
| Contraste mínimo de la pantalla | **5.19** | **5.55** |
| Nodos por debajo de 4.5 | 0 | 0 |
| Controles por debajo de 44 px | 0 | 0 |
| Texto por debajo de 12 px | 0 | 0 |
| Desborde horizontal a 390 | no | no |

`tsc` · `lint` · `build` pasan. El relevo del botón y el campo de seis dígitos
—40 px, peso 300, interletra de 0.32em con su sangrado de compensación—
comprobados en el navegador.

### Nota de método: el instrumento falló dos veces antes que la pantalla

Merece quedar escrito, porque es el mismo error de la Fase 0 y volvió a pasar.

**Primera vez: el parser de color.** Chrome devuelve algunos colores como
`color(srgb 0.949 0.957 0.965)`, con canales de 0 a 1. Un parser que asume 0–255
lee `0.949` como casi negro y reporta 1.07:1 sobre fondo oscuro. Cinco «fallos»
que no existían.

**Segunda vez: el recálculo de estilo.** Conmutar `data-modo` y medir en el
mismo tic devuelve el color del ELEMENTO ya actualizado y el fondo de sus
ANCESTROS todavía viejo. Texto claro nuevo sobre fondo claro viejo: 1.07 otra
vez, el mismo número, por una causa distinta. Hay que esperar dos fotogramas.

En los dos casos la señal fue la misma: **el número no cuadraba con el archivo
de tokens.** `accion-600` tiene escrito al lado que da 5.64 sobre papel; el
medidor decía 3.11. Cuando la medición contradice al token, se revisa el
medidor antes que la pantalla.
