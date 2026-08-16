# s.ai lab · sistema de diseño V3.6

> Menos color. Más luz.

**s.ai** hace software para salud. **s.ai lab** es su producto de práctica de cálculos
farmacéuticos para estudiantes de QFB (Química Farmacéutica Bióloga) de 6.º semestre,
hecho en Monterrey por **@sairammg**. El alumno compra una *ventana de examen* —no una
suscripción—, practica problemas de dilución, dosificación, molaridad, electrolitos,
cinética y alcoholes v/v, y recibe un **perfil de error** que describe cómo se equivoca
en lugar de calificarlo. La firma del producto lo dice todo: *los cálculos los hace el
motor, no el modelo*.

Todo el producto y toda la comunicación están **en español de México**. Los nombres de
token también: no se traducen al inglés en el código.

V3 es un cambio mayor sobre V2. El sistema que sostiene el producto ahora es **neutro por
construcción**: una base de grises fríos, tres acentos que solo señalan, y una identidad
hecha de **atmósferas** y **materiales** en lugar de colores de marca.

---

## Fuentes

Este sistema se reconstruyó a partir del paquete entregado por el cliente
(`Healthcare AI Design System (1)/`, montado como carpeta local y también subido a `uploads/`):

| Archivo | Qué aportó |
| --- | --- |
| `S.ai Design System V3.dc.html` | **La fuente de verdad.** La especificación V3.4 completa: 39 capítulos, de filosofía a versionado. Cada valor de este sistema sale de ahí. |
| `entrega/sai-tokens-v3.css` · `.json` | Los tokens entregados, en dos modos. Copiados sin cambios a `entrega/`. |
| `entrega/sai-iconos-v3.svg` | El sprite de los trece glifos. Copiado a `assets/icons/`. |
| `SF-Pro-*.otf` (6 binarios) | La familia. Copiados a `assets/fonts/`. |
| `_ds/s-ai-lab-design-system-a5c484…` | La compilación previa del sistema V2: de ahí salen las geometrías del símbolo a nivel, el lockup y las trayectorias de los trece glifos, que V3 conserva sin un solo cambio. |
| `_ds/s-ai-lab-design-system-b5f54c…` | El sistema V2.0 «base, orilla y temporada», con su readme. Contexto histórico; su paleta cálida quedó **retirada** en V3. |
| `Recordatorios.dc.html` · `InstagramFeed.dc.html` | Dos exploraciones construidas sobre V2. Se leyeron como contexto de producto y campaña; su lenguaje visual **no** se trasladó. |

No se entregó repositorio de código ni archivo de Figma. **No hay archivo de logotipo**:
la marca es geométrica y se reconstruye en código desde `components/brand/` — el símbolo,
el lockup y el isotipo son componentes, no imágenes. Tampoco hay fotografía ni ilustración:
la imagen del sistema son las diez atmósferas.

---

## Índice

| Ruta | Qué es |
| --- | --- |
| `styles.css` | Punto de entrada único. Solo `@import`. |
| `tokens/` | `color` · `luz` (atmósferas) · `tipo` · `espacio` · `radio` · `sombra` · `tiempo` · `nocturno` · `fonts` · `base` |
| `components/brand/` | LevelSymbol · Wordmark · IsotypeBadge |
| `components/core/` | Button · IconButton · Icon · Chip · Badge · Card · NumericValue · Atmosphere |
| `components/forms/` | AnswerField · TextField · Textarea · SearchField · Switch · Checkbox · Radio · Stepper · Slider · FormSteps |
| `components/feedback/` | Toast · Tooltip · Popover · Banner · Modal · FeedbackState · EmptyState · Skeleton · ErrorState |
| `components/navigation/` | Tabs · Sidebar · BottomNav · Breadcrumb · Pagination |
| `components/data/` | Table · ProgressBar · ConfidenceMeter · SourceCite · DomainMap |
| `ui_kits/producto/` | La app de práctica: acceso, práctica, problema, progreso y cuenta |
| `ui_kits/campana/` | Feed, historia, WhatsApp, correo e imagen para compartir |
| `ui_kits/nocturno/` | Los dos alcances del modo oscuro y los recordatorios de práctica |
| `templates/` | Puntos de partida: **Pantalla de producto** y **Tanda de campaña** |
| `guidelines/` | 31 fichas de fundamentos (Colors · Type · Spacing · Forma · Movimiento · Brand · Contenido) |
| `assets/` | `fonts/` SF Pro · `icons/` el sprite de trece glifos |
| `entrega/` | Los tres archivos que se entregan al equipo: tokens CSS, tokens JSON y el sprite |
| `SKILL.md` | Envoltura para usar este sistema como Agent Skill |

### Componentes

**Marca:** LevelSymbol, Wordmark, IsotypeBadge.
**Núcleo:** Button, IconButton, Icon, Chip, Badge, Card, NumericValue, Atmosphere.
**Formulario:** AnswerField, TextField, Textarea, SearchField, Switch, Checkbox, Radio, Stepper, Slider, FormSteps.
**Avisos y estados:** Toast, Tooltip, Popover, Banner, Modal, FeedbackState, EmptyState, Skeleton, ErrorState.
**Navegación:** Tabs, Sidebar, BottomNav, Breadcrumb, Pagination.
**Datos:** Table, ProgressBar, ConfidenceMeter, SourceCite, DomainMap.

**Adiciones intencionales.** Tres componentes no aparecen nombrados en el mapa
«de capítulo a componente» de la fuente, pero sus reglas están escritas por completo en el
documento y se repiten literalmente en decenas de piezas: **Atmosphere** (la receta de capas
de las diez atmósferas), **ConfidenceMeter** (los tres niveles del capítulo de patrones de IA)
y **SourceCite** (el superíndice y la nota al pie del mismo capítulo). Se recogieron para que
nadie los vuelva a dibujar a mano. **Icon** y las tres piezas de marca vienen de V2, que V3
conserva sin cambios.

---

## Fundamentos de contenido

**Idioma y persona.** Español de México, siempre. Segunda persona del singular para el alumno
(*tu ventana*, *escribes*, *te conviene*) y primera del singular para el autor, porque detrás
hay una persona y no una empresa: *«Estoy confirmando tu transferencia»*, *«Te dejé la ruta
lista»*, *«Te armé 12 problemas»*. **Nunca el "nosotros" corporativo** ni el *«te recomendamos
que»*.

**Caja y puntuación.** Mayúscula inicial de oración en todo —titulares, botones, títulos de
card—; nada de Title Case. Caja alta solo en overline y en códigos de acceso (SAI-4K2M9P),
con interletrado de +0.11em. Punto final en frases completas, incluso cortas: *«Tu recipiente
está vacío.»* **Cero signos de admiración, en ningún canal.** Cero emoji en material educativo;
uno como máximo en un sorteo de campaña.

**Longitud.** Titulares de display de tres a seis palabras, partidos a mano con `<br>`.
Cuerpos de una a tres oraciones y medida al tope de 58 caracteres. En WhatsApp, cinco líneas
máximo antes del enlace, exactamente una negrita sobre el dato o la fecha, el enlace solo en
la última línea, sin firma. Título de notificación de seis palabras y cuerpo de una línea.

**Cómo se nombran las cosas.** El vocabulario es de botica, no de software: *tinta*, *papel*,
*superficie*, *filo*, *orilla*, *aforar*, *bloque*, *ventana*, *nivel*, *recipiente*,
*atmósfera*, *luz*. Los tokens están en español y se conservan tal cual — no los traduzcas.
Los nombres de componente van en inglés porque son código: es la única mezcla permitida.

**Qué se dice y qué no.** El sistema describe, no felicita ni regaña. *«El planteamiento está
bien; se pierde en la conversión antes de sustituir»*, no *«¡Bien hecho!»*. El botón nombra la
acción —*Comprobar respuesta*, *Obtener acceso*, *Abrir primer problema*— nunca *Aceptar*,
*Continuar* ni *Empezar*. La pista nombra el error conceptual y **nunca contiene la operación**:
*«Aforar ≠ diluir. El volumen final es 250 mL, no 250 mL más el alcohol que midas.»*
Toda falla se escribe en tres partes y en ese orden: **qué pasó, qué estoy haciendo yo, qué
puedes hacer tú**; si la tercera no existe, se omite en vez de inventarse. Nunca se culpa al
otro lado y nunca un código técnico como mensaje.

**Cuando el modelo no sabe.** Se dice: *«No tengo la densidad de ese excipiente. Dime el valor
de tu monografía y lo calculo.»* Nunca *«como modelo de lenguaje…»*, nunca una disculpa, y
nunca una cifra sin respaldo: un número tentativo en salud es peor que ninguno.

**Números.** Dos decimales sin excepción, cifras tabulares, la unidad pegada a 3px en apagado
(250.00 mL, 0.79 g/mL, 480.00 MXN). Coma para los miles, punto para los decimales. Se redondea
al final, medio hacia arriba. Ordinales escritos 1.er, 2.º, 6.º. Fechas cortas en interfaz
(*3 ago 2026*), largas en documentos, y veinticuatro horas siempre.

**Frases del sistema** (úsalas literales cuando encajen): *Los cálculos los hace el motor, no
el modelo* · *Menos color, más luz* · *Aforar ≠ diluir* · *Acceso por ventana, no por mes* ·
*Tu forma de equivocarte* · *Tu recipiente está vacío.*

---

## Fundamentos visuales

**El principio.** *La interfaz desaparece; el contenido es lo único; la atmósfera lleva la
emoción.* El cromo es un filo y una sombra que no sabrías nombrar. Si un elemento se puede
quitar sin perder sentido, se quita. Sin destellos, sin clichés de startup, sin estética
genérica de IA, sin neón, sin cyberpunk: la calma clínica se lee como competencia.

**Color: seis neutros y tres señales.** La base son seis grises suaves de tendencia fría —nada
de beige, sepia, café ni olivo—: tinta `#0E1113`, papel `#FFFFFF`, superficie `#F6F7F8`,
superficie elevada `#FBFCFC`, borde `#E8EBEC` y apagado `#6B7479`. Encima, tres acentos que
**solo señalan**: azul clínico `#2E5FD0` (enlaces, foco, activo, primera serie), menta biológica
`#2E8A72` (verificado, en rango) y lavanda neural `#6155C4` (lo que el modelo infirió). La
terracota `#7A4A32` marca lo que exige atención — **el rojo no existe en el sistema**, porque el
contexto es educativo.

El acento nunca es un relleno grande: vive en un punto de estado con su palabra, un subrayado
de 2px, o un fondo teñido al 5–8% con el texto en el paso 900. Prohibido: un botón de color,
una barra o un encabezado relleno; acento sobre acento; y el color como único portador del
sentido — cada estado junta **un punto y una palabra**.

**La identidad es una biblioteca de luz.** En lugar de colores de marca hay **once atmósferas
con nombre**: Aurora (portada), Pulse (monitoreo), Neuron (el modelo), Clinical (por defecto en
producto), Diffusion (bienvenida y tránsito), Mist (vacío y carga), Signal (notificaciones),
Cell (laboratorio), Oxygen (aire entre secciones), Flow (movimiento) y **Dusk** (recordatorios y
avisos con hora — la única rosa del conjunto, y solo fuera del ciclo de práctica). Toda atmósfera
se construye igual: un dominante al 80–90%, un secundario al 10–20% y de tres a cinco superficies
encimadas con desenfoque de 140–240px. Brillo alto, saturación media, superficies orgánicas muy
grandes, sin manchas ni círculos ni punto focal, sin grano ni ruido ni textura. **Una por
superficie, nunca dos en el mismo cuadro.** Va detrás del contenido, se apaga antes de tocar
cualquier orilla y **nunca lleva texto encima**.

**Fondos.** El producto es papel plano: sin atmósfera, sin textura, sin degradado. La luz vive
en marketing y campaña, y ahí solo en la mitad superior de la pieza, a 42–56px de desenfoque.
No hay fotografía ni ilustración decorativa en ninguna parte; la única «ilustración» es el
símbolo a nivel. Si hace falta una fotografía sigue la misma luz: lateral difusa de ventana
grande, gradación desaturada de bajo contraste, poca profundidad y espacio negativo generoso.
Prohibido: ilustración de banco, mascotas 3D, escenas isométricas, texto quemado, viñeteo, HDR.

**Materiales, no efectos.** Siete: **Vidrio** (52–60% de opacidad, desenfoque 28 + saturación
140%, filo interior arriba — solo encabezados fijos y paletas), **Bruma** (opaco, hundido, sin
sombra — pozos y esqueletos), **Luz** (degradado de 4–8% que implica una fuente), **Profundidad**
(cuatro niveles por escala y desenfoque, nunca por oscuridad), **Líquido** (atmósfera contenida
en una forma, dos florecimientos, 34px de desenfoque mínimo), **Resplandor** (el único que usa
un acento a plena fuerza, y en una sombra) y **Aire** (se especifica, no sobra).

**Tipografía.** Una sola familia: **Suisse Intl** (Swiss Typefaces), con Helvetica Neue e Inter de respaldo declarado. El contraste
viene de la escala, el peso y el aire, nunca de una segunda tipografía. **Display en peso 400**
con interletra de −2.2% a −2.6%; título en 500 a −1.6%; cuerpo en 400 a −0.6% con interlínea 1.62.
Las cifras grandes se quedan en 300, un paso por debajo del titular, para que un dato nunca
compita con el encabezado que tiene al lado. Cada paso de la escala es al menos 1.4× el anterior
y dos tamaños contiguos nunca se usan juntos. Cifras tabulares en todo valor. El cuerpo es el
único estilo que **crece** al bajar de ancho: 15 en escritorio, 16 en móvil.

> **Cambio de V3.5 a V3.6.** La familia pasa de **SF Pro a Suisse Intl**. Suisse no tiene el
> ajuste óptico de SF Pro —no cierra su interletra al crecer—, así que toda la escala de tracking
> se abre unas cuatro milésimas. Los tamaños, pesos e interlíneas no cambian. Faltan los binarios
> con licencia en `assets/fonts/`; mientras tanto resuelve a Helvetica Neue o Inter.
>
> **Cambio de V3.4 a V3.5.** El display era peso 200 con −4.2%. A 88px se perdía y el titular no
> sostenía la pantalla; a 26px dentro de una card desaparecía del todo. Pasa a **400** con la
> interletra abierta en proporción. Es un cambio de token tipográfico, así que **obliga a versión
> menor** y a revisar toda pantalla con display. En la misma versión entra **Dusk**, la undécima
> atmósfera, que hasta ahora vivía como degradado suelto en los recordatorios de práctica.

**Bordes y filos.** El relleno sustituye al contorno: una fila, un campo o un chip se separan
por su relleno gris, no por una línea. El filo de 1px queda para el borde de la card y los
separadores de fila. El anillo de foco es **uno solo en todo el sistema**: filo de 1px en azul
300 más halo de 3px en azul al 9%, 4px en total, con `box-shadow` y nunca con `outline`, sin
cambiar el tamaño del elemento.

**Sombras.** Casi no hay. Cinco niveles —filo, `0 2px 12px` al 3%, `0 8px 28px` al 4%,
`0 24px 60px` al 5% y `0 40px 96px` al 7%—. El desenfoque siempre es al menos 3× el
desplazamiento y la opacidad **nunca pasa de 7%**. Atmosférica, nunca caída. El nivel 4 es un
modal y solo hay uno en pantalla. Sin biseles, sin sombras interiores, sin resplandores de color.

**Radios.** 8 en chips y filas de menú, 18 en filas densas, 22 en popovers y navegación, 26 en
card —el máximo, nada la rebasa—, 28 en campos y 999 en píldoras. **La forma separa lo que se
escribe de lo que se pulsa**: campo = recuadro de 28, botón = píldora. Los radios anidados se
diferencian por el padding, para que las curvas queden concéntricas.

**Cards.** Radio 26, padding 28, fondo papel o superficie elevada, filo de 1px y sin sombra
perceptible. Un solo nivel de contenedor por card y como mucho una atmósfera, siempre en la
mitad superior.

**Espacio.** Base 4, diez pasos (4 · 8 · 12 · 20 · 32 · 44 · 56 · 72 · 96 · 120); por encima de
20 cada paso crece cerca de un tercio. Columna al tope de 1120px con canaletas de 40 (24 en
compacto) y medida de lectura al tope de 58ch pase lo que pase. Ritmo vertical: 120 entre
capítulos, 44 al primer elemento, 20 entre hermanos, 96 antes de un pie. Aquí la densidad no es
una virtud.

**Layout.** Doce columnas en escritorio, seis en tableta, cuatro en teléfono. Cuatro anchos
—1440, 1120, 768, 375— y **el mismo orden de contenido en los cuatro**. El único elemento fijo
del producto es la barra inferior de 56px en móvil. Objetivo táctil de 44 × 44 como mínimo
absoluto, aunque el glifo mida 20, y 8px entre objetivos contiguos.

**Movimiento.** Una sola curva, `cubic-bezier(.2,.6,.2,1)`: arranca rápido y asienta despacio,
como un líquido que encuentra su nivel. Cinco duraciones: 160ms presión, 180ms hover, 220ms
entrada, 240ms profundidad, 20s o más lento para la atmósfera. Seis propiedades permitidas
—opacidad, desenfoque, escala, resorte, paralaje y profundidad—: **nada se desliza, nada rebota,
nada gira**. Lo que llega del modelo entra con desenfoque de 8px a 0, por párrafo y no por
carácter: se resuelve, no aterriza. El esqueleto de carga es **estático**: sin brillo y sin
pulso. `prefers-reduced-motion` quita toda transición y congela las atmósferas en su primer
cuadro, con el layout idéntico.

**Hover y presión.** El hover cambia la superficie, nunca el tamaño: la primaria pasa de tinta
a `#25292B`, la secundaria endurece su filo de `#E8EBEC` a `#D6DBDE`, la de texto pasa de azul
600 a azul 900. La presión escala a `.98` **sin cambiar color**. Deshabilitado es 38% de
opacidad y nada más — ni color distinto ni tachado — con la razón escrita en la misma línea.

**Transparencia y desenfoque.** El desenfoque construye atmósferas (140–240px), arte de card
(42–56px) y el vidrio del modo nocturno (24px). No hay vidrio esmerilado en claro fuera de
encabezados fijos, ni barras translúcidas, ni sombras difusas de color.

**Nocturno.** Dos alcances: **flotante** —controles de vidrio sobre tinta, el que se usa por
defecto— y **completo**, con los mismos nombres de token y otros valores bajo
`data-modo="nocturno"`. La tinta nunca es blanco puro (`#ECEFF1`, 16.4:1). Los acentos suben un
paso (azul `#8CAAE8`, lavanda `#A29AE0`, menta `#84C3B0`). Las sombras no existen: la elevación
se dice con una superficie más clara. El filo de luz —1px arriba, blanco al 12–14%— es lo único
que da grosor a la píldora.

**Accesibilidad.** Tinta sobre papel 18.9:1 (AAA), apagado sobre papel 5.2:1 (AA), azul clínico
6.1:1 (AA). Las atmósferas son decorativas: `aria-hidden` y sin texto alternativo. El símbolo a
nivel sí se anuncia («progreso del bloque, 65 de 100», no «logotipo»). Los números se leen con
su unidad dentro del mismo elemento. El texto aguanta 200% de zoom sin desplazamiento
horizontal.

---

## Iconografía

**No hay librería externa, ni fuente de iconos importada.** Los trece glifos del producto están
dibujados a mano con la misma receta —**viewBox 24, sin relleno, trazo de 1.35, remates y
uniones redondos, `currentColor`**— y se entregan como sprite en
`assets/icons/sai-iconos-v3.svg` y como componente en `components/core/Icon.jsx`. Los dos se
mantienen en sync.

El set: `nivel`, `matraz`, `pipeta`, `jeringa`, `balanza`, `cinetica`, `vidaMedia`,
`diagnostico`, `correcto`, `revisar`, `progreso`, `reporte`, `flecha`. **Jeringa, balanza y
pipeta se redibujaron en V3** — el trazo original leía como clavo, llave y objeto sin
identificar. Las tres versiones corregidas ya están bajadas al sprite y al componente; la nota
pendiente del capítulo de iconografía queda cerrada.

**Tamaños:** 26 en botón de icono de 56 · 23 en círculo neutro de 58–60 y fichas de especimen ·
20 en botón de 40 y navegación · 18 inline en botón, campo y estado. El icono de estado toma el
color de su orilla (menta en correcto, terracota en revisar, azul clínico en foco), nunca el
color del texto. En nocturno, blanco al 92% para el activo y al 44% para el resto.

**El símbolo de marca no es un icono.** Es un recipiente visto de frente con líquido a nivel y
menisco cóncavo, y ocupa el punto de «s.ai». Se usa como isotipo, como reporte de progreso y
como única ilustración de los estados vacíos. Niveles: vacío · 25 · 50 · **65 (nivel de marca)**
· 75 · 100. El menisco se dibuja ondulado a partir de 40px y plano por debajo. Mínimo 14px,
resguardo de un diámetro, monocromo siempre. Nunca directo sobre una atmósfera: va dentro de un
disco de papel.

**Emoji: no.** Ni en producto ni en material educativo; uno como máximo en un sorteo de
campaña. Prohibidos también los focos, cohetes y cerebros: el vocabulario es de botica, no de
startup. Los únicos caracteres unicode con carga semántica son `≠` (*aforar ≠ diluir*), `·`
como separador, `→` en prosa y `≈` para lo inferido; los subíndices químicos van en unicode
(CaCl₂). Si falta un glifo **se dibuja a trazo 1.35 en caja 24 y se suma al set** — no se
importa otra librería.

---

## Reconstrucciones y supuestos

Márcalos si el cliente puede confirmarlos:

1. **Las diez atmósferas se entregan como PNG de 2560 × 1440 a 16 bits** según el capítulo de
   entrega; aquí están **compuestas en código** en `components/core/Atmosphere.jsx`, con las
   recetas de capa —posición, ángulo, desenfoque y opacidad— leídas de las fichas del propio
   documento. Cuando existan los PNG, sustitúyelos ahí.
2. **Sin alias de token.** La fuente lo prohíbe explícitamente («un valor, un nombre; nada de
   `--primary` apuntando a `--sai-color-tinta`»), así que `tokens/` no declara aliases
   semánticos aunque sea la práctica habitual.
3. **Tres tokens nuevos** que la fuente usa como literal pero no nombra en su tabla:
   `--sai-color-relleno` (`#F4F5F6`, el relleno de control y fila), `--sai-color-filo-fila`
   (`#F1F3F4`) y `--sai-radio-fila` (14px). Entrarían como versión menor.
4. **Suisse Intl sustituye a SF Pro** (V3.6). Los binarios con licencia aún no se entregan:
   `tokens/fonts.css` ya declara los cinco cortes esperados en `assets/fonts/SuisseIntl-*.woff2`
   y el respaldo resuelve a Helvetica Neue y luego a Inter hasta que lleguen.
5. **No hay archivo de logotipo.** El símbolo, el lockup y el isotipo se generan en código desde
   `components/brand/`; las geometrías vienen de la compilación V2 del cliente, que V3 conserva
   sin cambios.
6. **Las escalas 050–900 de menta y lavanda** se toman de `sai-tokens-v3.css`; el documento solo
   muestra cinco escalones por acento y coinciden.
