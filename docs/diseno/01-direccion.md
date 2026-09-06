# Direcciones visuales · Fase 0

Tres propuestas dentro de los guardarraíles. Todos los ratios de contraste de
este documento están **calculados**, no estimados (WCAG 2.1 relativa, sRGB).
Si mueves un valor, recalcula su número: un ratio escrito a mano envejece sin
avisar — es la disciplina que ya pide `sai/color.css` y aquí se mantiene.

**Recomendación: dirección B · Clínica.** El razonamiento está al final.

---

## Lo que las tres comparten

Son los guardarraíles convertidos en reglas, y no se negocian por dirección:

1. **Una sola familia de acento**, completa (050 → 900), con estados y con un
   corte que aguanta texto y otro que aguanta trazo.
2. **Tres tonos de texto, no cuatro.** Hoy hay `tinta`, `texto-medio`, `apagado`
   y `apagado-claro`, y la mitad de la app se escribe con los dos últimos. Con
   tres tonos la jerarquía se puede leer; con cuatro se negocia en cada
   pantalla. Se elimina uno.
3. **Nada legible por debajo de 12 px**, eyebrows incluidos.
4. **Jerarquía por tamaño y peso antes que por color.** El color solo señala
   estado; el tamaño dice qué importa.
5. **El color va en filos, trazos y texto — no en rellenos**, salvo la única
   acción principal de la pantalla. Es la regla 3 del `CLAUDE.md` y se conserva.
6. **Suisse Intl se queda.** Ya está licenciada, self-hosted y cargada en cuatro
   cortes; es una grotesca suiza neutra, exactamente el registro que pide un
   "aire Apple". Cambiarla costaría licencia, peso y cobertura de español a
   cambio de nada. *Única deuda a saldar: el corte Bold solo existe en `.ttf`
   — falta su `.woff2`, que pesa un tercio.*

---

## A · PAPEL — evolución sobria de la identidad actual

Recupera el trabajo cromático de v3.6 que hoy está enterrado bajo SOAN y ZUNO:
lienzo cálido, tinta casi negra, y las familias semánticas reales.

| Rol | Token | Valor | Sobre papel |
|---|---|---|---|
| Papel | `--sai-papel` | `#FDFAF6` | — |
| Superficie | `--sai-superficie` | `#F3EEE7` | — |
| Relleno | `--sai-relleno` | `#EDE5DA` | — |
| Tinta | `--sai-texto` | `#17130F` | **17.76** |
| Texto | `--sai-texto-suave` | `#4A4038` | **9.70** |
| Tenue | `--sai-texto-tenue` | `#5F554B` | **6.99** |
| Acento trazo | `--sai-accion` | `#216F49` | **5.88** |
| Acento texto | `--sai-accion-texto` | `#2E5B44` | **7.49** |

Tinta sobre lima: **14.72**.

**A favor:** es el único trabajo cromático medido que existe en el repo, con
familias que significan algo (menta = verificado, terracota = atención,
lavanda = inferido por el modelo) y ese código sostiene el muro de calidad del
contenido. Recuperarlo es gratis.

**En contra:** el lienzo cálido lee más "editorial de papel" que "web app". El
encargo pide explícitamente aire Apple, y Apple es neutro frío, no crema.

---

## B · CLÍNICA — recomendada

Blanco de verdad, grises neutros fríos, una sola familia verde, y la lima
conservada **solo** como relleno de la acción que avanza. Es v3.6 retemplado al
registro que pide el encargo, no un cuarto re-skin encima.

### Paleta

| Rol | Token | Valor | Uso |
|---|---|---|---|
| Papel | `--sai-papel` | `#FFFFFF` | fondo de tarjeta y hoja |
| Superficie | `--sai-superficie` | `#F4F5F7` | marco de la app, pozos |
| Superficie alta | `--sai-superficie-alta` | `#FAFBFC` | menús, tarjeta sobre tarjeta |
| Relleno | `--sai-relleno` | `#EAEDF1` | relleno de control y fila |
| Filo | `--sai-filo` | `#E9ECF0` | separador de 1 px |
| Borde | `--sai-borde` | `#DCE0E5` | filo de control |
| **Tinta** | `--sai-texto` | `#14181D` | títulos, cifras, lo que importa |
| **Texto** | `--sai-texto-suave` | `#3C444D` | prosa, descripciones |
| **Tenue** | `--sai-texto-tenue` | `#586069` | metadatos y eyebrows, y nada más |
| Acento 050 | `--sai-accion-050` | `#EAF3EC` | relleno lavado |
| Acento 600 | `--sai-accion` | `#3A7350` | trazo, icono, texto |
| Acento 900 | `--sai-accion-fuerte` | `#2A5539` | texto sobre tinte |
| Acción | `--sai-accion-relleno` | `#D2F0A3` | **solo** relleno del CTA |
| Sobre acción | `--sai-accion-texto` | `#14181D` | lo que va encima de la lima |
| Atención | `--sai-atencion` | `#A93F29` | nunca alarma, nunca rojo puro |

### Contraste medido

| | papel | superficie | alta | relleno |
|---|---|---|---|---|
| tinta | 17.82 | 16.34 | 17.20 | 15.18 |
| texto | 9.88 | 9.05 | 9.53 | 8.41 |
| tenue | 6.38 | 5.85 | 6.16 | 5.43 |
| accion (600) | 5.60 | 5.14 | 5.41 | 4.77 |
| accion-fuerte (900) | 8.55 | 7.84 | 8.25 | 7.28 |
| atencion | 6.12 | 5.61 | 5.91 | 5.21 |

**El mínimo de toda la tabla es 4.77.** Todo el texto pasa AA sobre las cuatro
superficies, con margen. El 600 sirve además como trazo (mínimo 3.0) sin
excepción.

Tinta sobre lima: **14.20**. Lima sobre papel: **1.25** — por eso la lima solo
rellena, nunca escribe ni traza. Es la misma restricción de hoy, pero ahora
declarada en el token y con una familia verde de verdad detrás que sí puede
hacer el resto del trabajo.

### Escala tipográfica

Una escala, sin decimales, sin sufijos. Suisse Intl.

| Estilo | Tamaño | Peso | Interlínea | Tracking |
|---|---|---|---|---|
| `.sai-display-l` | 56 | 300 | 1.05 | −0.03em |
| `.sai-display` | 40 | 400 | 1.10 | −0.025em |
| `.sai-titulo` | 24 | 500 | 1.25 | −0.015em |
| `.sai-titulo-s` | 20 | 500 | 1.30 | −0.01em |
| `.sai-cuerpo` | 16 | 400 | 1.50 | 0 |
| `.sai-cuerpo-s` | 14 | 400 | 1.45 | 0 |
| `.sai-eyebrow` | 12 | 500 | 1.20 | +0.08em, versalita |
| `.sai-dato` | 40 | 300 | 1.00 | −0.02em, tabular |

Ocho estilos. **12 px es el suelo**: hoy el tamaño dominante es 13 px y hay
20–33 nodos por zona por debajo de 12. El cuerpo sube de 13 a 16, que es lo que
de verdad cambia la sensación de "app profesional".

### Espaciado, radios, sombras

- **Espaciado**, una escala y sin parches `b`: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96`
- **Radios**, cuatro: `control 12 · tarjeta 20 · hoja 28 · pildora 999`
- **Sombras**, tres y contadas:
  - `sombra-0` — filo interior de 1 px. La tarjeta en reposo. **Es la de por defecto.**
  - `sombra-1` — `0 1px 2px rgba(20,24,29,.06)`. Elemento que se levanta.
  - `sombra-2` — `0 8px 24px -8px rgba(20,24,29,.12)`. Solo lo que flota: menús, hojas, modales.
  - `sombra-foco` — anillo de 3 px del acento al 35 %, siempre visible.

Sin sombras dramáticas, sin glass, sin gradientes. La separación la hace el filo
y el aire, como en A.

- **Breakpoints, tres**: `640 · 960 · 1280`. Hoy hay cinco (480, 640, 720, 900/901, 1024).
- **Motion**: se conservan las curvas y tiempos que ya son token, y
  `prefers-reduced-motion` tal como está.

### Cómo se ve cada pieza

**Riel** — sigue siendo columna de iconos, pero a partir de 1280 px se expande a
72 → 200 px con la etiqueta escrita al lado del icono; por debajo mantiene icono
+ `title` accesible. El destino activo se marca con relleno `accion-050` y tinta,
no con un punto. En móvil sigue siendo barra inferior, pero de **5 destinos**, no
de 8: seis iconos de 48 px en 390 px es lo que hoy hace que la etiqueta del
activo se desborde de su celda.

**Tarjeta** — `papel`, radio 20, `sombra-0`, padding 24 (móvil) / 32 (escritorio).
Una sola regla, sin tarjeta dentro de tarjeta: hoy Progreso anida tres niveles.

**Botón primario** — píldora de 48 (44 en móvil), relleno lima, texto tinta
(14.20), sin sombra. Hover: sube la lima un paso, no cambia de tamaño. Active:
`scale(.98)`. Todo en CSS, no en estado de React.

**Chip** — píldora de 36 mínimo con área táctil de 44 por `::after`, filo
`borde`, texto `texto`. Seleccionado: relleno `accion-050`, filo `accion`, texto
`accion-fuerte` (7.54). El estado no se dice solo con color: también con el peso.

---

## C · TINTA — la más atrevida

Igual que B en estructura, pero invierte el marco: la app corre sobre `#14181D`
y las tarjetas son `#1C2127`. Un solo acento lima que ahora **sí** puede ser
trazo y texto, porque sobre fondo oscuro la lima da 12.6:1.

**A favor:** resuelve de golpe el problema del acento —la lima deja de estar
condenada a rellenar—, es lo que más se parece a estudiar de noche, que es
cuando estos alumnos usan la app, y `nocturno.css` ya existe y funciona.

**En contra:** es una decisión de marca, no de sistema, y va contra el registro
"minimalista, editorial, sobrio, mucho aire" que pediste. Un fondo oscuro se lee
como herramienta técnica, no como material de estudio. **La descarto como
dirección principal, pero es exactamente lo que debe ser el modo nocturno de B.**

---

## Por qué B

1. **Es lo que pediste.** "Aire Apple" es neutro frío, blanco de verdad y
   jerarquía por tamaño. A es cálida y editorial; buena, pero no es eso.
2. **No es un cuarto re-skin.** B se implementa *borrando* SOAN y ZUNO y
   reescribiendo la capa de tokens. Cualquier dirección que se aplique encima de
   la pila existente añade una séptima definición de `--sai-color-tinta`.
3. **Conserva la lima**, que es lo que el alumno reconoce, sin seguir fingiendo
   que es un sistema de color. La lima rellena el CTA y punto; el trabajo de
   trazo y texto lo hace una familia verde real y medida.
4. **Recupera el código semántico** que ZUNO aplanó, sin heredar su lienzo.
5. **El mínimo de contraste de toda la tabla es 4.77**, así que el criterio "AA
   en toda la app" queda resuelto en la capa de tokens y no pantalla por pantalla.
