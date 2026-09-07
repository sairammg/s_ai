# Informe · Fase 5 — Limpieza y entrega

Rama `diseno/fase-0`. **Fase terminada. Proyecto terminado**, salvo la deuda
que queda nombrada al final.

---

## 1 · `alias.css` ya no existe

Era el archivo que sostenía la compatibilidad desde la Fase 1: los nombres de
v3.6 apuntando a los nuevos, con la promesa de borrarlo «cuando `grep` confirme
cero usos». Empezó con **55 tokens** y todavía tenía 39 vivos.

Se migraron **429 referencias en 62 archivos**, en dos tandas y por una razón:

**Primera tanda — renombrados puros, cero cambio visual.** Las cinco familias
pasan de decir el COLOR a decir el OFICIO (`azul`→`senal`, `menta`→`verificado`,
`lavanda`→`inferido`, `terracota`→`atencion`, `fuego`→`accion`), los radios, y
**los cinco pasos de espaciado cuyo valor coincide exacto** en las dos escalas
(4, 8, 12, 32, 96).

**Segunda tanda — los cuatro que no coinciden.** 20→24, 44→48, 56→48 y 72→64.
Ahí sí hay cambio, y sube en tres de los cuatro: más aire, que es la dirección
aprobada.

### El sitio que no había mirado

El CSS construido seguía teniendo **52 referencias viejas** aunque el código
fuente estuviera limpio. Estaban en `tailwind.config.ts`, que mapea sus
utilidades a los tokens — un archivo que llevaba cinco fases sin tocarse porque
Tailwind apenas se usa.

Migrado también. **Ahora el build tiene 0.**

Tailwind gana además el vocabulario bueno (`senal`, `verificado`, `inferido`,
`atencion`, `accion`), y las cuatro familias con nombre de color quedan
marcadas: sus valores ya apuntan a los tokens nuevos, así que no hay dos
verdades. Solo siguen vivas porque las usan 23 clases de `components/ui/`.

---

## 2 · Código muerto

| Qué | Antes | Ahora |
|---|---|---|
| Componentes del paquete | 40 | **22** |
| Clases CSS `sai-*` sin usar | 3 de 445 | **0** |
| `SuisseIntl-Bold.ttf` | 184 KB servidos | **borrado** |

Los 18 componentes borrados no aparecían en ninguna pantalla — comprobado uno
por uno, **incluyendo los que solo se usan dentro del propio paquete**:
`Atmosphere` no está en la lista porque lo monta `Card`.

De las 445 clases declaradas solo 3 estaban sin usar, lo que dice bastante del
estado del CSS. Dos se borraron; **la tercera resultó ser una mención dentro de
un comentario** que explica por qué ese selector ya no cuelga de ahí. Eso es
documentación, no código muerto.

---

## 3 · El kit se queda, pero con candado

`/diseno/preview` **estaba abierta a cualquiera**. No filtra nada del banco —usa
datos falsos— pero es una página interna, enlazable e indexable, que enseña la
pinta de la app a quien no ha pagado.

Ahora pasa por el mismo candado de sesión que `/app`, en un `layout` para que
cubra cualquier ruta que se cuelgue de ahí más adelante.

Se conserva porque vale más viva que borrada: es el único sitio donde se ven
todos los componentes base juntos, con sus estados, sin tener que llegar a la
pantalla que casualmente usa cada uno.

---

## 4 · La documentación

- **`CLAUDE.md`** gana la sección **«Reglas de UI»**: diez reglas, cada una con
  el número medido de lo que se rompió. Es lo que impide que esto se deshaga en
  la siguiente sesión.
- Sus secciones **2, 2b, 2c y 3** describían el sistema de v3.6, que ya no
  existe. Reescritas.
- La regla **«nunca edites `components/sai/`»** se retira, explicando por qué:
  la vía de recopiar el paquete llevaba tiempo cerrada y mantenerla obligaba a
  conservar los tres defectos que estaban rompiendo la app.
- La sección **«EL DOMINIO PRINCIPAL NO SIRVE ESTE REPO»** se corrige: ya no es
  cierto, y se comprobó con su propia receta.
- **`docs/diseno/README.md`** es el índice vivo: por dónde empezar, cómo está
  montado, cómo se verifica y qué deuda queda.

---

## Estado final del proyecto

### Los criterios de terminado del encargo

| Criterio | Estado |
|---|---|
| Cero `style=` inline con valores literales | ✅ solo variables CSS |
| Cero etiquetas `<style>` en el cuerpo | ✅ 0 en la app · quedan 2 en `components/inicio/` |
| Un solo sitio de tokens, sin duplicados, documentado | ✅ `sistema/`, 89 tokens |
| Todas las secciones con los mismos componentes y titular | ✅ las 8 |
| Ningún texto por debajo de 12 px | ✅ 5 tamaños en toda la app |
| Contraste AA en toda la app | ✅ axe 0 violaciones |
| Controles ≥ 44 px | ✅ 0 por debajo |
| Foco visible | ✅ `outline`, ≥3:1 en las 5 superficies |
| Navegación por teclado completa | ✅ |
| URL propia por sección y botón atrás | ✅ `/app/temario`… |
| Sin desbordes a 390/768/1024/1440 | ✅ |
| Rueda, pila, radar, gauge y tutor sin defectos | ✅ |
| `docs/diseno/` explica el sistema | ✅ |

### Los números, de principio a fin

| | Fase 0 | Ahora |
|---|---|---|
| Sistemas de diseño apilados | 3 | **1** |
| Veces que se declara `--sai-color-tinta` | 6 | **2** (día y noche) |
| Etiquetas `<style>` en el cuerpo | 30 | **0 en la app · 2 en la portada** |
| Valores literales de diseño en línea | 59 | **0** |
| Tamaños de letra distintos | 6, con decimales | **5** |
| Nodos de texto bajo 12 px | 20–33 por zona | **0** |
| Controles bajo 44 px | 49–55 por zona | **0** |
| Zonas sin `h1` | 3 de 8 | **0** |
| Familias de acento reales | 2 de 5 | **5 de 5** |
| Violaciones de axe | sin medir | **0** |
| Componentes del paquete | 40 | **22** |
| Fuentes servidas | 282 KB | **98 KB** |
| Errores de ESLint | 12 (y sin configurar) | **0** |

### Bugs de verdad encontrados por el camino

No eran de estilo, y ninguno estaba en el diagnóstico inicial:

1. **Tres hooks llamados condicionalmente** —`guia.tsx`, `muro.tsx` y
   `DomainMap.jsx`— que provocan «Rendered more hooks than during the previous
   render» y desmontan el árbol. Uno de ellos en el muro de pago.
2. **Cinco pantallas que mentían al fallar la red**, diciendo «este tema no
   tiene contenido» cuando lo que había caído era el wifi. `contrarreloj`
   llegaba a arrancar una partida de noventa segundos sin preguntas.
3. **El anillo de foco no se veía en la mitad de los botones**, por una regla
   con `:where()` que perdía contra cualquier componente con sombra propia.
4. **13 barras de progreso sin nombre accesible.**
5. **La barra superior se encabalgaba** entre 640 y 960 px.
6. **El marcador del gauge** no se animaba con el arco, y sus marcas «de cada
   25 %» caían en 0, 24, 48, 72 y 96.

---

## La deuda, con nombre y motivo

**1 · El calendario son dos componentes.** `agenda.tsx` (957 líneas) y
`mes.tsx`. El encargo pedía unificarlos con variante compacta. No se hizo
porque toca la lógica de racha y de días —qué cuenta como día practicado, cómo
se cierra una racha, qué hace el histórico importado con `dia` nulo—, y eso es
lógica de negocio. El problema que el diagnóstico señalaba —el calendario
duplicado— sí está resuelto.

> **CERRADA, y no como se esperaba.** `agenda.tsx` y `mes.tsx` ya no existen:
> Sairam pidió «borra calendario, temario, panel y barra» y la zona se fue
> entera. Nunca hubo que unificar los dos componentes ni tocar la lógica de
> racha. Se anota aquí porque el `README.md` siguió listando esta deuda como
> viva mucho después de que dejara de serlo, y una deuda fantasma cuesta
> tiempo cada vez que alguien la lee.

**2 · `components/ui/` y `lienzo.css` siguen con el sistema anterior.** Solo los
monta `/entrar`, que estaba fuera del alcance. Ahí viven **28 de los 55**
`!important` que quedan, enganchados a selectores tan frágiles como
`button[class*="bg-[image"]`. Migrar el login es el siguiente trabajo natural.

> **CERRADA.** Se hizo justo después; está en [`entrar.md`](entrar.md). Dos
> correcciones a lo de arriba, comprobadas al mirar el código: los `!important`
> del repo eran **43 declaraciones reales**, no 55 —la cifra vieja contaba
> también las menciones dentro de comentarios—, y de ésas `lienzo.css` tenía
> las 28 que sí decía. Quedan 15.

**3 · axe no está en CI.** Se corrió a mano en las ocho zonas sirviendo
`axe-core` desde el propio dominio. Automatizarlo necesita sembrar una sesión
en un navegador sin cabeza, que es la única pieza que quedó pendiente.

**4 · El muro de pago no se ejercitó desde la interfaz.** Su botón solo aparece
con el saldo de explicaciones en cero. El arreglo del hook está verificado por
compilador, linter y por el caso idéntico de `guia.tsx`, que sí se abrió y
cerró — pero conviene abrirlo una vez con una cuenta sin saldo antes de
desplegar.
