---
paths:
  - "components/**"
  - "app/estilos/**"
  - "app/**/page.tsx"
  - "app/**/layout.tsx"
---

# Diseño e interfaz — s.ai lab

### 2. Un solo sistema de tokens, y vive en `app/estilos/sistema/`

Antes había **tres apilados por sobrescritura** —v3.6, luego SOAN, luego ZUNO—
y los tokens del núcleo se redefinían **seis veces cada uno**: nadie podía
saber qué valor ganaba sin ejecutar la cascada entera. En el rediseño de
septiembre de 2026 se borraron los dos re-skins y quedó una capa.

    app/estilos/sistema/tokens.css      los valores. Un valor, un nombre, un sitio
    app/estilos/sistema/nocturno.css    los mismos nombres, de noche
    app/estilos/sistema/tipografia.css  .sai-display / .sai-cuerpo / .sai-eyebrow…

La guía completa, token por token y con «cuándo usarlo», está en
`docs/diseno/03-tokens.md`.

**Los ratios de contraste de esos archivos están calculados, no estimados.** Si
mueves un valor, recalcula su comentario: un ratio escrito a mano envejece sin
avisar y el siguiente que lo lea va a confiar en él.

### 2b. Las cinco familias dicen un OFICIO, no un color

    accion      lo que avanza — el CTA y su familia
    senal       enlaces, foco, referencias
    verificado  correcto, en rango, comprobado contra el banco
    inferido    lo dijo el modelo, no el banco
    atencion    hay que mirarlo. Nunca alarma, nunca rojo puro

Se llamaban `azul`, `menta`, `lavanda`, `terracota` y `fuego`. El nombre nuevo
es lo que impide usarlas mal: «azul-600» no te dice si sirve para un enlace o
para un borde decorativo; «senal-600» sí.

**Las cinco pesan lo mismo a propósito.** Los cinco cortes 600 están a L\* 43.7,
así que lo único que las separa es el tono — que es lo único que debe
significar algo. El par más cercano queda a dE 29.8 en CIELAB.

Cada corte tiene su oficio:

    050  relleno lavado. Nunca lleva texto de otra familia
    600  trazo, icono Y texto. Mínimo 4.80 sobre las cuatro superficies claras
    900  texto sobre su propio tinte. 7.06 sobre su 050

En v3.6 el 600 era solo trazo y medio paquete lo usaba como texto igual. Una
regla que el 60 % del código no puede obedecer no es una regla: se arregló en
el token, no en una nota al pie.

### 2c. La lima solo rellena

`--sai-color-accion-relleno` (#D2F0A3) da **1.25:1 contra papel**. Eso no es una
preferencia estética, es una restricción física: no puede ser trazo, ni texto,
ni señal. Solo rellena, y solo con `--sai-color-accion-texto` encima (14.20).

El trabajo de trazo y de texto lo hace `--sai-color-accion-600`, que sí llega.

Y **la lima significa una sola cosa: la acción que avanza**. Usarla también para
«esto es lo que tienes seleccionado» —como hacía la ficha de la rueda— la deja
sin significar nada y la pantalla se queda sin acción evidente aunque tenga dos
botones de color.

### 3. El color va en filos y trazos, no en rellenos

Único momento cromático pleno: el botón principal.

**Desviación aprobada: las tarjetas del índice de modos** (`modos.tsx`) van
rellenas de color. Se sostiene porque usan los cortes **050** —lavados casi
blancos— y nunca los 600: un 050 se lee como superficie, un 600 se lee como
estado. Así el verde decorativo de una tarjeta no se confunde con el
`verificado` de «correcto». Si algún día un relleno decorativo sube a 600, esa
distinción se pierde y con ella el significado de las señales.

### 4. El menisco es dato, no adorno

`<Menisco nivel={0|25|50|65|75|100} />` indica dominio o estado. Usa
`nivelDesde(pct)` para convertir un porcentaje. No lo uses como icono decorativo.

## Reglas de UI

Diez reglas, y cada una está aquí porque se rompió de verdad. Los números son
medidos, no estimados. Si vas a escribir interfaz en este repo, esto es lo que
no se negocia.

**1 · Ningún valor literal. Todo sale de un token.**
Color, tamaño, espacio, radio, sombra y duración. Si necesitas un valor que no
existe, **propón el token, no el número**. Un `borderRadius: 14` escrito a mano
es lo que hace que una pantalla se vea «casi» alineada sin que nadie sepa decir
por qué.
*Única excepción:* un valor realmente dinámico —el progreso de una barra, un
tamaño que llega por prop—, y aun así como variable CSS:
`style={{ "--sai-avance": 58 }}`, nunca `style={{ width: "58%" }}`.

**2 · Nada de `<style>` en el cuerpo.**
El CSS de un componente va en `app/estilos/componentes/`; el de una pantalla,
en `app/estilos/pantallas/`. Había 30 etiquetas inyectándose al montar: además
de viajar en el bundle de JavaScript, **el orden entre ellas dependía de en qué
pantalla hubiera entrado el alumno primero**, así que quién ganaba un empate
cambiaba entre sesiones.

**Quedan cero.** Las dos últimas vivían en `components/inicio/` —284 líneas en
`landing.tsx` y 68 en `documento.tsx`, las páginas públicas, que no entraron en
el rediseño— y salieron a `pantallas/portada.css` y `pantallas/documento.css`.
Mudanza literal, sin cambiar un valor: se comprobó antes de moverlas que
ninguna tenía selectores de elemento —así que nada podía chocar al cambiar de
sitio en la cascada— ni interpolaciones `${...}`.

Con ellas se fueron los dos únicos colores escritos a mano que quedaban,
`#14201E` y `#F2F5F3`. Este archivo llegó a afirmar que «ya tienen su token
hecho: `banda` y `sobre-banda`»; **no existían**, y se descubrió al ir a
usarlos. Ahora sí, en `sistema/color.css`.

**3 · Nada de `!important`.**
Si crees que lo necesitas, tu regla está en la capa equivocada. Llegó a haber
41, y una escalera de especificidad donde `ajustes.css` usaba `:root:root` para
ganarle al paquete y `zuno.css` usaba `:root:root:root` para ganarle a
`ajustes.css`.

Quedan **15 declaraciones**. Eran 43 antes de migrar el login: `lienzo.css`
tenía 28 ella sola, y todos existían por la misma razón —`components/ui/`
escribía sus colores en clases de Tailwind, así que la única forma de
alcanzarlos desde fuera era ganar en especificidad. Uno de los selectores era,
literal, `button[class*="bg-[image"]`. Al montar el login sobre componentes que
visten con tokens no quedó nada que pisar. **Es el patrón: si necesitas
`!important`, el problema está en cómo se estiló lo de abajo.**

**4 · Nada por debajo de 12 px.**
Eyebrows incluidos. Toda la app usa **cinco tamaños y ninguno más**: 12, 14, 16,
24 y 40. Se llegó a tener 13 px como dominante (85 nodos), 11 px en 29, y 14.5
y 13.5 sueltos.
Y no basta con escribirlo: un `<sup>` dentro de un eyebrow de 12 se renderiza a
**9**, y un `<text>` de SVG a 15 dentro de un `viewBox` escalado se renderiza a
**10.6**. Mídelo en el navegador.

**5 · Todo lo que se toca mide 44 px.**
Si el diseño pide una fila densa, el control puede *verse* más pequeño, pero su
área tocable llega a 44 con un `::after` invisible. Los treinta días del
calendario obligaron a ensanchar el panel de 260 a 320: siete columnas
necesitan 7×44 = 308.

**6 · El foco va en `outline`, nunca en `box-shadow`.**
Una sombra la pisa cualquier componente que declare la suya —y varios la
declaran, porque su filo *es* una sombra interior—. Con `:where()` para no pisar
a nadie, la regla de foco perdía contra ellos y **la mitad de los botones no
enseñaban dónde estabas parado**. `outline` no comparte propiedad con nada.

**7 · El estado va en CSS, no en estado de React.**
Nada de `onMouseEnter` + `useState` para pintar un hover. En un teléfono no
existe `mouseenter`: el hover no se disparaba nunca y, tras un toque, se
quedaba pegado. `@media (hover: hover)` lo resuelve sin una línea de JavaScript.
Lo mismo el foco de un campo: `:focus-within`, que además cubre el foco que
llega por autocompletado.

**8 · Un apagado se apaga con color, no con opacidad.**
`opacity: .28` atenúa también el icono de dentro y lo deja por debajo de
cualquier mínimo de contraste. Un control deshabilitado tiene que seguir siendo
legible: relleno gris y texto gris, no un fantasma.

**9 · Una acción primaria por pantalla, y solo una.**
Si hay dos elementos con el relleno de acción, no hay ninguno. Y si una pantalla
no tiene acción —Cuenta, un menú de juegos— está bien que no la tenga: no le
inventes una.

**10 · Un fallo de red NO es un estado vacío.**
Cinco pantallas caían en «no hay contenido» cuando lo que había fallado era la
conexión, y mandaban al alumno a «probar otro tema» en vez de a reintentar. Usa
`components/app/fallo.tsx`, que además distingue **sesión vencida** de **red**:
son dos problemas distintos con dos salidas distintas, y ofrecer el botón
equivocado cuesta el doble justo cuando ya está molesto.
Y en el `fetch`, `comprobarRespuesta` en vez de `r.ok ? r.json() : null` — con
el ternario, un 401 ni siquiera llega al `catch`.

**11 · Un solo vocabulario de títulos y de botones. Medido el 8 de
septiembre de 2026 en la auditoría de Sairam: «cada apartado tiene pantallas
con diferentes pesos y tamaños de letra».**

Títulos, en `sistema/texto.css` y ningún otro sitio:

    .h-xl        el título de la PANTALLA (h1). clamp(32–46) · 550
    .h-lg        el título de un bloque (h2). 26 · 550
    .h-md        el de una tarjeta grande. 19 · 550
    .h-sm        el de una tarjeta o fila. 16 · 550
    .sai-eyebrow el rótulo encima del título. 12.5 · 450 · tinta-3
    .view-head p la entradilla bajo el título. base · tinta-2

Ninguna pantalla define su propio título (`.sai-fd-titulo`, `.sai-dx-titulo`,
`.sai-cambio-titulo`… se fueron por esto). Cuerpo de lectura: `txt-md` a
400; secundario: `txt-sm` en tinta-2; metadato: `txt-xs` en tinta-3. Las
únicas cifras fuera de escala son las que se leen de lejos, y llevan el
comentario que lo dice.

**Los pesos (14 de octubre de 2026, rediseño «Crack»).** 400 para el texto
que se lee de corrido; 450 (`medio`) para rótulos, botones, navegación y
cifras; 550 (`semi`) para todos los títulos; 650 (`negrita`) solo para el
titular de portada. El 200 y el 300 ya no se montan. Fueron 500/600/700 unas
horas, hasta que Sairam pidió «que los pesos se reduzcan un poco»: la letra
del sistema es variable, así que los medios escalones se pintan tal cual.
En cada pantalla, los titulares van en dos tonos (`.sai-dos-tonos`) y las
piezas del lenguaje viven en `componentes/lenguaje.css`.

Botones, una familia:

    .btn.btn-dark   la acción primaria. 44 · r-md. Una por pantalla
    .btn.btn-line   la secundaria, a su lado. Misma altura, mismo radio
    .btn.btn-sm     dentro de una fila densa (34, tocable a 44)
    Button texto    la salida: «Salir», «Atrás», sin forma

`BotonVivo` se queda SOLO en los momentos que son un solo botón en toda la
pantalla y valen el gesto: el muro (cobrar), la bienvenida y el arranque.
`Button primaria/secundaria` del paquete ya no se monta en pantallas: tiene
otra letra (13.5) y otro relleno que `.btn`, y en la misma fila se notaba.

Nada de `fontSize`/`fontWeight` en `style={{}}`: es la regla 2 dicha otra
vez, porque se rompió otra vez —90 ocurrencias en 19 componentes—.

### El kit

`/diseno/preview` enseña todos los componentes base juntos, con sus estados.
Está detrás del candado de sesión. Si añades un componente, añádelo ahí: es
donde se ve el vocabulario completo en treinta segundos.
