# El sistema de diseño de s.ai lab

Referencia viva. Si vas a tocar interfaz en este repo, empieza aquí.

> Las diez reglas que no se negocian están en la sección **«Reglas de UI»** del
> `CLAUDE.md`, que es el archivo que se lee al abrir el repo. Esta carpeta es el
> desarrollo: el porqué, los valores y el historial.

---

## Por dónde empezar

| Si quieres… | Lee |
|---|---|
| Saber qué token usar y cuándo | [`03-tokens.md`](03-tokens.md) |
| Entender cómo se estila un componente | [`04-arquitectura-estilos.md`](04-arquitectura-estilos.md) |
| Ver todos los componentes juntos | `/diseno/preview` (con sesión) |
| Saber por qué algo está como está | los informes de fase, abajo |

---

## La dirección

**«Clínica»**, aprobada el 1 de septiembre de 2026. Blanco de verdad, grises
neutros fríos, jerarquía por tamaño y peso antes que por color, y **una sola
familia de acento** con la lima conservada solo como relleno de la acción.

La propuesta completa —con las dos direcciones descartadas y el porqué de la
elegida— está en [`01-direccion.md`](01-direccion.md).

### Lo que la define en cinco líneas

- **Cinco tamaños de letra en toda la app**: 12 · 14 · 16 · 24 · 40. Nada más.
- **Tres tonos de texto**, no cuatro: tinta, medio, tenue.
- **Cinco familias que dicen un oficio**: acción, señal, verificado, inferido,
  atención. Las cinco a L\* 43.7, así que solo el tono las separa.
- **Cuatro radios** y **tres sombras**, y la de por defecto es un filo.
- **Tres breakpoints**: 640 · 960 · 1280.

---

## Cómo está montado

```
app/estilos/
  global.css              punto de entrada y orden de importación
  sistema/                LOS TOKENS — un valor, un nombre, un sitio
    tokens.css              los valores
    nocturno.css            los mismos nombres, de noche
    tipografia.css          .sai-display / .sai-cuerpo / .sai-eyebrow…
  componentes/            un archivo por componente compartido
  pantallas/              un archivo por pantalla
  ajustes.css             el armazón: barra, riel, columnas

components/sai/           los 22 componentes base — LOS ÚNICOS
components/app/           las pantallas
lib/zonas.ts              las zonas y sus rutas (sirve a cliente y servidor)
```

---

## Los informes de fase

Cada uno documenta qué cambió, qué se midió y qué decisiones se tomaron. Se
leen en orden si quieres la historia completa, o sueltos si buscas algo
concreto.

| | |
|---|---|
| [`informes/fase-0.md`](informes/fase-0.md) | Reconocimiento y propuesta de dirección |
| [`informes/fase-1.md`](informes/fase-1.md) | Fundaciones: una sola capa de tokens |
| [`informes/fase-2.md`](informes/fase-2.md) | Componentes base |
| [`informes/fase-3.md`](informes/fase-3.md) | Pantallas, rutas y estados |
| [`informes/fase-4.md`](informes/fase-4.md) | Responsive, accesibilidad y rendimiento |
| [`informes/fase-5.md`](informes/fase-5.md) | Limpieza y entrega |
| [`informes/entrar.md`](informes/entrar.md) | La migración del acceso |

Y el material de partida:

- [`00-arquitectura-actual.md`](00-arquitectura-actual.md) — cómo estaba el repo
  antes de empezar, con el mapa de riesgo por zona
- [`02-diagnostico.md`](02-diagnostico.md) — los defectos priorizados en roto /
  inconsistente / mejorable, **y lo del diagnóstico inicial que resultó falso**

---

## Capturas

`capturas/antes/` es el estado de partida, tomado de producción con sesión
real. Las demás carpetas son por fase. Todas a 1440, y las que importan también
a 390 y 768.

---

## Cómo se verifica

Nada de lo que dicen estos documentos se dedujo: se midió en el navegador con
la app corriendo y sesión real.

```bash
npm run dev            # el dev necesita sesión: entra una vez en /entrar
npx tsc --noEmit
npm run lint
npm run build
```

Para axe hace falta servirlo desde el propio dominio, porque `/app` exige
sesión y un navegador sin cabeza no llega:

```bash
cp node_modules/axe-core/axe.min.js public/axe-temporal.js
# inyectar <script src="/axe-temporal.js"> en la página y correr axe.run()
rm public/axe-temporal.js
```

**Lo que falta para automatizarlo en CI** es sembrar una sesión en el navegador
sin cabeza. Es la única pieza que quedó pendiente de todo el rediseño.

---

## Deuda con nombre

Las deudas 2 y 3 —`components/ui/` con `lienzo.css`, y las cuatro familias de
Tailwind con nombre de color— **se cerraron** al migrar el acceso. Está contado
en [`informes/entrar.md`](informes/entrar.md).

Quedan dos.

> **La primera de esta lista ya no existe.** Decía: «el calendario son dos
> componentes (`agenda.tsx` y `mes.tsx`)». Ninguno de los dos archivos está en
> el repo — se fueron cuando Sairam pidió «borra calendario, temario, panel y
> barra». La deuda se cerró por la vía de borrar la zona entera, no por
> unificarla, y este documento se quedó anunciándola meses de más. El informe
> de la fase 5 llevaba la misma línea; también corregido.

1. **axe no está en CI.** Se corre a mano sirviendo `axe-core` desde el propio
   dominio. Automatizarlo necesita sembrar una sesión en un navegador sin
   cabeza, que es la única pieza que quedó pendiente de todo el rediseño.
2. **Las páginas públicas conservan su CSS dentro del componente.**
   `components/inicio/` —la portada y los legales— tiene **352 líneas de CSS en
   las dos últimas etiquetas `<style>` del cuerpo** —284 en `landing.tsx` y 68
   en `documento.tsx`; la cifra vieja decía 383 y estaba contada de más—, que es lo que prohíbe la
   regla 2 del `CLAUDE.md`: además de viajar en el bundle de JavaScript, el
   orden entre ellas depende de por dónde entró el alumno.

   El trabajo es más chico de lo que parece, y conviene decirlo con el número
   delante: **no** son pantallas del sistema viejo. Usan clases `sai-lp-*` con
   **178 referencias a tokens**, cero utilidades de Tailwind y **solo dos
   colores escritos a mano** —`#14201E` y `#F2F5F3`, los de la tira oscura—,
   que además ya tienen su token hecho: `banda` y `sobre-banda`. Es una mudanza
   de hoja, no un rediseño.
