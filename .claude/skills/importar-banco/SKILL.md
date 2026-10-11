---
name: importar-banco
description: Importar reactivos, problemas de lab o simulacros nuevos de un paquete (como sailab_2p) al banco de la app con los scripts importar-*.mjs. Úsala al recibir un lote nuevo del banco o de exámenes.
---

# Importar un banco nuevo

Después de importar, recalcula los números que se anuncian: `node scripts/contar-banco.mjs` (ver CLAUDE.md, regla 1).

- **El banco del segundo parcial** — entró el 12 de septiembre de 2026 desde
  `~/Downloads/sailab_2p` (README_CLAUDE_CODE.md, blueprint_2p.json) con
  `node scripts/importar-2p.mjs <carpeta>`: 300 reactivos de teoría a
  `CASOS_TEORIA`, los 55 cuya respuesta es un solo fármaco también a `DR_CASOS`
  («Escribir el fármaco»), y 10 problemas de lab de 3 incisos a `CASOS`.
  Cada reactivo conserva su `id` del paquete (CV-001, LAB-2P-001…): el
  importador es idempotente y los lotes siguientes entran con el mismo
  comando. El texto se copia tal cual; solo cambia la forma. Los temas del
  cronograma se traducen a los del banco con su `concepto`, y entraron dos
  conceptos nuevos —`antidiabeticos_orales` y `laxantes_procineticos`— que
  taparon dos «Próximamente» del 2P en `lib/temario.ts`. Las preguntas
  directas no traen viñeta, así que Casos, Repaso, Práctica y el diagnóstico
  ya no pintan la caja de viñeta cuando viene vacía. El paquete marca 29 ids
  «para revisar con el profesor» (sección 6 de su README); la app no tiene
  bandera de borrador, así que van tal cual y la lista queda ahí. Los
  simulacros del 2P se arman con el ensamblador del paquete y entran con
  `scripts/importar-simulacros-2p.mjs <carpeta de examen_2p_NN.json>`: 20
  exámenes con `parcial: "2P"` y `n` del 21 al 40, con fármaco y ficha o
  concepto como los del 1P. `importar-flashcards.mjs` (1P) ya respeta los
  exámenes de otros parciales al reescribir el archivo.
