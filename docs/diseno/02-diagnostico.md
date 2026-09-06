# Diagnóstico priorizado · Fase 0

Amplía el diagnóstico del encargo con lo encontrado en el código y en
producción. Tres niveles: **roto** (bug visual evidente), **inconsistente**
(viola el sistema), **mejorable** (UX).

Al final, lo que el diagnóstico inicial decía y **no** se confirmó.

---

## ROTO · bugs visuales con causa localizada

| # | Qué | Dónde | Causa |
|---|---|---|---|
| R1 | **La pila de tarjetas del Temario se solapa ilegible.** Cuatro títulos superpuestos en el mismo punto: "Generalidades y…", "Sangre y hemostasia", "Medicamentos en el embarazo" y "Sistema autónomo" se leen encima unos de otros | `ruleta.tsx`, Temario a 1440 | Las tarjetas traseras no reciben la opacidad ni la escala que las debía hundir. No es "ruido intencional": es un bug. Ver `capturas/antes/temario-1440-pila-rota.jpg` |
| R2 | **Los chips de la rueda se recortan** contra los cuatro bordes del panel negro | `ruleta.tsx` | El panel recorta con `overflow` sin reservar el radio ni el desbordamiento de las fichas |
| R3 | **El panel negro no respeta el radio de la tarjeta** que lo contiene: rectángulo de esquinas vivas dentro de una tarjeta de radio 28 | `ruleta.tsx` | Falta heredar el radio; en móvil el rectángulo llega a sangre |
| R4 | **Bloque gris fantasma sobre el campo del Tutor** | `chat.tsx:407-413` | El velo de 46 px degrada `transparent → --sai-color-superficie`, pero está pintado **sobre `--sai-color-papel`**. Degrada al color equivocado y con el hilo vacío queda una banda gris con bordes duros. Causa raíz: el velo se escribió cuando el contenedor era `superficie`, y el re-skin le cambió el fondo debajo |
| R5 | **El marcador del gauge flota fuera del arco** y los ticks no se alinean con él | `arco.tsx` / `progreso.tsx` | Geometría del marcador calculada sobre un radio distinto al del trazo |
| R6 | **El radar se corta por arriba** y sus etiquetas se truncan: "DOLOR E…", "REPOSICIÓN DE…", "GENERALIDADES Y…" | `progreso.tsx` | El `viewBox` no reserva espacio para las etiquetas; sin leyenda ni valores |
| R7 | **La etiqueta del destino activo se desborda de su celda** en la barra inferior | `marco.tsx` | Ocho destinos en 390 px = 48 px por celda. "Flashcards" y "Calendario" no caben, y el propio código lo documenta como concesión |
| R8 | **Calendario duplicado**: la columna lateral pinta un mini calendario idéntico al principal cuando ya estás en Calendario | `marco.tsx` + `agenda.tsx` | El panel lateral no sabe en qué zona está |

## INCONSISTENTE · viola el sistema

| # | Qué | Medida |
|---|---|---|
| I1 | **Tres sistemas de diseño apilados** (v3.6 → SOAN → ZUNO) | Los tokens del núcleo se redefinen **6 veces** cada uno |
| I2 | **Las familias de acento están aplanadas**: lavanda y fuego son alias de azul | `zuno.css:123-126`. Destruye el código semántico de v3.6 |
| I3 | **El acento lima no es una familia**: sin 050–900, sin estados, sin corte de texto | 1.25:1 sobre blanco — por construcción solo puede rellenar |
| I4 | **30 etiquetas `<style>` en el body**, en 25 archivos | No 3, como decía el encargo |
| I5 | **470 `style={{}}`** entre paquete (176) y pantallas (294) | 15 % de los nodos del DOM en Temario |
| I6 | **El `:hover` del paquete vive en estado de React**, no en CSS | `Button.jsx` y compañía: en táctil el estado no existe y se queda pegado tras un toque |
| I7 | **Valores fuera de escala escritos a mano en el paquete**: `#25292B`, `#D6DBDE`, `#F1F3F4`, `fontSize: 15.5` | Origen real de los "14.5 / 13.5 px" del encargo |
| I8 | **Jerarquía invertida**: el apagado `#5A6169` (52 nodos) supera a la tinta `#303A46` (43) | Casi todo se lee como secundario |
| I9 | **13 px es el tamaño dominante** (85 nodos) y hay 29 nodos a 11 px | 20–33 nodos por zona bajo 12 px |
| I10 | **Cinco breakpoints** (480, 640, 720, 900/901, 1024) | Se fijan tres |
| I11 | **Cuatro tonos de gris de texto** donde bastan tres | `apagado`, `apagado-claro`, `texto-medio`, `tinta` |
| I12 | **Seis tokens de radio, tres en uso real** | 999, 28, 24 |
| I13 | **Negro puro en la tarjeta "Faltan" y en el panel de la rueda** | La tinta del sistema es `#303A46`. El negro no es de nadie |
| I14 | **41 `!important`**, 28 de ellos en `lienzo.css` | Enganchados a selectores frágiles como `button[class*="bg-[image"]` |
| I15 | **Encabezados rotos**: Temario, Tutor y Progreso no tienen `h1`; cinco zonas no tienen `h2`; Cuenta salta a 10 `h2` sin `h1` | Medido zona por zona |
| I16 | **Titular de sección inconsistente**: Práctica, Juegos, Flashcards y Calendario lo tienen; Temario y Progreso no | |
| I17 | **`npm run lint` nunca funcionó**: ESLint no está configurado y el comando abre el asistente de instalación | Hallazgo del build de esta fase |
| I18 | **El corte Bold de Suisse Intl solo existe en `.ttf`** | Sin `woff2`, pesa ~3× |

## MEJORABLE · UX

| # | Qué |
|---|---|
| M1 | **~50 controles por debajo de 44 px en cada zona** (49–55 según la zona), días del calendario incluidos |
| M2 | **Sin rutas**: el botón atrás no funciona y no se puede enlazar una sección |
| M3 | **"Teoría" aparece dos veces** en la barra superior: como rótulo y en el segmentado |
| M4 | **Pie persistente** ocupando alto en todas las vistas |
| M5 | **Riel de 8 iconos sin etiqueta visible** — los `aria-label` y `title` sí están puestos, así que es un problema de aprendizaje visual, no de accesibilidad |
| M6 | **El Tutor flota a media pantalla** con un vacío de ~300 px debajo; en móvil el hilo termina y aparece el calendario debajo |
| M7 | **Tarjeta dentro de tarjeta dentro de tarjeta** en Progreso: tres niveles de marco |
| M8 | **Sin estados de vacío, carga y error** diseñados |
| M9 | **La cifra y la píldora no comparten línea base** en "Resueltos" |
| M10 | **"Septiembre de 2026" se parte en dos líneas** en la columna lateral |
| M11 | **La columna de porcentajes no está alineada** en las listas de tema |

---

## Lo que el diagnóstico inicial decía y NO se confirmó

Se corrige, como se acordó, en vez de forzar la realidad para que encaje.

| Afirmación | Realidad medida |
|---|---|
| "sin Tailwind ni librería de componentes" | Tailwind 3.4.17 está instalado y en el build; hay un design system propio de 40 componentes |
| "3 etiquetas `<style>` en el body" | **30**, en 25 archivos |
| "No hay modo oscuro" | `nocturno.css` con 42 tokens, `data-modo` aplicado antes del primer pintado, y un selector de acento en `apariencia.tsx` |
| "las paletas comparten valores" (como descuido) | Cierto, pero **deliberado**: `zuno.css` colapsa tres familias en una porque la plantilla comprada solo trae un acento |
| "35 % de los elementos con `style=`" | 15 % en la vista Temario (67 de 437). Alto, pero la mitad de lo estimado |
| "las sugerencias del tutor se desbordarán en móvil" | **No se desbordan**: envuelven correctamente a 390 px |
| "el contraste está en el límite" | Esencialmente sano. **Un solo fallo real** en toda la app: "Guardar contraseña" a 4.42:1 en Cuenta. Es mérito del trabajo medido de `sai/color.css`, que ZUNO respetó en los cortes de texto |
| Nada sobre desbordes horizontales | **No hay desborde horizontal en ninguna zona a 390 px.** El responsive de anchura está sano; lo roto es la composición |
| 9 secciones | 8 zonas en el riel, pero **46 componentes de pantalla**. La Fase 3 hay que dimensionarla sobre eso |
| `CLAUDE.md`: "el apex no sirve este repo" | Ya no es cierto: `sailab.com.mx` y `app.sailab.com.mx` sirven los dos esta app |
