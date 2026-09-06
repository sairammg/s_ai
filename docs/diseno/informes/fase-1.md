# Informe · Fase 1 — Fundaciones

Rama `diseno/fase-0`. Dirección **B «Clínica»**, aprobada por Sairam.

---

## Qué cambió

| Archivo | Qué |
|---|---|
| `app/estilos/sistema/tokens.css` | **nuevo** · la capa de tokens: color, tipografía, espaciado, radios, sombras, motion, breakpoints |
| `app/estilos/sistema/nocturno.css` | **nuevo** · los mismos nombres con los valores de la noche |
| `app/estilos/sistema/alias.css` | **nuevo** · los 40 nombres de v3.6 apuntando a los nuevos. Se borra en la Fase 5 |
| `app/estilos/sistema/tipografia.css` | **nuevo** · las nueve clases de texto |
| `app/estilos/tokens.css` | reescrito como punto de entrada |
| `app/estilos/ajustes.css` | quitados los `@import` de SOAN y ZUNO, el bloque de radios, el velo, el `sobre-fuego`, la interletra y el override de `.sai-eyebrow` |
| `app/estilos/soan.css` | **borrado** |
| `app/estilos/zuno.css` | **borrado** |
| `app/estilos/sai/` | **borrada** (9 archivos) |
| `.eslintrc.json` | **nuevo** · ESLint nunca estuvo configurado |
| `app/diseno/preview/*` | el prototipo sincronizado con los valores finales |
| `docs/diseno/03-tokens.md` | **nuevo** · guía de uso, token por token |
| `docs/diseno/04-arquitectura-estilos.md` | **nuevo** · la decisión y sus reglas |

## Verificación

| Comprobación | Resultado |
|---|---|
| **Contrato de tokens** | **99 de 99 resuelven. Cero vacíos.** Medido en el navegador con `getComputedStyle` sobre la lista de tokens que el código consume |
| `tsc --noEmit` | pasa |
| `npm run build` | pasa. `/diseno/preview` estático, 181 B / 87.4 kB |
| `npm run lint` | **ahora existe.** 12 errores, 1 warning — analizados abajo |
| Espaciado | `--sai-espacio-4` sigue en 20 px, `columna` en 1440, `lateral` en 260. **Nada se movió un píxel** |
| App real | capturada con la capa nueva inyectada sobre producción (ver abajo) |

### Métricas

| | Antes | Ahora |
|---|---|---|
| Veces que se declara `--sai-color-tinta` | **6** | **2** (sistema + nocturno) |
| Archivos CSS | 16 | 8 |
| CSS fuente | 125 402 B | 114 529 B (**−10 873**) |
| Sistemas de diseño apilados | 3 | 1 |
| Familias de acento reales | 2 de 5 | **5 de 5** |
| Mínimo de contraste del sistema | — | **4.80** en las 4 superficies |
| `!important` | 41 | 41 *(28 son de `lienzo.css`, fuera de alcance; el resto cae en la Fase 2 con las capas)* |

### Capturas

App real con la capa nueva, inyectada sobre producción para poder verla sin
desplegar:

- [`fase-1/progreso-1440.jpg`](../capturas/fase-1/progreso-1440.jpg) — comparar con [`antes/progreso-1440.jpg`](../capturas/antes/progreso-1440.jpg)
- [`fase-1/tutor-1440.jpg`](../capturas/fase-1/tutor-1440.jpg) — comparar con [`antes/tutor-1440.jpg`](../capturas/antes/tutor-1440.jpg)

El layout no se movió. Lo que cambia es el texto (16 px y tinta más oscura), los
eyebrows (12 px legibles), los radios y el color de las familias.

Los bugs de geometría **siguen ahí y es lo esperado**: el marcador del gauge
sigue flotando fuera del arco y el velo del Tutor sigue dejando su banda gris.
No son problemas de token, son de componente, y les toca la Fase 2.

---

## Decisiones

**El acento no es el verde que enseñé en el prototipo.** Al calcular las cinco
familias, el verde `#3A7350` quedaba a **dE 7.1** de «verificado» — o sea, el
mismo color. Es exactamente el error que v3.6 ya había documentado y corregido
en su día. El acento pasa a derivarse del matiz de la propia lima (h 88):
`#51702E`. Sube a dE 29.8 y además se lee como lo que es, el trazo del botón
lima.

**Las cinco familias pesan lo mismo, a propósito.** Los cinco cortes 600 están a
L\* 43.7 y dan 4.80 sobre las cuatro superficies. Como el contraste sobre un
fondo fijo solo depende de la luminancia, igualar el contraste iguala el L\*:
antes una señal susurraba y otra gritaba sin que nadie lo hubiera decidido.

**Los tokens de espaciado llevan el tamaño en el nombre.** Mi primera versión
renumeró la escala y dejaba `--sai-espacio-4` en 16 px cuando vale 20. Ese token
se usa 58 veces: habría apretado la app entera un 20 % de golpe, en silencio, y
en la dirección contraria a la aprobada. El problema era el nombre, no el valor.
Con `--sai-esp-24` eso no puede pasar. Los nombres viejos conservan sus valores
en `alias.css` y las pantallas migran en las fases 2 y 3.

**El cuarto gris desaparece.** `apagado-claro` se colapsa sobre `apagado`.
Cuatro grises significaban que la jerarquía se negociaba en cada pantalla, y se
notaba: el gris secundario se usaba más que la tinta.

**La píldora se queda en 999 px.** El `CLAUDE.md` documenta la desviación
aprobada de Sairam —esquinas suaves, convención de Instagram— y dice «no la
regreses a píldora». Resulta que **esa desviación ya estaba muerta**: `soan.css`
la revertía a 999 y producción llevaba meses pintando píldoras. Se conserva la
píldora porque es lo que se aprobó al ver el prototipo.

---

## ESLint: lo que salió al encenderlo

`npm run lint` nunca había funcionado. Ahora sí, y reporta 12 errores que se
parten en dos grupos muy distintos.

### 7 falsos positivos por el idioma

`usaEstrecho`, `usaMenosMovimiento`, `usaValorAnimado` son hooks correctos, pero
la regla `react-hooks/rules-of-hooks` exige que un hook empiece por `use`. En
español empiezan por `usa`. **No son bugs.** Esos tres archivos —`ruleta.tsx` y
`movimiento.tsx`— se reescriben en la Fase 2, y ahí se resuelve.

### 5 errores que SÍ son bugs, y son de antes

Hooks llamados condicionalmente, o sea después de un `return` temprano. Eso
provoca «Rendered fewer hooks than expected» y desmonta la pantalla:

- `components/app/guia.tsx:72-73` — `React.useRef` y `useModalAccesible`
- `components/app/muro.tsx:89-90` — los mismos dos. **`muro.tsx` es el modal de pago**
- `components/sai/data/DomainMap.jsx:16` — `React.useId`

**No los toqué.** Son de lógica, no de estilos, y la regla de trabajo dice parar
y avisar antes de tocar lógica. Los tres son reales y `muro.tsx` es el que más
me preocupa, porque es la pantalla por la que se cobra.

---

## Lo que NO se hizo, y por qué

**Las 30 etiquetas `<style>` siguen donde estaban.** Están medidas y la
migración es mecánica —25 archivos, 123 KB, cero interpolación—, pero **no puedo
verificarla**: `/app` exige sesión de servidor y mi dev local no la tiene. Mover
25 archivos de pantalla sin poder mirar el resultado es exactamente lo que este
proyecto lleva tres re-skins haciendo. «Es mecánico» no es «está verificado».

**Las capas `@layer` tampoco.** Declararlas hoy, con todo el CSS todavía fuera
de ellas, no haría nada: lo que no está en una capa gana a lo que sí. Entran en
la Fase 2, junto con los archivos que van dentro.

---

## Para la Fase 2

1. **Necesito una sesión local.** Un minuto: abrir `http://localhost:3002/entrar`
   y entrar con el código. A partir de ahí puedo capturar `/app` antes/después
   en local, sin tocar producción, en todas las fases que quedan.
2. Componentes base con estados en CSS —no en estado de React—, área táctil de
   44 px y entrada en el kit: Botón, Chip, Segmentado, Tarjeta, Tile, Titular,
   Dato, Campo, Riel, Calendario.
3. `ruleta.tsx` (1378 líneas): los tres bugs visuales más visibles de la app.
4. Radar y gauge: etiquetas completas, marcador sobre el arco, ticks alineados.
5. Con cada componente migrado, su `<style>` se va a la capa `componentes` y sus
   `--sai-espacio-N` a `--sai-esp-*`.
