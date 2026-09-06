# Arquitectura actual · reconocimiento de la Fase 0

Levantado el 1 de septiembre de 2026 sobre `main @ ab43321`, contra producción
en `https://sailab.com.mx/app`.

> **Corrección al `CLAUDE.md`:** ese archivo advierte que el apex `sailab.com.mx`
> lo sirve una app FastAPI y que este repo solo vive en `app.sailab.com.mx`. Ya
> no es cierto. Comprobado con la propia receta del documento: las dos rutas
> devuelven referencias a `/_next/static`. El cambio de infraestructura se hizo
> y la nota quedó sin actualizar.

---

## 1. El stack real

| Pieza | Qué hay |
|---|---|
| Framework | Next.js 14.2.15, App Router, `output: standalone` |
| Datos | Supabase (`@supabase/ssr`), IA con `@anthropic-ai/sdk` |
| CSS | **Tailwind 3.4.17 instalado y en el build**, pero casi sin usar |
| Tipografía | Suisse Intl self-hosted, 300/400/500/700 en `public/assets/fonts` |
| Despliegue | Coolify sobre VPS, Dockerfile propio |

**Tailwind está, contra lo que decía el encargo.** `tailwind.config.ts` *reemplaza*
la paleta y las escalas por las de v3.6 en vez de extenderlas, y las únicas
directivas del proyecto son seis líneas de `@layer base` en `global.css`
(`border-filo`, `bg-superficie`, `text-cuerpo`, el anillo de foco y
`.sai-num`). Las pantallas no usan una sola utilidad: usan clases `sai-*` y
estilos en línea. O sea que Tailwind aporta un `preflight`, un reset y ~10 KB
de infraestructura para seis declaraciones.

---

## 2. La cadena de estilos, y el hallazgo principal

```
app/layout.tsx
└── global.css
    ├── tokens.css ────────► sai/color.css  sai/luz.css  sai/tipo.css
    │                        sai/espacio.css sai/radio.css sai/sombra.css
    │                        sai/tiempo.css  sai/nocturno.css sai/base.css
    │                        (= los 128 tokens del paquete V3.6)
    ├── ajustes.css ───────► @import soan.css   ← re-skin nº 1
    │   (909 líneas)         @import zuno.css   ← re-skin nº 2
    ├── lienzo.css           (solo la pantalla de entrada)
    └── @tailwind base/components/utilities
```

### Hay tres sistemas de diseño apilados por sobrescritura

1. **V3.6** — paleta *cálida* (`#FDFAF6` papel, `#17130F` tinta, naranja
   `#F0871F`), con familias semánticas reales y ratios de contraste medidos en
   CIELAB y documentados token por token en `sai/color.css`. Es el trabajo
   cromático más serio del repo.
2. **SOAN** (`soan.css`, 250 líneas) — un re-skin encima.
3. **ZUNO** (`zuno.css`, 215 líneas) — la paleta muestreada de una plantilla de
   Figma comprada: blanco puro, tinta `#303A46`, lima `#D2F0A3`.

**Producción renderiza ZUNO.** Los tokens de v3.6 siguen ahí abajo, íntegros y
sin llegar nunca a la pantalla.

**Métrica que resume la deuda: los tokens del núcleo se redefinen 6 veces cada
uno.** `--sai-color-tinta`, `--sai-color-papel`, `--sai-color-superficie`,
`--sai-sombra-1..3`, `--sai-sombra-foco` y las tres familias de acento aparecen
seis veces en la cascada. Nadie puede saber qué valor gana leyendo un archivo.

### Y esto explica las "paletas duplicadas"

`zuno.css:123-126` colapsa a propósito lavanda y fuego sobre la escala de azul,
porque la plantilla de Zuno solo trae una familia de acento:

```css
--sai-color-lavanda-050: #E8EFEC;  --sai-color-lavanda-600: #3A5A54;
--sai-color-fuego-050:   #E8EFEC;  --sai-color-fuego-600:   #3A5A54;
```

No es un descuido: es la consecuencia mecánica de re-skinear un sistema de
cinco familias con una plantilla de una. El costo es que el **código de color
semántico de v3.6 queda destruido**: azul = señal, menta = verificado,
lavanda = inferido por el modelo y terracota = atención dejan de distinguirse
en tres de los cinco casos. Y eso importa aquí más que en otras apps, porque
`CLAUDE.md` regla 3 apoya el muro de calidad del contenido justo en esa
distinción (lo que la IA infirió vs. lo verificado).

El acento lima tampoco es una familia: da **1.25:1 contra blanco**, así que por
construcción solo puede rellenar. No tiene 050–900, ni estados, ni corte que
sirva como texto o trazo.

---

## 3. Los componentes

### `components/sai/` — el paquete V3.6 (40 componentes)

React con `style={{}}` **en línea**, sobre `var(--sai-*)`. Cada uno con su
`.d.ts` y su `.prompt.md`. 176 ocurrencias de `style=`.

Tres problemas estructurales, con `Button.jsx` como caso testigo:

- **`:hover` y `:active` viven en estado de React**, no en CSS
  (`onMouseEnter` → `useState`). En un teléfono no hay `mouseenter`: el estado
  visual simplemente no existe, y en cambio queda pegado tras un toque.
- **Valores fuera de sistema escritos a mano**: `#25292B` (hover), `#D6DBDE`
  (borde), `#F1F3F4` (deshabilitado). Ninguno es token.
- **Tamaños decimales**: `fontSize: 15.5` y `14`. Éste es el origen de los
  "14.5 / 13.5 px" del diagnóstico inicial — no son un descuido de pantalla,
  salen del paquete.

`CLAUDE.md` prohíbe editarlos para poder recopiar la V3.7. **Esa justificación
ya caducó**: `ajustes.css` los parchea con 909 líneas y dos re-skins encima, así
que el paquete original ya no es recuperable en la práctica. *Decisión tomada
con Sairam el 1 de septiembre: se absorben y se reescriben.*

### `components/app/` — las pantallas (46 archivos, ~15 900 líneas)

- **294** `style={{}}`
- **30** etiquetas `<style dangerouslySetInnerHTML>` repartidas en **25**
  archivos — no las 3 del diagnóstico inicial
- Los archivos pesados son `ruleta.tsx` (1378), `agenda.tsx` (957),
  `movimiento.tsx` (669), `progreso.tsx` (586), `cuenta.tsx` (585)

Vale decir a favor del código: los comentarios son excelentes y casi todas las
decisiones raras están justificadas por escrito. Los `aria-label` del riel, de
la barra móvil y del calendario están puestos y son correctos. No es código
descuidado: es código bien hecho tres veces seguidas, sobre sí mismo.

### El alcance real es mayor que el del encargo

El riel tiene 8 destinos, pero hay **46 componentes de pantalla**: además de
las 8 zonas están Memorama, Dxdle, Contrarreloj, Repaso, Modos, Recorrido,
Guía, Arranque, Bienvenida, Planes, Muro, Perfil IA, Cambiar materia, Hilos,
Explícame, Pomodoro, Apariencia. La Fase 3 hay que dimensionarla sobre esto.

### `components/ui/` — el sistema anterior

Solo lo usa `/entrar`. `lienzo.css` lo doma con **28 de los 41 `!important`**
del repo, enganchándose a selectores tan frágiles como
`button[class*="bg-[image"]`. Fuera del alcance de este rediseño, pero es la
primera pantalla que ve un alumno.

---

## 4. Navegación

`aplicacion.tsx` es un `React.useState<Zona>` con ~15 estados más
(`materia`, `destino`, `modo`, `libre`, `juego`, `muro`, `guia`, `recorrido`,
`perfil`…). Confirmado: **no hay rutas, ni historial, ni enlace por sección**.
El propio comentario del archivo lo asume: *"una zona a la vez, sin historial
ni URL propia por pantalla"*.

Riesgo para la Fase 3: convertirlo en rutas reales toca el archivo que
orquesta todos los modales y cuestionarios de arranque. No es un `find/replace`.

---

## 5. Medición del estado actual

Sobre producción, con sesión real. Móvil medido con un iframe del mismo origen
a 390 px, porque Chrome en macOS no deja encoger la ventana por debajo de
~1400 px.

### Por zona, a 390 px

| Zona | Nodos texto | < 12 px | Contraste < AA | Controles | < 44 px | `<style>` | h1 | h2 |
|---|---|---|---|---|---|---|---|---|
| Temario | 118 | 20 | 1* | 81 | **51** | 2 | 0 | 0 |
| Práctica | 106 | 21 | 1* | 66 | **50** | 2 | 1 | 0 |
| Juegos | 109 | 23 | 1* | 63 | **49** | 2 | 1 | 0 |
| Tutor | 100 | 21 | 1* | 65 | **53** | 2 | 0 | 0 |
| Flashcards | 120 | 21 | 1* | 80 | **50** | 3 | 1 | 0 |
| Calendario | 150 | 20 | 1* | 93 | **49** | 2 | 1 | 3 |
| Progreso | 186 | **33** | 1* | 61 | **49** | 3 | 0 | 1 |
| Cuenta | 140 | 24 | 2 | 81 | **55** | 4 | 1 | 10 |

\* Falso positivo: es `9 días · 15 h` en blanco sobre la tarjeta negra, cuyo
fondo es una imagen y no un `background-color`, así que el medidor no lo ve.
El único fallo real de contraste es **"Guardar contraseña" a 4.42:1**
(`#626866` sobre relleno) en Cuenta — justo el gris que el encargo sospechaba.

### Lecturas

- **Nada se desborda horizontalmente a 390 px** en ninguna zona. El responsive
  es mejor de lo que se temía; lo que está roto es la composición, no el ancho.
- **El contraste está esencialmente sano.** Es el mérito del trabajo de v3.6 en
  `color.css`, que sobrevivió a los re-skins porque ZUNO respetó los cortes de
  texto. Un solo fallo real en toda la app.
- **Lo que sí está mal en todas partes es el tamaño**: 20–33 nodos por debajo de
  12 px en cada zona, y ~50 controles por debajo de 44 px en cada zona.
- **La semántica de encabezados está rota**: tres zonas no tienen `h1`, cinco no
  tienen `h2`, y Cuenta salta a 10 `h2` sin `h1` que los cuelgue.

### A 1440 px (Temario)

437 nodos · 67 con `style=` (15 %) · 21 con px escritos a mano · 20 con `var()`.
Tamaño dominante **13 px (85 nodos)**, seguido de **11 px (29 nodos)**.
Color dominante `#5A6169` (apagado, 52 nodos) **por encima** de la tinta
`#303A46` (43 nodos): la jerarquía está literalmente invertida.

### Peso

125 402 bytes de CSS fuente en `app/estilos/`, 41 `!important`.

---

## 6. Mapa de riesgo por zona

| Zona | Riesgo | Por qué |
|---|---|---|
| `app/estilos/` | **Bajo** | Reescribir tokens es el cambio de mayor efecto y menor riesgo: nada depende de la *estructura* de estos archivos, solo de los nombres |
| `components/sai/` | **Medio** | 40 componentes, contratos ya tipados en `.d.ts`. Se reescriben uno a uno con el `.d.ts` como red |
| `components/app/` pantallas simples | **Medio** | Mucho volumen, poca trampa |
| `ruleta.tsx` (1378 líneas) | **Alto** | Se reutiliza en Temario, Práctica y Flashcards; geometría calculada; es donde están los tres bugs visuales más visibles |
| `agenda.tsx` + `mes.tsx` | **Alto** | Calendario duplicado entre lateral y principal; lógica de racha y días |
| `aplicacion.tsx` | **Alto** | El paso a rutas toca el orquestador de todos los modales |
| `lib/*` | **Intocable** | Lógica de negocio, dominio ×1.6, muro de pago. No se toca en ninguna fase |
| `/api/*` + `data/contenido.json` | **Intocable** | El muro vive en el servidor. Nada de este rediseño lo roza |
| `public/app.html` | **Intocable** | Es el respaldo servido en `/app-clasico` |
