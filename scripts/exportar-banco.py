#!/usr/bin/env python3
"""
Exporta el banco de s.ai lab para trabajar el contenido fuera de la app.

    python3 scripts/exportar-banco.py [destino]

Produce tres archivos:

    tarjetas.jsonl   las 154 flashcards, un objeto por línea
    casos.jsonl      los 553 casos de teoría, con su respuesta correcta
    cobertura.md     por tema: qué conceptos ya tienen caso y cuáles no

── DE DÓNDE SALE CADA COSA ──────────────────────────────────────────────────

Las tarjetas se leen del MARKDOWN, `flashcards-sai.md`, porque es el archivo
que se está editando a mano. Leerlas de `contenido.json` daría el original y no
las correcciones. Al final se comprueban contra `contenido.json` y se avisa de
cualquier diferencia: así una tarjeta corregida se ve como corregida, pero una
que se rompió al editar el markdown también se ve.

Los CASOS no están en Supabase —ahí solo vive el progreso del alumno—: están en
`data/contenido.json`, que es el banco que sirve `/api/contenido`.

── QUÉ ES UN «OBJETIVO» AQUÍ ────────────────────────────────────────────────

Dos listas distintas, y las dos hacen falta:

  · `concepto`  el campo que YA traen los 553 casos. 51 valores. Dice qué está
                cubierto y con cuántos casos.
  · el temario  `lib/temario.ts` describe cada bloque con sus subtemas —«tiazidas,
                de asa, ahorradores, gliflozinas»—. Eso es lo que el examen pide.

Un concepto con un solo caso está cubierto sobre el papel y débil en la
práctica; un subtema del temario que no aparece en ningún concepto no está
cubierto en absoluto. `cobertura.md` enseña las dos cosas.
"""

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MARKDOWN = Path.home() / "Desktop" / "flashcards-sai.md"
CONTENIDO = RAIZ / "data" / "contenido.json"
TEMARIO = RAIZ / "lib" / "temario.ts"

NIVELES = {"1P", "2P", "3P"}


# ── 1 · las tarjetas, leídas del markdown ────────────────────────────────────

def leer_tarjetas(ruta: Path) -> list[dict]:
    """
    Recorre el markdown de arriba abajo llevando el tema actual.

    Se hace con un recorrido y no con una expresión regular sobre todo el
    archivo: el cuerpo de la explicación es texto libre de varias líneas y puede
    contener casi cualquier cosa —comillas, guiones, dos puntos—, así que lo
    único fiable es cortar por los encabezados y quedarse con lo de en medio.
    """
    tarjetas: list[dict] = []
    tema = None
    actual: dict | None = None
    explicacion: list[str] = []

    def cerrar():
        if actual is None:
            return
        actual["explicacion"] = " ".join(explicacion).strip() or None
        tarjetas.append(actual)

    for linea in ruta.read_text(encoding="utf-8").splitlines():
        t = linea.strip()

        if t.startswith("## ") and not t.startswith("### "):
            cerrar()
            actual, explicacion = None, []
            tema = t[3:].strip()
            continue

        if t.startswith("### "):
            cerrar()
            explicacion = []
            cabeza = t[4:].strip()
            partes = [p.strip() for p in cabeza.split("·")]
            nivel = partes[0] if partes[0] in NIVELES else None
            actual = {
                "tema": tema,
                "nivel": nivel,
                "preguntable": "preguntable" in partes[1:],
                "pregunta": None,
                "respuesta": None,
                "explicacion": None,
                "trampa": None,
            }
            continue

        if actual is None:
            continue

        if t.startswith("**P.**"):
            actual["pregunta"] = t[6:].strip()
        elif t.startswith("**R.**"):
            actual["respuesta"] = t[6:].strip()
        elif t.startswith("> **Trampa de redacción.**"):
            actual["trampa"] = t[len("> **Trampa de redacción.**"):].strip()
        elif t.startswith(">"):
            # Continuación de una trampa partida en varias líneas.
            if actual["trampa"] is not None:
                actual["trampa"] += " " + t[1:].strip()
        elif t:
            explicacion.append(t)

    cerrar()
    return tarjetas


def comprobar(tarjetas: list[dict], banco: list[dict]) -> list[str]:
    """
    Compara lo leído del markdown contra el banco original.

    No falla: AVISA. Una diferencia puede ser una corrección deliberada —que es
    justo para lo que se está editando el markdown— o un renglón que se rompió
    al pegarlo. Quien lo lea decide cuál es cada una; lo que no puede pasar es
    que una diferencia se cuele sin que nadie la vea.
    """
    avisos = []
    if len(tarjetas) != len(banco):
        avisos.append(f"cuenta: {len(tarjetas)} en el markdown, {len(banco)} en el banco")

    por_pregunta = {c.get("q"): c for c in banco}
    for t in tarjetas:
        original = por_pregunta.get(t["pregunta"])
        if original is None:
            avisos.append(f"pregunta nueva o cambiada: {(t['pregunta'] or '')[:70]}")
            continue
        for campo, llave in (("respuesta", "a"), ("explicacion", "exp"), ("trampa", "trampa")):
            viejo = (original.get(llave) or "").strip() or None
            nuevo = (t[campo] or "").strip() or None
            if viejo != nuevo:
                avisos.append(f"{campo} distinta en «{(t['pregunta'] or '')[:50]}»")
    return avisos


# ── 2 · los casos, con su respuesta correcta ─────────────────────────────────

def leer_casos(banco: list[dict]) -> list[dict]:
    """
    Aplana los 553 casos a una fila por INCISO.

    Un caso puede tener varios incisos sobre la misma viñeta, y lo que hace
    falta para «no repetir» es la pregunta con su respuesta, no la viñeta.
    """
    filas = []
    for i, c in enumerate(banco):
        for j, inc in enumerate(c.get("incisos", [])):
            correcta = next((o for o in inc.get("opts", []) if o.get("ok")), None)
            filas.append({
                "id": f"{i}.{j}",
                "tema": c.get("tema"),
                "concepto": c.get("concepto"),
                "nivel": c.get("parcial"),
                "dificultad": c.get("dif"),
                "asesino": bool(c.get("asesino")),
                "vineta": c.get("vineta"),
                "pregunta": inc.get("q"),
                "respuesta": (correcta or {}).get("t"),
                "porque": (correcta or {}).get("why"),
                "distractores": [o.get("t") for o in inc.get("opts", []) if not o.get("ok")],
            })
    return filas


# ── 3 · la cobertura ─────────────────────────────────────────────────────────

def subtemas_del_temario() -> dict[str, list[str]]:
    """
    Saca de `lib/temario.ts` la línea `sub` de cada tópico de teoría: es la lista
    de subtemas que el examen pide, escrita por quien conoce el programa.
    """
    texto = TEMARIO.read_text(encoding="utf-8")
    fuera = {}
    for m in re.finditer(r'titulo:\s*"([^"]+)",\s*sub:\s*"([^"]+)"', texto):
        titulo, sub = m.group(1), m.group(2)
        fuera[titulo] = [s.strip() for s in re.split(r"[,/]", sub) if s.strip()]
    return fuera


def cobertura(casos: list[dict], tarjetas: list[dict], subtemas: dict[str, list[str]]) -> str:
    por_tema_conceptos: dict[str, Counter] = defaultdict(Counter)
    for c in casos:
        por_tema_conceptos[c["tema"]][c["concepto"]] += 1
    tarjetas_por_tema = Counter(t["tema"] for t in tarjetas)

    temas = sorted(por_tema_conceptos, key=lambda t: sum(por_tema_conceptos[t].values()))

    L = ["# Cobertura del banco\n"]
    L.append(f"{len(casos)} incisos en {len(por_tema_conceptos)} temas · "
             f"{len({c['concepto'] for c in casos})} conceptos · "
             f"{sum(tarjetas_por_tema.values())} tarjetas por convertir\n")
    L.append("Los temas van **de menos a más incisos**: arriba está donde el banco está más flaco.\n")
    L.append("Un concepto con **1 o 2 incisos** se marca: está cubierto sobre el papel "
             "y débil en la práctica.\n")
    L.append("---\n")

    for tema in temas:
        cuenta = por_tema_conceptos[tema]
        total = sum(cuenta.values())
        L.append(f"\n## {tema}\n")
        L.append(f"*{total} incisos · {len(cuenta)} conceptos · "
                 f"{tarjetas_por_tema.get(tema, 0)} tarjetas esperando*\n")

        subs = subtemas.get(tema)
        if subs:
            L.append(f"\n**El temario pide:** {', '.join(subs)}\n")

        L.append("\n| concepto | incisos | |")
        L.append("|---|---:|---|")
        for concepto, n in cuenta.most_common():
            marca = " ← débil" if n <= 2 else ""
            L.append(f"| `{concepto}` | {n} |{marca} |")
        L.append("")

    return "\n".join(L)


# ── main ─────────────────────────────────────────────────────────────────────

def main() -> int:
    destino = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / "Desktop"
    destino.mkdir(parents=True, exist_ok=True)

    if not MARKDOWN.exists():
        print(f"no encuentro {MARKDOWN}", file=sys.stderr)
        return 1

    banco = json.loads(CONTENIDO.read_text(encoding="utf-8"))
    tarjetas = leer_tarjetas(MARKDOWN)
    casos = leer_casos(banco["CASOS_TEORIA"])

    with (destino / "tarjetas.jsonl").open("w", encoding="utf-8") as f:
        for t in tarjetas:
            f.write(json.dumps(t, ensure_ascii=False) + "\n")

    with (destino / "casos.jsonl").open("w", encoding="utf-8") as f:
        for c in casos:
            f.write(json.dumps(c, ensure_ascii=False) + "\n")

    (destino / "cobertura.md").write_text(
        cobertura(casos, tarjetas, subtemas_del_temario()), encoding="utf-8"
    )

    print(f"tarjetas.jsonl   {len(tarjetas)} tarjetas")
    print(f"casos.jsonl      {len(casos)} incisos de {len(banco['CASOS_TEORIA'])} casos")
    print(f"cobertura.md     {len({c['concepto'] for c in casos})} conceptos")
    print(f"→ {destino}")

    avisos = comprobar(tarjetas, banco["FLASHCARDS"])
    if avisos:
        print(f"\n{len(avisos)} diferencia(s) con el banco original:")
        for a in avisos[:20]:
            print(f"  · {a}")
        if len(avisos) > 20:
            print(f"  … y {len(avisos) - 20} más")
    else:
        print("\nel markdown coincide exactamente con el banco original")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
