# Arquitectura de estilos · la decisión

## Lo elegido: CSS global en capas, con `@layer`

No CSS Modules. La recomendación del encargo era CSS Modules por componente, y
la descarto por una razón concreta:

**La app usa nombres de clase globales `sai-*` en 46 archivos de pantalla y en
los 40 del paquete.** CSS Modules hashea los nombres, así que migrar obligaría a
renombrar cada `className` de la app a la vez — el cambio grande que no se puede
verificar por partes, y justo lo que este proyecto no puede permitirse.

Lo que sí resuelve el problema real es `@layer`. La deuda no era «los estilos
son globales»: era que **nadie sabía quién ganaba**. Ese síntoma tiene nombre y
está medido: 41 `!important` y una escalera de especificidad donde `ajustes.css`
usaba `:root:root` para ganarle al paquete y `zuno.css` usaba `:root:root:root`
para ganarle a `ajustes.css`. Con capas, el orden lo decide la capa y no la
especificidad, y esa escalera deja de existir.

### El orden

```css
@layer reset, tokens, base, componentes, pantallas, utilidades;
```

| Capa | Qué va | Quién la escribe |
|---|---|---|
| `reset` | El `preflight` de Tailwind y `box-sizing` | Nadie la toca |
| `tokens` | `sistema/tokens.css`, `nocturno.css`, `alias.css` | Solo la Fase 1 y la 5 |
| `base` | Elementos desnudos: `body`, `a`, foco | Rara vez |
| `componentes` | Un archivo por componente compartido | Fase 2 |
| `pantallas` | Un archivo por zona | Fase 3 |
| `utilidades` | `.sai-tinta`, `.sai-tenue`, y poco más | Rara vez |

Una regla de `pantallas` gana a una de `componentes` **sin importar la
especificidad**, así que una pantalla puede ajustar un componente sin
`!important` y sin inventarse un selector más largo. Ése era el único trabajo
que hacían los 41 `!important`.

### Dónde vive cada cosa

> **Estado:** la capa de tokens ya vive así. Las capas `componentes` y
> `pantallas` —y con ellas la declaración `@layer` en `global.css`— entran en
> las fases 2 y 3, cuando haya archivos que meter dentro. Declarar el orden de
> capas hoy, con todo el CSS todavía fuera de ellas, no haría nada: lo que no
> está en una capa gana a lo que sí, así que el `@layer` vacío sería
> decorativo. Se pone cuando sirve.

```
app/estilos/
  global.css              el punto de entrada: declarará las capas y el orden
  sistema/                LA CAPA DE TOKENS
    tokens.css            los valores. Un valor, un nombre, un sitio
    nocturno.css          los mismos nombres, de noche
    alias.css             los nombres de v3.6 (se borra en Fase 5)
    tipografia.css        .sai-display / .sai-cuerpo / .sai-eyebrow…
  componentes/            un archivo por componente compartido (Fase 2)
  pantallas/              un archivo por zona (Fase 3)
  ajustes.css             LO QUE QUEDA POR REPARTIR — se vacía en las fases 2 y 3
  lienzo.css              solo /entrar. Fuera del alcance de este rediseño
```

## Las reglas

1. **Nada de `style=` con valores literales.** Solo variables CSS, y solo para
   lo realmente dinámico:
   `style={{ "--dominio": 0.58 }}`, nunca `style={{ height: 4 }}`.
2. **Nada de `<style>` en el cuerpo.** El CSS de un componente va en su archivo
   de la capa `componentes`.
3. **Nada de `!important`.** Si crees que lo necesitas, tu regla está en la capa
   equivocada.
4. **Ningún valor mágico.** Todo color, tamaño, espacio, radio, sombra y
   duración sale de un token. Si falta, se propone el token, no el número.
5. **Nombres en español**, coherentes con lo que ya hay.

---

## Lo que NO se hizo en la Fase 1, y por qué

**Las 30 etiquetas `<style>` siguen en su sitio.**

Están medidas y la migración es mecánica: 25 archivos, 123 KB de CSS en
constantes de plantilla, y **cero interpolación** — comprobado, ninguna
inyecta un valor de JavaScript. Mover cada constante a un archivo de la capa
`componentes` no cambiaría un píxel.

No se hizo porque **no puedo verificarlo**. `/app` exige sesión de servidor, mi
dev local no la tiene, y mover 25 archivos de pantalla sin poder mirar el
resultado es exactamente lo que este proyecto lleva tres re-skins haciendo.
«Es mecánico» no es lo mismo que «está verificado».

Hay además una razón de orden: al mover esas hojas cambia su posición en la
cascada. Hoy cada una se inyecta al montar el componente, o sea que el orden
entre ellas depende de en qué pantalla entró el alumno primero. Fijarlo es una
mejora, pero es un cambio de comportamiento y quiero verlo antes de firmarlo.

**Para desbloquearlo hace falta una sesión local.** Es un minuto de Sairam:
abrir `http://localhost:3002/entrar` y entrar con su código. A partir de ahí
Chrome guarda la cookie de localhost y las fases 2 y 3 se pueden capturar
antes/después de verdad, en local, sin tocar producción.
