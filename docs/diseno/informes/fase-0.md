# Informe · Fase 0 — Reconocimiento y propuesta de dirección

1 de septiembre de 2026 · `main @ ab43321` · sin tocar ninguna pantalla de producción.

---

## Qué cambió

Ningún archivo de producción. Todo lo nuevo es documentación y una ruta aislada.

| Archivo | Qué es |
|---|---|
| `docs/diseno/00-arquitectura-actual.md` | Mapa del repo: cadena de estilos, componentes, navegación, medición y riesgo por zona |
| `docs/diseno/01-direccion.md` | Tres direcciones visuales con paletas, ratios calculados y escalas |
| `docs/diseno/02-diagnostico.md` | Diagnóstico priorizado en roto / inconsistente / mejorable, más lo que del encargo no se confirmó |
| `docs/diseno/capturas/antes/` | 8 capturas de producción, con sesión real |
| `docs/diseno/capturas/prototipo/` | 4 capturas del prototipo |
| `app/diseno/preview/page.tsx` | Prototipo aislado: pantalla de Temario + kit, con datos falsos |
| `app/diseno/preview/preview.css` | Los tokens de la dirección B, colgados de `.dp` |

**La ruta es `/diseno/preview`, no `_diseno/preview`.** En el App Router una
carpeta que empieza por guion bajo es privada y no genera ruta: `_diseno` nunca
se habría podido abrir.

## Capturas

**Antes** (producción, sesión real)

- [`temario-1440.jpg`](../capturas/antes/temario-1440.jpg) · [`temario-1440-pila-rota.jpg`](../capturas/antes/temario-1440-pila-rota.jpg) — cuatro títulos superpuestos
- [`progreso-1440.jpg`](../capturas/antes/progreso-1440.jpg) · [`progreso-radar-1440.jpg`](../capturas/antes/progreso-radar-1440.jpg)
- [`tutor-1440.jpg`](../capturas/antes/tutor-1440.jpg) — el bloque fantasma
- [`temario-390.jpg`](../capturas/antes/temario-390.jpg) · [`tutor-390.jpg`](../capturas/antes/tutor-390.jpg) · [`progreso-390.jpg`](../capturas/antes/progreso-390.jpg)

**Prototipo**

- [`temario-1440.jpg`](../capturas/prototipo/temario-1440.jpg)
- [`temario-390-y-1024.jpg`](../capturas/prototipo/temario-390-y-1024.jpg)
- [`kit-color-tipografia.jpg`](../capturas/prototipo/kit-color-tipografia.jpg) · [`kit-componentes.jpg`](../capturas/prototipo/kit-componentes.jpg)

## Verificación

| Comprobación | Resultado |
|---|---|
| `tsc --noEmit` | **Pasa**, sin errores |
| `npm run build` | **Pasa**. `/diseno/preview` sale estático, 181 B / 87.4 kB de primera carga |
| `npm run lint` | **No se pudo ejecutar**: ESLint nunca se configuró en el repo y el comando abre el asistente de instalación. Queda como tarea de la Fase 1 |
| axe | **No se corrió.** Playwright no está instalado y `/app` exige sesión de servidor, así que un navegador headless no llega. En su lugar se midió a mano, dentro del navegador con sesión: contraste calculado nodo a nodo, tamaños de fuente, objetivos táctiles, encabezados y desbordes, en las 8 zonas y a 390 px |
| Desborde horizontal a 390 px | **Ninguno**, en ninguna de las 8 zonas |
| Contraste | **Un solo fallo real** en toda la app: "Guardar contraseña", 4.42:1 |

*Cómo se midió móvil:* Chrome en macOS no deja encoger la ventana por debajo de
~1400 px, así que se cargó `/app` en un iframe del mismo origen a 390 px. Las
media queries se evalúan contra el iframe, así que el render es el real.

## Decisiones de diseño

**Absorber `components/sai/` y romper la regla del `CLAUDE.md`.** La regla
existía para poder recopiar el paquete cuando saliera la V3.7. Esa vía ya está
cerrada: `ajustes.css` lo parchea con 909 líneas y dos re-skins encima. Mantener
la prohibición obliga a conservar `style=` en línea, hover en estado de React y
tamaños decimales — es decir, tres de los criterios de terminado.

**Borrar SOAN y ZUNO en vez de apilar una cuarta capa.** Cualquier dirección
aplicada encima añade una séptima definición de `--sai-color-tinta`. La
dirección B se implementa reescribiendo la capa de tokens, no sobrescribiéndola.

**Conservar la lima solo como relleno, y darle una familia verde detrás.** La
lima da 1.25:1 sobre blanco: no puede ser trazo ni texto, y fingir lo contrario
es lo que dejó al sistema sin acento utilizable. Rellena el CTA (tinta encima,
14.20) y el resto del trabajo lo hace una familia verde medida.

**Tres tonos de texto, no cuatro.** Con cuatro grises la jerarquía se negocia en
cada pantalla, y hoy se nota: el apagado se usa más que la tinta. Con tres, la
regla se puede enunciar y cumplir.

**El cuerpo sube de 13 a 16 px.** Es el cambio que más mueve la sensación de "app
profesional" y el que resuelve de golpe los 20–33 nodos por zona bajo 12 px.

**Suisse Intl se queda.** Licenciada, self-hosted y en el registro correcto.
Cambiarla costaría licencia, peso y cobertura de español a cambio de nada.

## Qué encontré en mi propio prototipo

A 390 px la primera versión rompía: el rótulo de materia se recortaba a media
palabra y la fila de tema caía a tres renglones con la ficha de peso partida en
dos. Corregido antes de capturar — el rótulo sale de la barra (el segmentado ya
dice la materia) y la fila se apila. Lo anoto porque es la prueba de que
"mobile-first" hay que verificarlo, no declararlo.

## Pendiente y propuesta para la Fase 1

1. Configurar ESLint (nunca lo estuvo) y añadir Playwright + `@axe-core/playwright`
   como dependencias de desarrollo, con un sembrado de sesión para que el
   headless pueda entrar a `/app`.
2. Reescribir la capa de tokens según la dirección aprobada, con alias
   temporales de los viejos hacia los nuevos.
3. Borrar `soan.css` y `zuno.css`.
4. Definir los estilos de tipografía como clases y fijar los tres breakpoints.
5. Elegir arquitectura de estilos: **CSS Modules por componente + tokens
   globales**. Es lo que permite eliminar las 30 etiquetas `<style>` sin inventar
   un `!important` nuevo, y no añade dependencia alguna.
6. Generar el `.woff2` del corte Bold.

**Fase 1 no debe verse mejor que hoy. Debe verse igual.** Es cimentación: si
algo cambia de aspecto en esa fase, es un error, no un avance.
