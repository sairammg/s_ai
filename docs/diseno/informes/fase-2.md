# Informe · Fase 2 — Componentes base

Rama `diseno/fase-0`. **Fase terminada.**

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

### La barra superior · se encabalgaba entre 640 y 960

**Causa medida a 768 px:** la barra necesita **928 px** de contenido y tiene
768. Con `flex-wrap: nowrap` y `min-width: 0` en cada tramo, flexbox los encoge
por debajo de su texto —196 px para un contenido de 293, 61 para 92— y como el
texto lleva `white-space: nowrap` y nadie lo recortaba, se salía de su caja y
se pintaba **sobre el vecino**. En pantalla se leía «Teoría 18 en el temario
9 días · 13 h» todo encima.

Dos arreglos, y el segundo es el que importa:

1. Las reglas que esconden los tramos redundantes vivían en el corte de 720,
   pero la barra deja de caber mucho antes. Suben a **960**, el corte medio del
   sistema. Se van los dos que están dichos en otra parte: «18 en el temario»
   lo dice la pantalla de Temario y el nombre largo de la materia lo dice el
   conmutador que tiene al lado. *(De paso desaparece el «Teoría» duplicado que
   señalaba el diagnóstico.)*
2. **Una red de seguridad permanente**: `overflow: hidden` con puntos
   suspensivos en el valor. Esconder tramos según el ancho es una lista de
   casos y siempre habrá uno que no esté —un idioma más largo, un zoom, una
   materia nueva—. Esto hace que el fallo no pueda ocurrir: si no cabe, se
   recorta con puntos suspensivos, que se lee como «hay más» y nunca como un
   error de dibujado.

*Verificado a 390, 768, 900 y 1100:* cero solapes reales, cero texto recortado,
cero desborde horizontal. Los cortes de la barra pasan de 640/720 a los 639/960
del sistema.

### El radar · tres problemas que eran el mismo

Los rótulos eran `<text>` dentro del `viewBox` del SVG, y de ahí salían los
tres a la vez:

- **No se envuelven**, así que quien lo usaba tenía que recortarlos en
  JavaScript a 18 caracteres: «GENERALIDADES Y…», «REPOSICIÓN DE…». La
  abreviatura no la pedía el diseño, la imponía el SVG.
- **No respetan la escala tipográfica.** El `viewBox` mide 648 de ancho y se
  dibujaba a 460 px: escala 0.71, así que un `fontSize: 15` acababa
  **renderizándose a 10.6 px**. El código decía 15 y la pantalla enseñaba 10,
  por debajo del suelo del sistema. Esto no estaba en el diagnóstico.
- **Se salían del recorte**, y la salida había sido un `overflow: visible` que
  solo movía el problema al recorte de la tarjeta.

**Los rótulos salen del SVG y pasan a HTML**, colocados con una rejilla de 3×3
alrededor del lienzo. Se envuelven solos, usan las clases del sistema y no hay
nada que abreviar. El SVG se queda con lo que sabe hacer: la forma.

Además: **ahora se ven los valores** —el diagnóstico decía «sin valores» y era
cierto: enseñaba una silueta y el alumno adivinaba si aquel vértice era un 40 o
un 70—, los anillos suben de `filo` a `borde` porque son la escala y no
decoración, y los colores salen de tokens (iban en `#2E5FD0`, `#6155C4`,
`#2E8A72` y tres azules de v3.6 escritos a mano, ninguno alcanzable por el modo
nocturno).

*Verificado:* **0 rótulos truncados** a 390 y a 768, y la fuente renderiza a
**12 px en móvil y 14 en escritorio** — contra los 10.6 de antes.

También se corrigió el `.d.ts`, que no declaraba `className` aunque el
componente lo propagara: el mismo desajuste de contrato que el `CLAUDE.md`
documentaba en `Chip` con `onClick`.

### Una regresión que introduje yo, y su arreglo

Al deshacer el re-skin, **las barras de dominio se volvieron azules**. Bajo
ZUNO `azul-600` se pintaba verde; al recuperar las familias reales el token
volvió a su azul de origen.

Pero el arreglo no era repintarlas de verde: era **usar la familia correcta**.
Una barra de dominio no es una señal ni un enlace — es la medida comprobada
contra el banco, que es exactamente lo que promete el pie de la app («tu nivel
sale de lo que resuelves, no de un porcentaje inventado»). Va en `verificado`.

`ProgressBar` se migró entera de paso: fuera el degradado de `azul-300` a
`azul-600` —dos cortes de la misma familia, así que no cargaba ningún dato—,
fuera el rótulo a 13.5 px, y el avance entra como variable CSS
(`--sai-avance`), que es el único `style` en línea que el sistema admite.

---

## El cierre de la fase

### La auditoría que redujo el trabajo a la mitad

Antes de migrar nada conté quién usa qué: **de los 40 componentes del paquete,
19 no aparecen en ninguna pantalla.** Migrar código muerto es trabajo tirado,
así que se migraron los 21 que sí se usan y los otros quedan marcados para
borrarse en la Fase 5.

### Los componentes de pantalla

| Pieza | Qué se hizo |
|---|---|
| **Segmentado** (`Pestanas`) | Estilos a CSS. Sigue siendo grupo de botones con `aria-pressed` y no el patrón ARIA de pestañas — ese exige que cada panel exista con su `role="tabpanel"`, y aquí los monta otro componente |
| **Ficha** e **Interruptor** | Estilos a CSS. La perilla del interruptor ya se movía con `transform` porque `justify-content` no es animable; eso se conserva |
| **TituloSeccion** | **Nuevo.** Cuatro zonas abrían con rótulo + título + subtítulo, dos no abrían con nada, y el sangrado no coincidía entre ellas. El título es un `h1`, que es lo que arregla de raíz las tres zonas sin encabezado |
| **Dato** | **Nuevo.** La cifra y lo que lleva al lado comparten línea base |
| **Campo** | Cubierto por `TextField`, `Textarea` y `SearchField` |
| **Riel** | Se abre a partir de 1280 px y escribe el nombre de cada zona. No siempre: a 1000 px un riel de 200 se come una quinta parte del ancho |
| **Barra móvil** | De ocho destinos a cuatro más «Más» |
| **Calendario** | Ver abajo |

### El riel y la barra del teléfono

Ocho iconos sin rótulo no eran un problema de accesibilidad —los `aria-label` y
los `title` estaban puestos y correctos— sino de aprendizaje: un alumno nuevo
tiene que tocar para averiguar qué es cada uno, y lo hace la primera semana,
que es cuando decide si la app le sirve.

En la barra del teléfono sí era un fallo medible: **ocho celdas en 390 px salen
a 48 px cada una**, y ahí no cabe «Flashcards» ni «Calendario» ni «Progreso».
El rótulo del activo se cortaba —«Progre…»—, y encima los otros siete se
quedaban sin nombre, que es justo lo que la barra venía a resolver. Con cinco
celdas de 75 px caben los cinco rótulos enteros.

Juegos, Flashcards y Calendario no desaparecen: viven detrás de «Más», que es
un `<details>` — sin JavaScript, cerrable con Escape y accesible por teclado de
serie. Cuenta va al final de esa lista, que dice «esto no es un destino de
estudio» sin gastar una celda.

*Verificado a 1340 y 390:* **8 rótulos visibles en el riel** y **5 celdas con 0
rótulos cortados**.

### El calendario duplicado, y el bug que destapó

El panel lateral pintaba un mini calendario del mes, y en la zona Calendario el
mes ya estaba ahí entero. Se veían los dos, uno al lado del otro, con los
mismos días y los mismos puntos — y el de la izquierda era el que **no** se
podía usar. Ahora el panel no se pinta en Calendario ni en Cuenta.

Y al quitarlo salió un bug de layout: `.sai-columnas` declara dos pistas
—panel de 260 px y contenido—, así que **una zona sin panel dejaba su contenido
en la pista del panel** y la pantalla entera se encajaba en 260 px con los
títulos montados unos sobre otros. Es literalmente lo que advertía el
comentario de ese archivo (*«el contenido se metía en la pista de 260 px»*), y
volvió a pasar en cuanto una zona dejó de traer panel. Se arregla con
`data-con-panel`: sin panel, una sola pista.

*Verificado:* Calendario pasa de 260 px de contenido a **1239**, con un solo
mes y celdas de 89×52.

---

## Métricas de la fase

| | Inicio de Fase 2 | Final |
|---|---|---|
| `style={{` en los componentes que la app usa | 156 (todo el paquete) | **17**, y los 17 son variables CSS |
| Tamaños decimales en esos componentes | 25 distintos | **0** |
| Hover en estado de React | 2 componentes | **0** |
| **Nodos de texto por debajo de 12 px** | 20–33 por zona | **0 en las 8 zonas** |
| Hojas de componente | 0 | 13 |
| Errores de ESLint | 12 | **0** |
| Excepciones al recorrer las 8 zonas | — | **0** |
| Desborde horizontal | — | **0 en las 8 zonas** |

Los otros 88 `style={{` que quedan en `components/sai/` están en los 19
componentes que nadie usa.

**El CSS fuente sube de 125 KB a 179 KB, y eso es correcto**: los estilos no
aparecieron, se mudaron desde el bundle de JavaScript, donde viajaban como
objetos de `style`. Lo que importa es lo servido: **84 KB de CSS** en el build.

---

## Lo que queda para las siguientes fases

- **Fase 3 (pantallas):** los `style={{` que quedan en `components/app/`
  (33–88 por zona) y las etiquetas `<style>` que siguen en el cuerpo (1–3 por
  zona, de 30 al empezar). Ahí se aplican `TituloSeccion` y `Dato` a las seis
  zonas, y entran las rutas por sección.
- **Fase 5:** borrar los 19 componentes muertos del paquete, el archivo de
  alias y lo que quede de `ajustes.css`.
- **El calendario sigue siendo dos componentes** (`agenda.tsx` y `mes.tsx`).
  Unificarlos en uno con variante compacta es un refactor de ~1200 líneas que
  toca la lógica de racha y de días, y eso no es trabajo de estilos. Queda
  propuesto para la Fase 3, donde sí se toca la pantalla.
