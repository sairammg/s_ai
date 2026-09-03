# Migración de s.ai lab al diseño nuevo

Tu arquitectura ayuda: si los tokens son *un valor y un sitio*, el
grueso de la migración es sustituir la capa de valores, no reescribir
pantallas. Esto es lo que hay aquí y en qué orden conviene aplicarlo.

## Qué se conserva

Una sola cosa, la que pediste: **el efecto motion de los botones al pasar
el cursor**. Vive en `components/sai/Boton.tsx` con `motion/react`
(`whileHover={{ y: -1 }}`, `whileTap={{ scale: .97 }}` y un muelle).
Todo lo demás — color, forma, tipografía, densidad — es nuevo.

Como extra, el botón ahora lleva un reflejo especular que sigue al
puntero mediante `--gx/--gy`. Es CSS puro, no compite con motion, y se
apaga solo si el usuario pide movimiento reducido.

## Qué hay en este paquete

    app/estilos/sistema/        color, tipografía, espacio, movimiento, elevación, nocturno
    app/estilos/componentes/    boton, campo, tarjeta, marco, caso, franja
    components/sai/             Boton, Campo, Tarjeta, OpcionCaso, FranjaSuperior, MarcoApp
    tailwind.config.ts          la paleta sigue siendo un alias de los tokens

`nocturno.css` redefine **solo valores**, como ya lo tenías. Si algo se
ve mal en oscuro, el arreglo va ahí y no en la pantalla.

## Orden de fases

**1. Tokens.** Sustituye `app/estilos/sistema/` por el de aquí. Es el
paso que más cambia de golpe y el más fácil de revertir.

Tus 89 tokens no se llaman necesariamente igual que los míos. En vez de
renombrar en 40 pantallas, añade al final de `color.css` un bloque de
compatibilidad que apunte los nombres viejos a los valores nuevos:

```css
/* compatibilidad — se borra cuando ya no queden referencias */
:root{
  --sai-bg: var(--sai-lienzo);
  --sai-fg: var(--sai-tinta);
  /* ...un alias por cada token anterior que siga citado en pantallas/ */
}
```

Con eso la app compila el primer día. Los alias se van borrando conforme
avanzan las fases y `rg "--sai-bg"` deja de encontrar nada.

**2. Componentes base.** Los 22 de `components/sai/` se migran por uso,
no por orden alfabético: primero botón, campo y tarjeta, que aparecen en
todas las pantallas. Los seis de aquí cubren esos casos; el resto se
adapta copiando el patrón (clase `sai-*` en CSS, sin estilos en línea).

**3. Armazón.** `MarcoApp` cambia la navegación a barra lateral oscura
con panel blanco de radio grande. Esta fase toca `layout.tsx` y se ve
enorme en una captura, pero es un solo archivo.

**4. Pantallas, por riesgo ascendente.** Entrar → panel → casos →
diagnóstico → notas → progreso → ajustes → el resto. Entrar primero
porque es la más aislada; casos al principio porque es la que más se usa
y donde antes se detecta si algo quedó ilegible.

**5. Nocturno.** Recién cuando las pantallas estén migradas. Antes es
perder el tiempo dos veces.

**6. Limpieza.** Borrar el bloque de compatibilidad y las utilidades de
Tailwind que hayan quedado sueltas.

## Reglas del diseño nuevo, para que no se deshaga sola

- **Peso 300 manda.** El 400 solo separa una etiqueta de su párrafo.
  Nada en 600 o 700.
- **Sobre blanco, la separación la carga el filete, no la sombra.**
  Por eso `--sai-sombra-1` es casi imperceptible.
- **La jerarquía la carga el radio**: 22px el panel, 16 la tarjeta,
  12 el campo, pastilla el botón.
- **La malla honda solo con texto blanco encima; la clara solo con
  tinta.** Nunca al revés: es el error que más rápido rompe el sistema.
- **El acento tiene trabajo asignado**: cielo y pasto para dominio alto,
  sol y ámbar para tema débil, rosa para respuesta fallada. No son
  decoración.
- **Las cifras van con `font-variant-numeric: tabular-nums`** en reloj,
  porcentajes y contadores, o bailan al actualizarse.

## Lo que falta y no está aquí

Las pantallas concretas (`app/estilos/pantallas/`) no las incluyo porque
dependen de tus rutas reales. Los dos prototipos HTML que ya tienes
sirven de referencia visual exacta para esa fase: el panel con sus siete
pestañas y juegos, y el catálogo con las dieciocho pantallas de entrada,
cuenta y sistema.
