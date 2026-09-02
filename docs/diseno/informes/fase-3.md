# Informe · Fase 3 — Pantallas

Rama `diseno/fase-0`. **En curso**: hecho lo transversal y la limpieza de
estilos; quedan los estados de vacío/cargando/error y la acción primaria única.

---

## 1 · Cada zona tiene su dirección, y el botón atrás funciona

`/app/temario`, `/app/practica`, `/app/progreso`… Las ocho las sirve una ruta
atrapatodo `app/app/[[...zona]]/page.tsx`.

**Por qué atrapatodo y no ocho páginas.** Ocho páginas de verdad obligarían a
repartir entre ellas los quince estados que `aplicacion.tsx` comparte —el tema
elegido, el modo, el juego abierto, el cuestionario de arranque, el muro— o a
perderlos en cada cambio de zona. Con `[[...zona]]` la dirección es real y
enlazable, el candado de sesión sigue siendo uno solo, y el estado no se toca.
El doble corchete hace que `/app` a secas también entre ahí, sin redirección.

El cambio de zona escribe la URL con `pushState` y un `popstate` la lee de
vuelta. **`pushState` y no `router.push`**: el enrutador desmontaría el árbol y
con él todo ese estado.

Volver a tocar el destino donde ya estás no empuja nada al historial. Si lo
hiciera, tocar «Práctica» tres veces para salir de un modo dejaría tres
entradas idénticas y habría que pulsar atrás tres veces para salir de la misma
pantalla.

### El tropiezo, y por qué se documenta

El mapa de rutas lo puse primero en `marco.tsx`, que empieza con `"use client"`.
Cuando un componente de servidor importa de un módulo de cliente, lo que recibe
son **referencias, no funciones**: la página reventó con `zonaDesdeRuta is not a
function`. Reexportar desde `marco` tampoco lo arregla — lo que cruza la
frontera sigue siendo una referencia. Vive en `lib/zonas.ts`, sin directiva, y
sirve a los dos lados.

*Verificado en el navegador:* entrada directa a `/app/progreso` abre Progreso,
el riel escribe la URL, **atrás dos veces devuelve a las dos anteriores** y
adelante vuelve. Sin sesión, las seis rutas dan 307 a `/entrar`.

---

## 2 · Las ocho zonas abren igual

| Zona | Antes | Ahora |
|---|---|---|
| Temario | sin encabezado | «18 temas, 7 sin practicar» |
| Práctica | titular propio, 6 declaraciones en línea | `TituloSeccion` |
| Juegos | titular propio | `TituloSeccion` |
| Tutor | **sin `h1`** | «Pregúntale lo que sea» |
| Flashcards | **sin `h1`**, 6 declaraciones en línea | «Flashcards» |
| Calendario | titular propio, 20 px descuadrado | `TituloSeccion` |
| Progreso | **sin `h1`** | «60 % de dominio» |
| Cuenta | titular propio, 6 declaraciones en línea | el correo |

Los títulos traen **datos reales**, no rótulos fijos: «3 temas están por debajo
del 50 %» sale del mismo progreso que alimenta las tarjetas, así que no hay una
segunda fuente que pueda desincronizarse.

*Verificado:* las seis zonas que comparten armazón sangran en el **mismo píxel
(532)**. Calendario y Cuenta sangran distinto porque no llevan panel lateral y
su contenido es más ancho — eso es correcto, no descuadre.

**El `h1` del Tutor tiene un matiz.** El titular visible solo aparece con el
hilo vacío: con una conversación en marcha, 40 px de título empujan hacia abajo
justo lo que el alumno está leyendo. Pero así la pantalla se quedaba sin
encabezado en cuanto había un mensaje, y una página sin `h1` es una página que
un lector de pantalla no sabe nombrar. Ahora hay uno para lector de pantalla
que existe siempre y no ocupa un píxel.

---

## 3 · El pie persistente se mudó

Decía «Tu nivel sale de lo que resuelves, no de un porcentaje inventado» en las
ocho zonas, todo el rato. Es la promesa del producto, pero repetida en Temario,
en el Tutor y en el Calendario deja de leerse a la tercera pantalla, y se
llevaba una franja de alto fijo en un teléfono donde el alto es lo escaso.

Ahora vive **debajo del arco de dominio**, que es el único sitio donde contesta
algo: es justo ahí donde el alumno ve un 60 % y se pregunta de dónde salió.

---

## 4 · Cero etiquetas `<style>` en el cuerpo

Las **30 hojas** que se inyectaban al montar cada componente pasan a **26
archivos** en `app/estilos/pantallas/`. El CSS no se tocó: es el mismo, movido.

Traían tres problemas:

- El CSS viajaba en el bundle de JavaScript en vez de en una hoja que el
  navegador pueda cachear aparte.
- **El orden entre unas y otras dependía de en qué pantalla hubiera entrado el
  alumno primero**, así que quién ganaba un empate cambiaba entre sesiones.
- Una consulta de medio no podía alcanzarlas desde fuera.

De paso desaparece `EstilosAcento`, un componente cuyo único trabajo era pintar
una de esas etiquetas y que **había que acordarse de poner** en cada pantalla
que usara `MuestraAcento` — si se olvidaba, las muestras salían sin estilo.

`HOJA_MES` era la única exportada: la importaban `agenda` y `panel` para
inyectarla cada una por su lado, o sea el mismo CSS dos veces según qué
pantalla montara antes.

> Quedan dos etiquetas en `components/inicio/` —la landing y los legales—, que
> están fuera del alcance de este rediseño. **En la app: cero.**

---

## 5 · Cero valores literales de diseño en línea

De los 269 atributos `style=` que quedan en las pantallas, **219 de las 278
declaraciones con token ya usaban `var(--sai-*)`**. Solo 59 llevaban valor
literal, y se sustituyeron todas:

| Valor literal | Veces | Token |
|---|---|---|
| `borderRadius: 999` | 10 | `--sai-radio-pildora` |
| `fontSize: 13` | 8 | `--sai-tipo-cuerpo-s` |
| `lineHeight: 1.55 / 1.5 / 1.6 / 1.62` | 18 | `--sai-tipo-cuerpo-interlinea` |
| `fontWeight: 500` | 7 | `--sai-tipo-peso-titulo` |
| `lineHeight: 1.4` | 5 | `--sai-tipo-cuerpo-s-interlinea` |
| `lineHeight: 1 / 1.06` | 5 | `--sai-tipo-dato-interlinea` |
| `fontSize: 15 / 11` | 3 | `--sai-tipo-cuerpo` / `--sai-tipo-eyebrow` |
| `fontWeight: 400` | 1 | `--sai-tipo-peso-cuerpo` |

Cuatro maneras distintas de escribir la interlínea del cuerpo —1.5, 1.55, 1.6 y
1.62— eran la misma intención, y ninguna coincidía con el token.

**Quedan 2 literales, los dos `border: 0`**, que es un reset y no un valor de
diseño: para el cero no hace falta token.

### El resultado que lo resume

Toda la app usa ahora **cinco tamaños de letra y ninguno más**:

```
12px · 14px · 16px · 24px · 40px
```

Los mismos cinco en las ocho zonas, sin decimales y sin nada por debajo de 12.
En la Fase 0 lo medido era: 13 px dominante (85 nodos), 11 px (29 nodos), más
14.5 y 13.5 sueltos, y entre 20 y 33 nodos por zona por debajo del suelo.

---

## Verificación

| Comprobación | Resultado |
|---|---|
| `tsc --noEmit` | pasa |
| `npm run lint` | **0 errores** |
| `npm run build` | compila |
| Etiquetas `<style>` en la app | **0** |
| Valores literales de diseño en línea | **0** |
| Tamaños de letra distintos en toda la app | **5** |
| Nodos bajo 12 px | **0 en las 8 zonas** |
| Zonas sin `h1` | **0** |
| Desborde horizontal | **0 en las 8 zonas** |
| Excepciones recorriendo las 8 zonas | **0** |
| Rutas: entrada directa, atrás y adelante | funcionan |

---

## Lo que falta de la Fase 3

- **Estados de vacío, cargando y error** diseñados en cada pantalla. Hoy los
  hay sueltos —`EmptyState` se usa 11 veces, `Skeleton` 18— pero no están
  pensados zona por zona.
- **Una acción primaria evidente y una sola** por pantalla. Ahora mismo varias
  zonas tienen dos o tres botones compitiendo con el mismo peso.
- **El calendario sigue siendo dos componentes** (`agenda.tsx` y `mes.tsx`).
  Unificarlos toca la lógica de racha y de días; queda propuesto y sin hacer.
- Capturas antes/después por sección a los tres tamaños.
