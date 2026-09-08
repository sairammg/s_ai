#!/usr/bin/env python3
"""Exporta el banco del Farmadle a `data/`, que es de donde lo sirve `/api/contenido`.

    python3 scripts/farmadle/exportar.py

Corre el validador (`casos_a_jsonl.py`) sobre los `unidad*.md` de esta carpeta y,
si pasa, escribe dos archivos FUERA de `/public`, como manda la regla 1:

    data/casos-farmadle.json      los 200 casos, uno por objeto
    data/farmadle-catalogo.json   { farmaco: [...], familias_tabla: {...} }

Los `.jsonl` y `catalogos.json` intermedios se quedan en esta carpeta y no se
suben: la verdad son los `.md`, y `data/` es lo que se despliega.

Sale con código 1 si la validación falla, para que `verifica.sh` lo note.
"""
import json
import os
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
DATA = os.path.join(RAIZ, "data")

r = subprocess.run([sys.executable, os.path.join(AQUI, "casos_a_jsonl.py"), AQUI], capture_output=True, text=True)
print(r.stdout.strip())
if r.returncode != 0:
    print(r.stderr)
    sys.exit("La validación falló: corrige los casos antes de exportar.")

casos = [json.loads(l) for l in open(os.path.join(AQUI, "casos_parcial1.jsonl"), encoding="utf-8")]
catalogos = json.load(open(os.path.join(AQUI, "catalogos.json"), encoding="utf-8"))

with open(os.path.join(DATA, "casos-farmadle.json"), "w", encoding="utf-8") as f:
    json.dump(casos, f, ensure_ascii=False, indent=1)
with open(os.path.join(DATA, "farmadle-catalogo.json"), "w", encoding="utf-8") as f:
    json.dump({"farmaco": catalogos["farmaco"], "familias_tabla": catalogos["familias_tabla"]}, f, ensure_ascii=False, indent=1)

print(f"data/casos-farmadle.json ({len(casos)} casos) y data/farmadle-catalogo.json "
      f"({len(catalogos['farmaco'])} fármacos, {len(catalogos['familias_tabla'])} tablas)")
