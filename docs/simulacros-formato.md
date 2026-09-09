# Exámenes Simulacros · cómo llenar `data/simulacros.json`

Los exámenes simulacros son exámenes completos con tiempo. El archivo trae veinte
huecos; cada uno se llena a mano con este formato. La API descarta lo que no
cumpla (una pregunta sin correcta, un problema sin incisos) y lo anota en el
log del servidor, así que un error de captura no tira el examen entero.

```json
{
  "examenes": [
    {
      "n": 1,
      "nombre": "Simulacro 1",
      "minutos": 150,
      "preguntas": [
        {
          "tema": "Sistema autónomo",
          "parcial": "1P",
          "vineta": "Paciente de 24 años con midriasis, piel seca y taquicardia tras una ingesta accidental.",
          "q": "¿Qué tipo de intoxicación sospechas?",
          "opts": [
            { "t": "Antimuscarínica", "ok": true, "why": "Seco, rojo, ciego, caliente y loco: bloqueo muscarínico." },
            { "t": "Colinérgica", "why": "La colinérgica da miosis, sialorrea y diaforesis: lo contrario." },
            { "t": "Opioide", "why": "El opioide da miosis y depresión respiratoria." },
            { "t": "Simpaticolítica", "why": "Daría bradicardia e hipotensión, no taquicardia." }
          ]
        }
      ],
      "problemas": [
        {
          "tema": "Goteo",
          "parcial": "1P",
          "vineta": "Indicas 1 000 mL de solución a pasar en 8 horas con equipo de macrogoteo (20 gotas = 1 mL).",
          "incisos": [
            {
              "q": "¿Cuántas gotas por minuto programas?",
              "opts": [
                { "t": "41.67 gtt/min", "ok": true, "why": "(1 000 × 20) / (8 × 60) = 41.67." },
                { "t": "125 gtt/min", "why": "Usaste microgoteo de 60." },
                { "t": "2 500 gtt/min", "why": "No pasaste las horas a minutos." },
                { "t": "20.83 gtt/min", "why": "Usaste 10 gtt/mL." }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

## Reglas

- **`n`** es el número del hueco (1 a 20) y es lo que enlaza el avance guardado
  del alumno. No lo cambies de un examen ya publicado.
- **`nombre`** es lo que ve el alumno. Si falta, sale «Simulacro n».
- **`minutos`** es el tiempo del examen; al agotarse se entrega solo. Si falta,
  son 150.
- **`preguntas`** son de opción múltiple, una pregunta cada una. `vineta` puede
  ir vacía si la pregunta no tiene caso.
- **`problemas`** llevan una viñeta y varios `incisos`; cada inciso es un
  reactivo y todos comparten la viñeta en pantalla.
- **`opts`**: al menos dos, y exactamente una con `"ok": true`. `why` es la
  explicación que el alumno lee al entregar, tanto de la que eligió como de la
  correcta. Sin `why` no se rompe nada, pero el resultado dice «sin explicación».
- **`tema`** es por lo que se desglosa el resultado y por lo que entra al
  dominio y a «Lo fallado». Usa los nombres del banco (`data/contenido.json`)
  cuando el tema exista ahí, para que sume al mismo dominio que Casos.
- **`subtema`** es opcional: el tema fino del examen («Anticonvulsivantes II»).
  Solo se enseña en el desglose de fallos; no suma a nada.
- **`parcial`** es opcional (`"1P"`, `"2P"`, `"3P"`).
- Los 20 de hoy vienen de la carpeta de Sairam «examenes farma s_ai» y se
  importan con `node scripts/importar-flashcards.mjs <carpeta>`, que traduce
  sus unidades a los temas del banco.
- Un examen con `preguntas` y `problemas` vacíos se lista como «próximamente»
  y no se abre.

## Referencias al banco

Una pregunta o un problema también puede ser `{ "i": 38, "h": "f12eaf5d30" }`:
el índice en `CASOS_TEORIA` (preguntas) o `CASOS` (problemas, con
`"incisos": [0, 1, 2]` opcional) y el hash de su texto. Es lo que escribe
`scripts/generar-simulacros.mjs`, que **sobrescribe el archivo entero** con
exámenes armados sobre el banco. Se pueden mezclar referencias y reactivos a
mano en el mismo examen.

Después de editar el archivo no hay que correr nada: la ruta lo lee al
arrancar el servidor. En producción, un despliegue nuevo.
