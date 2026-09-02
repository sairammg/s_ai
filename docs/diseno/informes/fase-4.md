# Informe · Fase 4 — Responsive, accesibilidad y pulido

Rama `diseno/fase-0`. **Fase terminada.**

---

## 1 · axe, esta vez de verdad

En las fases 0 a 3 no pude correr axe: Playwright no estaba y `/app` exige
sesión de servidor. Con la sesión local resuelta, la solución fue servir
`axe-core` desde el propio dev server y correrlo dentro de la página, que es el
mismo motor que usaría Playwright.

**Resultado: 0 violaciones de WCAG 2.1 A + AA en las ocho zonas.**

La única que salió fue real y seria:

> `aria-progressbar-name` — 13 nodos en Progreso. *«ARIA progressbar nodes must
> have an accessible name».*

`ProgressBar` recibía `valueLabel` pero no `label`, porque la pantalla escribe
el nombre del tema en su propia línea encima de la barra y pasarlo otra vez lo
habría duplicado en pantalla. El resultado es que un lector de pantalla
anunciaba **trece barras de progreso sin decir de qué**. Se resuelve con una
prop `nombre`, que da el nombre accesible sin dibujar nada — la diferencia
entre no repetir una etiqueta y no ponerla.

---

## 2 · El anillo de foco no se veía en la mitad de los botones

La regla iba con `:where(a, button):focus-visible`, y `:where()` tiene
**especificidad cero a propósito**, para no pisar a nadie. El efecto secundario
es que cualquier componente que declare su propia `box-shadow` le gana — y
varios la declaran, porque su filo *es* una sombra interior.

Medido: el botón secundario, enfocado con el teclado, devolvía
`box-shadow: rgb(220,224,229) 0 0 0 1px inset` **y nada más**. Quien navega con
teclado no veía dónde estaba parado.

El foco pasa a `outline`, que no comparte propiedad con nada y por tanto ningún
componente puede pisarlo sin querer. Sigue el radio del elemento en los
navegadores actuales, así que se ve redondo donde el control es redondo.

Un solo color sirve en toda la app — comprobado contra las cinco superficies
del sistema, con el mínimo de 3:1 que pide la 1.4.11:

| `senal-600` sobre | ratio |
|---|---|
| papel | 5.65 |
| superficie | 5.18 |
| relleno | 4.81 |
| lima (el botón primario) | 4.50 |
| banda oscura (la rueda) | 3.16 |

---

## 3 · Objetivos táctiles: de 49–55 por zona a cero

| Qué | Antes | Ahora |
|---|---|---|
| Días del mini calendario (×30) | 28×34 | **46×44** |
| Palomita de cada tema del panel (×18) | 22×22 | **44×44** |
| Atajo a Farmadle en la barra | 101×36 | 101×**44** |
| Sugerencias del Tutor | 38 de alto | **44** |
| Campo del compositor | 40 con una línea | **44** de suelo |
| Inputs dentro de su campo | 24 de alto | **44** |

**Los días del calendario obligaron a mover el armazón.** Siete columnas
necesitan 7×44 = 308 px, y el panel medía 260 con 32 de relleno por lado: solo
quedaban 256 dentro. El panel sube a **320** y el mes rompe ese relleno con un
margen negativo para usar los 320 enteros. Es la única pieza que lo hace, y por
una razón concreta: es la única con treinta objetivos táctiles en una rejilla
fija.

Cuesta 60 px de la columna de contenido —de 959 a 899 a 1440 px— y a cambio
**«Septiembre de 2026» deja de partirse en dos líneas**, que era el punto M10
del diagnóstico. La leyenda de abajo también cabe ya en una.

La palomita del panel merece mención aparte: medía 22 px en una lista de
**dieciocho renglones seguidos**. Fallar uno no era un click perdido — era
marcar como repasado el tema de al lado.

---

## 4 · Responsive a los cuatro tamaños

Recorrido a **390 · 768 · 1024 · 1440**:

| | 390 | 768 | 1024 | 1440 |
|---|---|---|---|---|
| Desborde horizontal | no | no | no | no |
| Texto que se sale de su caja | 0 | 0 | 0 | 0 |
| Solapes de texto visibles | 0 | 0 | 0 | 0 |

Salió un fallo a 1024 y solo a 1024: **«18 en el temario» se desbordaba 5 px**.
La red de seguridad que puse en la Fase 2 alcanzaba a los *hijos* de
`.sai-barra-valor`, y ese texto va suelto dentro del propio elemento. Dos
arreglos: la red se extiende al contenedor —excluyendo el tramo que lleva el
conmutador, donde `overflow: hidden` recortaría su anillo de foco— y ese tramo
se esconde ya desde 1100 px en vez de 960. No se pierde nada: el titular de
Temario dice «18 temas, 7 sin practicar», con más información y en mejor sitio.

> **Sobre los «solapes»:** la primera medición dio 9–10 por tamaño. Todos eran
> fichas de la rueda con `opacity: 0` —las que ya salieron del arco— cuyas
> cajas siguen existiendo en el layout. Cero solapes visibles.

---

## 5 · Movimiento reducido

24 archivos ya traían su bloque de `prefers-reduced-motion`, y varios hacen
cosas más finas que apagar: la copia con flecha del botón principal **se
esconde** en vez de quedarse quieta, porque sin movimiento sobra. Esos siguen
mandando.

Lo que faltaba era el suelo. Con **36 animaciones y 68 transiciones** repartidas
en treinta y tantos archivos, garantizar a mano que ninguna se escapa es una
promesa que se rompe en el siguiente componente que alguien escriba. Ahora hay
una regla general al final de `global.css` que lo cierra por construcción.

Dos detalles del cómo: `1ms` y no `0s`, porque una transición de cero no
dispara `transitionend` y hay código que espera ese evento para limpiar estado.
Y `scroll-behavior: auto`, porque un desplazamiento suave es movimiento igual
que una animación — y de los que más marean.

---

## 6 · Rendimiento

### Las fuentes

**El corte Bold se retiró.** No lo pedía ninguna regla del sistema —la escala
tiene 300, 400 y 500— y solo lo invocaban los `<strong>` y `<b>` por omisión
del navegador. Pesaba **184 KB**, era el archivo más grande de la app, y encima
solo existía en `.ttf`: sin `woff2`, al triple de peso que sus hermanos.

El énfasis pasa al 500, que ya está cargado y en Suisse Intl se distingue con
claridad del regular. El elemento no cambia —`<strong>` sigue siendo
`<strong>`, y un lector de pantalla lo sigue anunciando como énfasis—: lo que
cambia es cuánto pesa la tinta, no lo que significa.

**Las tres caras restantes se precargan**, y hubo que medirlo para acertar. Mi
primera versión precargaba solo Regular y Medium, con el argumento de que Light
«solo aparece en cifras que están más abajo». Es falso: Light es el peso de
`dato`, y el dato más visible de la app es la cuenta regresiva del panel, que
está arriba del todo.

| | Sin precargar | Precargada |
|---|---|---|
| Regular | — | 119 ms |
| Medium | — | 121 ms |
| **Light** | **3 888 ms** | **125 ms** |

Casi cuatro segundos con la cifra del parcial pintada en la fuente del sistema.

Peso servido: **98 KB** de fuentes (50 + 30 + 17), contra los 282 KB que se
habrían servido con la Bold.

### El CSS

148 KB en el build, 90 KB de los que la pantalla de la app pide de verdad. Es
más que el CSS fuente del principio (125 KB) **y eso es correcto**: los estilos
no aparecieron, se mudaron desde el bundle de JavaScript, donde viajaban como
objetos de `style` y como cadenas dentro de etiquetas `<style>`.

---

## Verificación final

| Comprobación | Resultado |
|---|---|
| axe · WCAG 2.1 A + AA · 8 zonas | **0 violaciones** |
| Controles por debajo de 44 px | **0** |
| Texto por debajo de 12 px | **0** |
| Desborde horizontal a 390/768/1024/1440 | **0** |
| Texto que se sale de su caja | **0** |
| Solapes de texto visibles | **0** |
| Anillo de foco en todo lo interactivo | sí, con ≥3:1 en las 5 superficies |
| `prefers-reduced-motion` | suelo global + 24 bloques específicos |
| `tsc` · `lint` · `build` | pasan · **0 errores** · compila |

---

## Nota de método

`axe-core` se sirvió temporalmente desde `public/axe-temporal.js` para poder
correrlo dentro de la sesión real. **Ese archivo ya se borró.** Queda como
dependencia de desarrollo por si se quiere automatizar en CI: para eso hace
falta además sembrar una sesión en el navegador sin cabeza, que sigue siendo la
pieza que falta.
