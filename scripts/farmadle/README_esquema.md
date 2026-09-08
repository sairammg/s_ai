# Farmadle — esquema de casos (Parcial 1)

Formato tipo doctordle: una sola pregunta, **"¿De qué fármaco se trata?"**, y cuatro pistas que se
revelan una por una. La única forma de avanzar es responder: cada fallo revela la siguiente pista
(no hay botón de "otra pista" ni de "ver respuesta"). Intentos: **5 al escribir, 2 en opción múltiple**;
al agotarlos el caso queda como no resuelto y se muestra la respuesta. El modo se fija con el primer intento.

1. **Viñeta clínica + sospecha diagnóstica** en un solo párrafo: edad, sexo, motivo de consulta,
   hallazgos clave y "Sospechas que su diagnóstico es …" (+ la decisión terapéutica, si ayuda).
2–4. Pistas del fármaco: familia, receptor/mecanismo, efecto adverso, si es primera línea o "el #1",
     presentación, otra indicación famosa. La 4 casi lo delata.

Dos modos de respuesta: **escribir** (autocompletado por prefijo desde `catalogos.json`) u
**opción múltiple** (la respuesta + los tres fármacos de `diferencial`, en orden fijo por caso).
Todas las respuestas son fármacos (también en T01–T06, donde el fármaco es el ejemplo clásico del
principio). Narrativa neutra, contexto clínico mexicano, enfoque ENARM/GPC. Fuente primaria: notas
de clase (Mely/Mariana); complemento: Goodman & Gilman y Katzung.

## Bloque por caso

```
## T09-05                      ← id = tema + consecutivo (llave única)
tema: T09                      ← ID del temario.md
concepto: simpaticoliticos     ← slug del banco existente (principios_generales para T01–T06)
respuesta: Tamsulosina         ← nombre canónico (DCI en español)
alias: tamsulosin | secotex    ← otras respuestas aceptadas, separadas por " | "
diferencial: nifedipino | alfuzosina | prazosina   ← fármacos que encajan con las pistas 1–3
tipo: tratamiento              ← tratamiento | efecto_adverso | mecanismo | intoxicacion | interaccion | principio
principio: ...                 ← solo en T01–T06: qué principio ilustra el caso
diagnostico: Litiasis ureteral distal     ← sospecha diagnóstica (etiqueta al cerrar el caso)
familia: Alfabloqueadores α1 selectivos   ← nombre canónico del catálogo familias.py (con tabla en familias_tabla.py)
dx_info: ...                              ← 2–3 oraciones: qué es el diagnóstico, cómo se reconoce y qué lo confirma (ventana "Diagnóstico")
dx_fuente: ...                            ← fuentes separadas por "; " (GPC CENETEC, guías internacionales, Harrison, Goodman & Gilman, Katzung)
dificultad: media              ← facil (se resuelve con pistas 3–4) | media (4–5) | dificil (5–6 o discriminación fina intraclase)

PISTAS:                        ← 4 pistas; la 1 hasta ~70 palabras, las demás ≤ ~22
1. Viñeta clínica (motivo de consulta + hallazgos clave) y "Sospechas que su diagnóstico es …" en el
   mismo párrafo (el validador exige que la pista 1 contenga esa frase).
2. Fármaco: familia o mecanismo/receptor.
3. Fármaco: efecto adverso, farmacocinética, regla de uso o primera línea.
4. Fármaco: casi la respuesta (otra indicación famosa, presentación, apodo, sufijo).

EXPLICACION:
Por qué es ese fármaco, por qué no los del diferencial, ángulo ENARM/GPC (3–5 oraciones).

PERLA: una línea memorizable.
```

## Reparto del Parcial 1 (200 casos)

| Unidad | Temas | Casos | Archivo |
|---|---|---|---|
| 1 Principios generales | T01–T06 | 18 (3 c/u) | unidad1_principios.md |
| 2 SNA | T07–T11 | 50 (8/12/12/9/9) | unidad2_sna.md |
| 3 SNC | T12–T16 | 45 (8/8/10/11/8) | unidad3_snc.md |
| 4 Inflamación, dolor y alergia | T17–T20 | 40 (10/10/11/9) | unidad4_dolor_alergia.md |
| 5 Renal y presión arterial | T21–T23 | 47 | unidad5_renal_pa.md |

Mezcla objetivo de dificultad: ~30 % fácil, 40 % media, 30 % difícil.

## Archivos y pipeline

- `familias.py` — catálogo de familias (nombre canónico → alias aceptados) y nombres genéricos para el autocompletado.
- `familias_tabla.py` — tabla comparativa por familia (Fármaco · Rasgo distintivo · Uso clave · Ojo con) con sus fuentes;
  cada familia usada en un caso debe tener tabla (el validador lo exige). Se exporta a `catalogos.json["familias_tabla"]`.
- `catalogo_farmacos.txt` — ~300 fármacos para el autocompletado (incluye distractores de otras unidades
  para que la lista no delate las respuestas). Ampliar libremente, uno por línea.
- `python3 casos_a_jsonl.py` — lee todos los `unidad*.md`, valida (4 pistas, pista 1 con "Sospechas que",
  ids únicos, longitud, respuesta no filtrada, aviso si la viñeta delata la familia) y escribe:
  - `casos_parcial1.jsonl`: un objeto por caso
    `{id, tema, tema_titulo, unidad, unidad_titulo, concepto, respuesta, alias[], diferencial[], tipo, dificultad, diagnostico, familia, dx_info, dx_fuente, principio?, pistas[4], pregunta, explicacion, perla}`
  - `catalogos.json`: `farmaco` (lista para el autocompletado) y `familia` (por si se quiere filtrar o mostrar).
- Estado: 200/200 casos escritos y validados (U1 18 · U2 50 · U3 45 · U4 40 · U5 47).
- `farmadle.jsx` — prototipo jugable (React, un solo archivo, CSS embebido con el sistema de diseño de
  s.ai lab "casos"): inicio con "El caso de hoy", tarjetas de unidad con progreso, buscador, chips por tema
  y rejilla de fichas (una por caso; la ficha muestra la primera oración de la viñeta); dentro del caso,
  pistas una por una, modo Escribir (autocompletado por prefijo, respaldo por inicio de palabra, intentos
  en rojo con ✗) o modo Opción múltiple (4 opciones: respuesta + diferencial), veredicto y, al cerrar, tres
  etiquetas que abren una ventana de consulta con fuentes: Diagnóstico (dx_info + claves del caso), Fármaco
  (desglose de las pistas 2–4, "por qué en este caso", perla y tabla de la familia) y Familia (tabla comparativa).
  "Siguiente caso" elige al azar entre los no resueltos. Tipografía: cuerpo regular en el texto; light solo en etiquetas. El progreso vive en
  memoria de la sesión; para persistirlo en s.ai lab basta guardar el objeto `progreso` {id: {ok, pistas, fallos}}.
  La comparación normaliza acentos y mayúsculas y acepta el nombre canónico o cualquier alias.
