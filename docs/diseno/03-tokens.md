# Tokens · qué son y cuándo usar cada uno

La capa vive en `app/estilos/sistema/`. Cuatro archivos, en este orden:

| Archivo | Qué contiene |
|---|---|
| `tokens.css` | Los valores del sistema. **Único sitio donde se declara un valor.** |
| `nocturno.css` | Los mismos nombres con los valores de la noche |
| `alias.css` | Los nombres de v3.6 apuntando a los nuevos. **Se borra en la Fase 5** |
| `tipografia.css` | Las clases `.sai-display`, `.sai-cuerpo`, `.sai-eyebrow`… |

> El número de este documento salta el 02 porque `02-diagnostico.md` ya existía
> de la Fase 0.

---

## La regla de oro

**Ningún valor literal en un componente.** Ni un color, ni un tamaño, ni un
espacio, ni un radio, ni una sombra, ni una duración.

Si necesitas un valor que no existe, **propón el token, no el número.** Un
`borderRadius: 14` escrito a mano es exactamente lo que hace que una pantalla
se vea «casi» alineada sin que nadie sepa decir por qué.

Única excepción: un valor **realmente dinámico** —el progreso de una barra, una
posición calculada—, y aun así como variable CSS y nunca como declaración:

```tsx
// bien: el valor es dinámico y entra como variable
<span className="sai-barra" style={{ "--dominio": 0.58 } as CSSProperties} />

// mal: el valor es literal, tiene token, y se escribió a mano
<span style={{ height: 4, background: "#3A7350", borderRadius: 999 }} />
```

---

## Color

### Superficies · de atrás hacia adelante

| Token | Cuándo |
|---|---|
| `--sai-color-superficie` | El marco de la app y los pozos. Lo que está **detrás** de todo |
| `--sai-color-papel` | El fondo de una tarjeta o de una hoja. Lo que sostiene contenido |
| `--sai-color-superficie-alta` | Un tile **dentro** de una tarjeta, un menú |
| `--sai-color-relleno` | El relleno de un control o de una fila |
| `--sai-color-filo` | Separador de 1 px. El que dibuja `sombra-0` |
| `--sai-color-borde` | El filo de un control. Más marcado que `filo` |

La jerarquía «lo que está más cerca está más claro» se cumple en los dos modos.
La separación entre capas la hace **el filo y el aire**, nunca una sombra.

### Texto · tres tonos, y solo tres

| Token | Cuándo | Sobre papel |
|---|---|---|
| `--sai-color-tinta` | Títulos, cifras, nombres. **Lo que el alumno vino a leer** | 17.82 |
| `--sai-color-texto-medio` | Prosa y descripciones | 9.88 |
| `--sai-color-apagado` | Metadatos y eyebrows, **y nada más** | 6.38 |

Había cuatro y el más apagado se usaba más que la tinta: 52 nodos contra 43.
Cuando el gris secundario gana, todo se lee como nota al pie y nada destaca.

**Si dudas entre `medio` y `apagado`, usa `medio`.** El apagado es para lo que
el alumno no necesita leer para decidir qué hacer.

### Las cinco familias · el color significa, no decora

| Familia | Qué dice |
|---|---|
| `accion` | Lo que avanza — el CTA y su familia |
| `senal` | Enlaces, foco, referencias |
| `verificado` | Correcto, en rango, comprobado contra el banco |
| `inferido` | **Lo dijo el modelo, no el banco** |
| `atencion` | Hay que mirarlo. Nunca alarma, nunca rojo puro |

Esa distinción no es estética: de ella cuelga el muro de calidad del contenido.
Un alumno tiene que poder ver de un vistazo qué salió del banco verificado y
qué infirió la IA. ZUNO había aplanado tres de las cinco sobre la misma escala
y con eso el código de color dejó de decir nada.

**Las cinco pesan lo mismo a propósito**: los cinco cortes 600 están a L\* 43.7.
Lo único que las separa es el tono. Y el par más cercano queda a dE 29.8, así
que se distinguen de sobra.

Cada corte tiene su oficio:

| Corte | Para qué | Contraste |
|---|---|---|
| `-050` | Relleno lavado. **Nunca lleva texto de otra familia** | 1.16 sobre papel |
| `-600` | Trazo, icono **y texto** | ≥ 4.80 sobre las cuatro superficies |
| `-900` | Texto sobre su propio 050 | 7.06 sobre su 050 |

En v3.6 el 600 era solo trazo, pero medio paquete lo usaba como texto igual —
`Breadcrumb`, `SourceCite` y `Chip` lo hacían. Una regla que el 60 % del código
no puede obedecer no es una regla, es una nota al pie. Ahora el 600 cumple como
las dos cosas y el problema desaparece en el token.

### El relleno de la acción

```css
--sai-color-accion-relleno   /* #D2F0A3 · la lima */
--sai-color-accion-texto     /* #14181D · 14.20 encima */
```

**La lima solo rellena.** Da 1.25:1 contra papel: no puede ser trazo, ni texto,
ni señal. No es una preferencia, es física. El trabajo de trazo y texto lo hace
`--sai-color-accion-600`.

Un botón primario es: relleno lima, texto `accion-texto`, sin sombra.

---

## Tipografía

**No escribas `font-size`. Usa la clase.**

| Clase | Tamaño / peso | Cuándo |
|---|---|---|
| `.sai-display-l` | 56 / 300 | Un dato enorme. Uno por pantalla como mucho |
| `.sai-display` | 40 / 400 | El titular de sección |
| `.sai-titulo` | 24 / 500 | El titular de un bloque |
| `.sai-titulo-s` | 20 / 500 | El nombre de una fila o tarjeta |
| `.sai-cuerpo-l` | 20 / 400 | Prosa larga: la respuesta del tutor |
| `.sai-cuerpo` | 16 / 400 | **El tamaño de lectura por defecto** |
| `.sai-cuerpo-s` | 14 / 400 | Metadatos, segunda línea de una fila |
| `.sai-eyebrow` | 12 / 500 | El rótulo encima de un título o cifra |
| `.sai-dato` | 40 / 300 | La cifra grande, con cifras tabulares |

Modificadores de color, combinables: `.sai-tinta`, `.sai-medio`, `.sai-tenue`.

```html
<p class="sai-cuerpo-s sai-tenue">27 correctos</p>
```

**12 px es el suelo.** Antes el tamaño dominante era 13 y había entre 20 y 33
nodos por zona por debajo de 12. Eso no es densidad: es texto que un alumno con
prisa no lee.

Para una cifra con algo al lado, usa `.sai-dato-fila`: alinea por **línea
base**, que es lo que hace que la píldora no flote a media altura del número.

---

## Espaciado

```
--sai-esp-4  --sai-esp-8  --sai-esp-12  --sai-esp-16  --sai-esp-24
--sai-esp-32 --sai-esp-48 --sai-esp-64  --sai-esp-96
```

**El nombre dice el tamaño, y es a propósito.** Un número de orden
(`--sai-espacio-4`) no dice cuánto mide, así que cambiar la escala mueve en
silencio todo lo que la usa. Ese error se cometió en esta misma fase: renumerar
dejaba `--sai-espacio-4` en 16 px cuando valía 20, y ese token se usa 58 veces
— la app entera se habría apretado un 20 % sin que ninguna captura lo explicara.

Los `--sai-espacio-N` de v3.6 siguen vivos en `alias.css` **con sus valores de
siempre**. Las pantallas migran a `--sai-esp-*` en las fases 2 y 3, una a una y
con captura.

### Medidas del armazón

No son espaciado: son el ancho de una pieza, y llevan su nombre.

```
--sai-ancho-contenido   1440px   el máximo del área de trabajo
--sai-ancho-panel        260px   la columna lateral
--sai-ancho-riel          72px   el riel colapsado
--sai-ancho-riel-abierto 200px   el riel con etiquetas, desde 1280
--sai-alto-barra-movil    56px   la barra del teléfono
--sai-tactil              44px   el mínimo que pide un dedo
```

---

## Radios

```
--sai-radio-hoja     28px   modales y hojas
--sai-radio-card     20px   la tarjeta
--sai-radio-tile     16px   el tile y la fila anidada
--sai-radio-campo    12px   lo que se escribe y lo que se pulsa
--sai-radio-pildora  999px  chips y segmentado
```

Se lee de fuera hacia adentro: lo más grande, lo más redondo.

> **Sobre la píldora.** El `CLAUDE.md` documenta una desviación aprobada —campo
> y botón con esquinas suaves, la convención de Instagram— y dice «no lo
> regreses a píldora». En la Fase 0 se comprobó que **esa desviación ya estaba
> muerta**: `soan.css` la revertía a 999 px y producción llevaba meses pintando
> píldoras. Se conserva la píldora porque es lo que se aprobó al ver el
> prototipo, y el `CLAUDE.md` se corrige en la Fase 5.

---

## Sombras

```
--sai-sombra-0      filo interior de 1px    ← la de POR DEFECTO
--sai-sombra-1      0 1px 2px               un elemento que se levanta
--sai-sombra-2      0 8px 24px -8px         solo lo que flota: menús, modales
--sai-sombra-3      0 24px 56px -24px       la hoja modal
--sai-sombra-foco   anillo de 3px           siempre visible
```

Una tarjeta en reposo lleva `sombra-0`, que no es una sombra sino un filo. Si
estás alcanzando la `sombra-2` para una tarjeta que no flota, la respuesta casi
siempre es más aire, no más sombra.

En nocturno `sombra-1` es `none`: una sombra negra sobre fondo negro no se ve y
solo ensucia el compositor.

---

## Motion

```
--sai-curva          cubic-bezier(.22,1,.36,1)     todo
--sai-curva-muelle   cubic-bezier(.34,1.56,.64,1)  solo lo que celebra algo
--sai-tiempo-presion  90ms    el botón que se hunde
--sai-tiempo-hover   140ms    un cambio de color
--sai-tiempo-entrada 240ms    algo que aparece
--sai-tiempo-profundidad 360ms  una hoja que sube
```

Se conservan tal cual de v3.6: funcionaban y cambiarlos no aportaba nada.
**Toda animación respeta `prefers-reduced-motion`.**

---

## Breakpoints

**Tres**, no los cinco de antes (480, 640, 720, 900/901, 1024):

```css
@media (max-width: 639px)   /* teléfono */
@media (min-width: 960px)   /* entra la columna lateral */
@media (min-width: 1280px)  /* el riel se abre con etiquetas */
```

Los tokens `--sai-corte-movil`, `--sai-corte-medio` y `--sai-corte-ancho` son la
**referencia única**: CSS no deja usar una variable dentro de una media query,
así que los literales tienen que coincidir con ellos. Si mueves uno, busca su
literal.

---

## Cómo comprobar que no rompiste nada

La capa tiene un contrato: **99 tokens** que el código consume hoy. Para
verificar que todos resuelven, en la consola del navegador:

```js
[...document.styleSheets]  // o la lista de docs/diseno/informes/fase-1.md
// el chequeo completo está en el informe de la Fase 1
```

En la Fase 1 el resultado fue **99 de 99, cero vacíos**.
