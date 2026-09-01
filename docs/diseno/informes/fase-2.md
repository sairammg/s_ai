# Informe · Fase 2 — Componentes base *(en curso)*

Rama `diseno/fase-0`. **La fase no está terminada**: quedan seis componentes y
la rueda. Lo que sigue es lo hecho y verificado hasta aquí.

---

## Componentes migrados

Todos con la **misma API y el mismo `.d.ts`**, así que las ~100 llamadas
repartidas por las 46 pantallas siguen funcionando sin tocarlas. Lo que cambia
es de dónde salen los estilos.

| Componente | Archivo de estilos | Qué se arregló además |
|---|---|---|
| `Button` | `componentes/boton.css` | Hover y press salen del estado de React. Colores `#25292B` / `#D6DBDE` / `#F1F3F4` → tokens. `primaria` pasa a ser la lima |
| `Chip` | `componentes/chip.css` | Era 13.5 px (decimal fuera de escala). Era un `<span>` con `onClick`: sin foco, sin teclado. Ahora es `<button>` cuando es interactivo |
| `Badge` | `componentes/distintivo.css` | Era 12.5 px, decimal y bajo el suelo. Ahora 12 |
| `Card` | `componentes/tarjeta.css` | Cinco niveles de sombra → tres. `tone="tinta"` usa la banda del sistema, no un negro suelto |
| `IconButton` | `componentes/boton-icono.css` | Mismo hover en React, mismos colores a mano. Área táctil a 44 px |

**Cero estilos en línea** en los cinco, medido en la app real. El único `style`
que queda es `--sai-tamano` en `IconButton`, que es un valor dinámico y entra
como variable CSS — la única excepción que el sistema admite.

### El `!important` que desapareció solo

`ajustes.css` tenía este comentario:

> *«`Button` del paquete escribe sus colores EN LÍNEA y `components/sai/` no se
> edita, así que la única forma de alcanzarlo desde fuera es `!important`.»*

Al bajar los estilos a CSS, la clase `.sai-accion` y sus dos `!important`
sobran. `ajustes.css` baja de 9 a 8.

---

## Bugs visuales corregidos

### El bloque fantasma del Tutor

**Causa medida:** el velo que desvanece el hilo bajo el compositor degradaba a
`--sai-color-superficie` (`#f4f5f7`, el color del **marco**) mientras el
contenedor de la pantalla es `--sai-color-papel` (`#ffffff`). Fundía al color
equivocado, así que en vez de desvanecer dibujaba una banda gris con dos bordes
duros.

Se escribió cuando ese contenedor era gris; un re-skin posterior le cambió el
fondo de debajo y nadie recalculó el degradado.

**Además:** con el hilo vacío no hay texto que desvanecer, así que ahí el velo
solo era ruido. Ahora no se dibuja.

### El gauge · dos bugs, ninguno era el que parecía

El diagnóstico decía «el marcador flota fuera del arco». La geometría estaba
bien; lo que fallaba era otra cosa.

**1. El marcador no se animaba con el arco.** Estaba condicionado a
`dibujado > 1`, así que **montaba ya en su posición final** mientras el arco
seguía creciendo por debajo durante 360 ms. Lo que se veía «flotando» era el
marcador esperando al arco. Las capturas del diagnóstico inicial cogieron esos
360 ms.

Ahora existe desde el primer fotograma y lo que se anima es un **giro** en
torno al centro. Tiene que ser un giro y no `cx`/`cy`: interpolar dos puntos de
una circunferencia recorre la **cuerda**, así que el punto cortaría por dentro.

*Verificado:* la distancia entre el centro del marcador y la punta del trazo,
medida con `getPointAtLength`, es **0 px**.

**2. Las marcas mayores no marcaban lo que decían.** `MARCAS = 25` con
`i % Math.round(25 / 4)` — o sea `i % 6` — las ponía en 0, 24, 48, 72 y 96 %.
El comentario del propio archivo decía «las de cada 25 % más largas» y ninguna
caía en un múltiplo de 25.

Con 20 divisiones (una cada 5 %) e `i % 5`, salen 0, 25, 50, 75 y 100 exactos.
*Verificado:* **5 marcas mayores** contadas en el DOM.

---

## Los tres bugs de hooks: corregidos

En la Fase 1 los reporté y los dejé sin tocar por ser lógica. **Al configurar
ESLint rompí el build**: `next build` corre lint, así que estos errores pasaron
de invisibles a bloqueantes. Con el build caído había que resolverlos, y el
arreglo resultó ser mover dos líneas.

Los tres eran el mismo bug: **hooks después de un `return` temprano.** Con el
componente cerrado React no los ejecuta; al abrirlo aparecen hooks que en el
render anterior no existían. React los cuenta por orden y no por nombre, así
que eso lanza «Rendered more hooks than during the previous render» y desmonta
el árbol. Que no reventara siempre es suerte: depende de si el componente llegó
a renderizarse cerrado antes de abrirse.

| Archivo | Qué era |
|---|---|
| `components/app/guia.tsx:72` | `useRef` y `useModalAccesible` bajo `if (!abierta) return null` |
| `components/app/muro.tsx:89` | Los mismos dos bajo `if (!abierto) return null`. **Es el muro de pago** |
| `components/sai/data/DomainMap.jsx:16` | `React.useId` dentro de un ternario que comprobaba si existe — un guardia para React 17 en un proyecto que va en 18 |

También renombré `usaEstrecho`, `usaValorAnimado` y `usaMenosMovimiento` a
`useX`. El prefijo `use` es API de React, no prosa: la parte descriptiva sigue
en español.

---

## Verificación

| Comprobación | Resultado |
|---|---|
| `npm run lint` | **0 errores**, 1 warning (`useMemo` con una dependencia de más en `aplicacion.tsx`) |
| `tsc --noEmit` | pasa |
| `npm run build` | **compila** |
| Estilos en línea en los 5 componentes | **0** |
| Marcador del gauge vs. punta del arco | **0 px** |
| Marcas mayores del gauge | **5** (0/25/50/75/100) |
| Velo del Tutor con hilo vacío | **no se dibuja** |
| Guía: abrir/cerrar | sin excepciones en consola |

**El muro de pago no se pudo ejercitar desde la interfaz**: su botón solo
aparece con el saldo de explicaciones en cero, y esta cuenta tiene 196. El
arreglo es idéntico en forma al de `guia.tsx`, que sí se ejercitó, y lo
confirman el compilador y el linter — pero conviene abrirlo una vez con una
cuenta sin saldo antes de desplegar.

### Capturas

- [`fase-2/progreso-gauge-1440.jpg`](../capturas/fase-2/progreso-gauge-1440.jpg)
- [`fase-2/tutor-1440.jpg`](../capturas/fase-2/tutor-1440.jpg)
- [`fase-2/cuenta-botones-1440.jpg`](../capturas/fase-2/cuenta-botones-1440.jpg)

### La rueda · los tres bugs más visibles

**1. Las tarjetas de atrás se leían encima de la de delante.**
Se pintaban enteras al 40 % de opacidad, y a ese nivel el título de la trasera
sigue siendo legible: caía justo sobre el de la de delante. En una captura se
leían cuatro títulos superpuestos —«Generalidades y farmacocinética», «Sangre y
hemostasia», «Medicamentos en el embarazo» y «Sistema autónomo»— con sus cifras
y sus botones asomando.

La pista de profundidad ya la daban la posición, la escala y el giro. El texto
no aportaba nada a eso y sí le quitaba legibilidad a lo único que hay que leer.
**Las de atrás pasan a ser una silueta**: la forma de la tarjeta y nada más. Al
no competir con nada, su opacidad puede subir de 0.40 a 0.55 — una silueta al
55 % se lee como una carta detrás; al 40 se leía como una mancha.

*Verificado:* **17 siluetas de 18 tarjetas**. Solo la activa lleva texto.

**2. Las fichas se cortaban a media palabra contra el borde del panel.**
El eje de la rueda queda fuera del panel a la izquierda —eso es correcto y es
lo que la hace parecer redonda—, pero el `overflow: hidden` las cortaba con un
canto vertical perfecto. Una ficha partida en seco no se lee como «se está
yendo»: se lee como un fallo de dibujado.

Ahora una máscara las desvanece en los cuatro bordes. **La máscara va en la
pista, no en el panel**: puesta en el panel desvanecía también su fondo y la
banda oscura se deshilachaba como una mancha — lo probé y se veía peor que el
bug original.

**3. «El panel negro no respeta el radio de la tarjeta»: NO se reproduce.**
Medido en el navegador, `.sai-car` tiene `border-radius: 20px` y
`overflow: hidden`, y la rueda está a ras de su esquina. Ampliando la esquina
al 200 % se ve redondeada y limpia. Era una lectura equivocada de la captura de
producción, no un bug. Queda corregido en el diagnóstico.

*Lo que sigue funcionando, comprobado:* la rueda gira con la rueda del ratón
(7 → 10), los mandos avanzan (10 → 11) y el título de la tarjeta acompaña.

---

## Lo que falta de esta fase

| Componente | Estado |
|---|---|
| Segmentado (Teoría \| Lab) | pendiente |
| Campo (buscador y compositor) | pendiente |
| Eyebrow + TituloSeccion | pendiente |
| Dato (cifra + unidad, línea base) | pendiente |
| Riel de navegación | pendiente |
| **Barra superior** | pendiente · **entre 640 y 900 px los rótulos se encabalgan**: «Teoría 18 en el temario 9 días · 13 h» se pintan unos sobre otros. Detectado a 768 px al verificar la rueda |
| Calendario (uno solo, con variante compacta) | pendiente |
| **Rueda + PilaTarjetas** (`ruleta.tsx`) | **hecho** · silueta y máscara. Falta el swipe táctil documentado |
| Radar «Por tema» | pendiente · etiquetas truncadas |

Quedan además 35 componentes del paquete sin migrar, con sus decimales
(`13.5`, `14.5`, `15.5`, `11.5`, `12.5`) y sus hovers en estado de React.

---

## Nota de operación

Correr `npm run build` con el dev server encendido le pisa el `.next` y lo deja
sirviendo trozos rotos — pasó dos veces en esta sesión y la segunda parecía que
el CSS había desaparecido. Si vuelve a verse la app sin estilos en local, no es
el CSS: es eso. Se arregla con `pkill -f "next dev" && rm -rf .next` y volver a
arrancar.
