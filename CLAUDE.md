# CLAUDE.md — s.ai lab

Contexto permanente para Claude Code en este repo. Léelo antes de tocar nada.

---

## Qué es esto

Plataforma de práctica de Farmacología para estudiantes de sexto semestre de
la UANL. Next.js 14 (App Router) + Supabase + Tailwind, desplegado con Coolify
en un VPS propio.

**Fecha dura: el parcial es el 11 de septiembre de 2026.** Nada que se entregue
después de esa fecha sirve para esta ventana de venta.

---

## Estado

| Ruta | Qué es | Estado |
|---|---|---|
| `/` | Login por enlace mágico | **migrado** a React + Tailwind |
| `/v2` | Pantalla de muestra del sistema nuevo | referencia de estilo |
| `/app` | La aplicación real (`public/app.html`) | HTML a mano, **pendiente de migrar** |
| `/api/contenido` | Muro de pago del lado del servidor | listo |
| `/api/canjear` | Canje de códigos | listo |
| `/api/me` | Estado free/deep | listo |

---

## Reglas que no se rompen

### 1. El muro de pago vive en el servidor

`data/contenido.json` está **fuera de `/public`** a propósito. Contiene 825
elementos; un usuario free solo recibe 118. Nunca:

- muevas ese archivo a `/public`
- lo importes desde un componente cliente
- confíes en una bandera de JavaScript para ocultar contenido

Si el contenido llega al navegador, ya no hay muro. El recorte se hace en
`app/api/contenido/route.ts` y en ningún otro lado.

**Falla cerrado**: si Supabase no responde, se entrega la versión free. Nunca
la completa.

### 2. Solo existen los tokens de v3.6

`tailwind.config.ts` **reemplaza** la paleta y la escala de Tailwind, no las
extiende. `bg-slate-800`, `p-[13px]` y `text-red-500` no compilan.

Vocabulario disponible:

- Superficies: `bg-superficie`, `bg-superficie-alta`, `bg-papel`, `bg-relleno`
- Texto: `text-tinta`, `text-texto-medio`, `text-apagado`, `text-apagado-claro`
- Filos: `border-filo`, `border-borde`, `border-filo-fila`
- Familias: `azul` (señal), `menta` (verificado, en rango), `lavanda` (inferido),
  `terracota` (atención — **nunca alarma; v3.6 no tiene rojo**)
- Radios: `rounded-xs|fila|lista|tile|card|campo|pildora`
- Tipos: `text-cuerpo-s|cuerpo|cuerpo-l|titulo|dato|display-m|display-l|display-xl`
- Pesos: `font-dato` (300), `font-cuerpo` (400), `font-display` (400), `font-titulo` (500)
- Espacios: `p-1..p-10` (mapeados a la escala de v3.6, no a la de Tailwind)

Si necesitas un valor que no existe, **no lo inventes**: pregunta.

### 3. El color va en filos y trazos, no en rellenos

Único momento cromático pleno: el botón principal (`<Boton variante="principal">`),
con el barrido de las cuatro familias. Todo lo demás señala con `border-*` y
`text-*`.

### 4. El menisco es dato, no adorno

`<Menisco nivel={0|25|50|65|75|100} />` indica dominio o estado. Usa
`nivelDesde(pct)` para convertir un porcentaje. No lo uses como icono decorativo.

### 5. Nada de porcentajes inventados

Si no hay datos, `pct` es `null` y la interfaz dice "sin practicar". Hubo 31
valores quemados en el código; no vuelvan.

---

## Componentes disponibles

```
components/ui/
  boton.tsx         principal | sobrio | fantasma
  card.tsx          Card, CardTitulo, CardTexto
  campo.tsx         input con etiqueta y pista
  aviso.tsx         bien | atencion
  distintivo.tsx    píldora de estado
  escala.tsx        leyenda de los seis niveles
  menisco.tsx       isotipo + nivelDesde()
  rotulo.tsx        marcador de sección
  tarjeta-tema.tsx  tarjeta de tema con dominio

components/app/
  shell.tsx         Shell (riel + barra móvil) y useModo()
```

`lib/cn.ts` combina clases con `tailwind-merge`.

---

## Migración pendiente de `/app`

`public/app.html`: 11 pantallas, 121 funciones, 1371 líneas de JS.

Orden recomendado, de mayor a menor valor:

1. **`s-temario`** — lo primero que ve el alumno. Hay referencia en `/v2`.
2. **`s-doctor` / `s-casos`** — el flujo de práctica: donde está el valor.
3. **`s-result`** — diagnóstico. Ojo: `computeDx()` calcula dominio ponderado,
   los temas "asesinos" pesan ×1.6. Esa lógica se conserva tal cual.
4. **`s-deck` / `s-cards`** — flashcards.
5. **`s-farmadle`** — juego. Puede esperar.
6. **`s-hero`** — pantalla de marketing local; probablemente se elimina.

### Cómo migrar una pantalla

1. Lee la sección en `public/app.html` y las funciones que la manejan.
2. Crea `components/app/<pantalla>.tsx` usando **solo** los componentes de arriba.
3. La lógica de negocio se copia sin cambios. Lo que cambia es la presentación.
4. El contenido llega de `/api/contenido`, nunca embebido.
5. Cuando la pantalla esté lista, engánchala en el `Shell`.
6. No borres nada de `app.html` hasta que la nueva tenga paridad: esa es la
   app que se está vendiendo hoy.

---

## Despliegue

Coolify en el VPS. Variables en el panel:

| Variable | Build | Runtime |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | sí | sí |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | sí | sí |
| `ANTHROPIC_API_KEY` | **no** | sí |

El `Dockerfile` copia `data/` al runtime. Sin esa línea, `/api/contenido`
devuelve 500 en producción aunque el contenedor arranque sano.

---

## Datos

- `codigos` — un código, un uso, con caducidad. Canje por RPC `canjear_codigo`.
- `accesos` — `free` se otorga al registrarse; `deep` al canjear.
- `profiles.theme` y `profiles.accent` — **muertas**. El selector de 8 acentos
  salió del producto cuando entró v3.6. Se pueden eliminar del esquema.

---

## Escribe en español

Nombres de componentes, variables y comentarios en español. El código existente
lo está y la mezcla se lee mal.
