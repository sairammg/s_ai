#!/usr/bin/env python3
"""Convierte los archivos unidad*.md (formato farmadle v4) a casos_parcial1.jsonl y catalogos.json.

Uso: python3 casos_a_jsonl.py [carpeta]   (por defecto, la carpeta del script)

Valida: 4 pistas por caso (1 = viñeta clínica + "Sospechas que su diagnóstico es…", 2–4 del fármaco),
campos obligatorios, ids únicos, pistas cortas, y que la respuesta no se filtre en las pistas.
La única pregunta del juego es "¿De qué fármaco se trata?".
"""
import glob
import json
import os
import re
import sys
import unicodedata

CARPETA = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, CARPETA)
from familias import FAMILIAS, FAMILIAS_GENERICAS  # noqa: E402
from familias_tabla import tablas_json  # noqa: E402

SALIDA = os.path.join(CARPETA, "casos_parcial1.jsonl")
SALIDA_CAT = os.path.join(CARPETA, "catalogos.json")

OBLIGATORIOS = ["tema", "concepto", "respuesta", "alias", "diferencial", "tipo", "dificultad", "diagnostico", "familia",
                "dx_info", "dx_fuente"]
TIPOS = {"tratamiento", "efecto_adverso", "mecanismo", "intoxicacion", "interaccion", "principio"}
DIFICULTADES = {"facil", "media", "dificil"}
PREGUNTA = "¿De qué fármaco se trata?"
UNIDADES = {1: "Principios generales", 2: "Sistema nervioso autónomo", 3: "Sistema nervioso central",
            4: "Inflamación, dolor y alergia", 5: "Renal y presión arterial"}
TEMAS = {"T01": (1, "Absorción"), "T02": (1, "Distribución"), "T03": (1, "Metabolismo y eliminación"),
         "T04": (1, "Farmacodinamia"), "T05": (1, "Vías y presentaciones"), "T06": (1, "Interacciones y RAM"),
         "T07": (2, "Catecolaminas"), "T08": (2, "Otros simpaticomiméticos"), "T09": (2, "Simpaticolíticos"),
         "T10": (2, "Parasimpaticomiméticos"), "T11": (2, "Parasimpaticolíticos"),
         "T12": (3, "Anticonvulsivantes I"), "T13": (3, "Anticonvulsivantes II"), "T14": (3, "Anestésicos"),
         "T15": (3, "Antidepresivos"), "T16": (3, "Ansiolíticos e hipnóticos"),
         "T17": (4, "AINE y gota I"), "T18": (4, "AINE y gota II"), "T19": (4, "Opioides"), "T20": (4, "Antihistamínicos"),
         "T21": (5, "Diuréticos I"), "T22": (5, "Diuréticos II"), "T23": (5, "Antihipertensivos")}
# palabras que delatarían la familia dentro de las pistas CLÍNICAS (1–2); aviso, no error
FUGAS = ["betabloquead", "alfabloquead", "muscarín", "colinesteras", "catecolamina", "simpaticom", "parasimpat",
         "benzodiacep", "barbitúr", "nitrato", "opioide", "profármaco", " α", " β"]


def normaliza(s):
    s = s.replace("α", "alfa").replace("β", "beta").replace("µ", "mu").replace("κ", "kappa").replace("δ", "delta")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9 ]", " ", s.lower()).strip()


def lista(campo):
    return [x.strip() for x in campo.split("|") if x.strip()]


def parsea_bloque(bloque, archivo):
    lineas = bloque.strip().splitlines()
    caso = {"id": lineas[0].strip()}
    i = 1
    while i < len(lineas) and lineas[i].strip() and not lineas[i].startswith("PISTAS:"):
        m = re.match(r"^(\w+):\s*(.*)$", lineas[i])
        if m:
            caso[m.group(1)] = m.group(2).strip()
        i += 1
    texto = "\n".join(lineas[i:])
    m_p = re.search(r"PISTAS:\s*\n(.*?)\n\s*\nEXPLICACION:", texto, re.S)
    m_e = re.search(r"EXPLICACION:\s*\n(.*?)\n\s*\nPERLA:", texto, re.S)
    m_l = re.search(r"PERLA:\s*(.*)$", texto, re.S)
    if not (m_p and m_e and m_l):
        raise ValueError(f"{archivo} {caso['id']}: faltan PISTAS/EXPLICACION/PERLA")
    caso["pistas"] = [re.sub(r"^\d+\.\s*", "", l).strip() for l in m_p.group(1).splitlines() if l.strip()]
    caso["explicacion"] = " ".join(l.strip() for l in m_e.group(1).splitlines() if l.strip())
    caso["perla"] = m_l.group(1).strip()
    return caso


def valida(caso, archivo, errores, avisos):
    cid = caso["id"]
    for k in OBLIGATORIOS:
        if not caso.get(k):
            errores.append(f"{archivo} {cid}: falta campo '{k}'")
    if len(caso["pistas"]) != 4:
        errores.append(f"{archivo} {cid}: {len(caso['pistas'])} pistas (deben ser 4: viñeta con sospecha + 3 del fármaco)")
    if caso.get("tipo") not in TIPOS:
        errores.append(f"{archivo} {cid}: tipo inválido '{caso.get('tipo')}'")
    if caso.get("dificultad") not in DIFICULTADES:
        errores.append(f"{archivo} {cid}: dificultad inválida '{caso.get('dificultad')}'")
    if not re.match(r"^T\d{2}-\d{2}$", cid):
        errores.append(f"{archivo} {cid}: id con formato inválido")
    if caso.get("tema") and not cid.startswith(caso["tema"] + "-"):
        errores.append(f"{archivo} {cid}: tema '{caso['tema']}' no coincide con el id")
    if caso.get("familia") and caso["familia"] not in FAMILIAS:
        errores.append(f"{archivo} {cid}: familia no catalogada '{caso['familia']}'")
    if caso["pistas"] and "Sospechas que" not in caso["pistas"][0]:
        errores.append(f"{archivo} {cid}: la pista 1 debe incluir 'Sospechas que su diagnóstico es…'")
    for n, p in enumerate(caso["pistas"], 1):
        limite = 75 if n == 1 else 26
        if len(p.split()) > limite:
            errores.append(f"{archivo} {cid}: pista {n} muy larga ({len(p.split())} palabras; máximo {limite})")
    resp = normaliza(caso.get("respuesta", ""))
    primera = max(resp.split(), key=len) if resp else ""
    for n, p in enumerate(caso["pistas"], 1):
        if primera and len(primera) > 4 and primera in normaliza(p):
            errores.append(f"{archivo} {cid}: la respuesta aparece en la pista {n}")
        if n == 1:
            clinica = p.split("Sospechas que")[0]
            for f in FUGAS:
                if normaliza(f) and normaliza(f) in normaliza(clinica):
                    avisos.append(f"{archivo} {cid}: pista clínica {n} contiene '{f.strip()}' (¿delata la familia?)")
                    break


def main():
    archivos = sorted(glob.glob(os.path.join(CARPETA, "unidad*.md")))
    casos, errores, avisos, ids = [], [], [], set()
    for archivo in archivos:
        with open(archivo, encoding="utf-8") as f:
            contenido = f.read()
        bloques = re.split(r"^## (?=T\d{2}-\d{2})", contenido, flags=re.M)[1:]
        for b in bloques:
            caso = parsea_bloque(b, os.path.basename(archivo))
            valida(caso, os.path.basename(archivo), errores, avisos)
            if caso["id"] in ids:
                errores.append(f"{archivo}: id duplicado {caso['id']}")
            ids.add(caso["id"])
            unidad, titulo = TEMAS.get(caso.get("tema"), (0, caso.get("tema")))
            salida = {
                "id": caso["id"], "tema": caso.get("tema"), "tema_titulo": titulo, "unidad": unidad,
                "unidad_titulo": UNIDADES.get(unidad, ""), "concepto": caso.get("concepto"),
                "respuesta": caso.get("respuesta"), "alias": lista(caso.get("alias", "")),
                "diferencial": lista(caso.get("diferencial", "")), "tipo": caso.get("tipo"),
                "dificultad": caso.get("dificultad"), "diagnostico": caso.get("diagnostico"),
                "familia": caso.get("familia"), "dx_info": caso.get("dx_info"), "dx_fuente": caso.get("dx_fuente"),
                "pistas": caso["pistas"], "pregunta": PREGUNTA,
                "explicacion": caso["explicacion"], "perla": caso["perla"],
            }
            if caso.get("principio"):
                salida["principio"] = caso["principio"]
            casos.append(salida)

    with open(SALIDA, "w", encoding="utf-8") as f:
        for c in casos:
            f.write(json.dumps(c, ensure_ascii=False) + "\n")

    # catálogos para el autocompletado: fármacos (catálogo amplio + respuestas) y familias (por si se quiere filtrar)
    farmacos = set()
    ruta_cat = os.path.join(CARPETA, "catalogo_farmacos.txt")
    if os.path.exists(ruta_cat):
        farmacos |= {l.strip() for l in open(ruta_cat, encoding="utf-8") if l.strip() and not l.startswith("#")}
    farmacos |= {c["respuesta"] for c in casos}
    tablas = tablas_json()
    for c in casos:
        if c["familia"] not in tablas:
            errores.append(f"{c['id']}: la familia '{c['familia']}' no tiene tabla en familias_tabla.py")
    catalogos = {"farmaco": sorted(farmacos, key=normaliza),
                 "familia": sorted(set(FAMILIAS) | set(FAMILIAS_GENERICAS), key=normaliza),
                 "familias_tabla": tablas}
    with open(SALIDA_CAT, "w", encoding="utf-8") as f:
        json.dump(catalogos, f, ensure_ascii=False, indent=1)

    por_tema, por_dif = {}, {}
    for c in casos:
        por_tema[c["tema"]] = por_tema.get(c["tema"], 0) + 1
        por_dif[c["dificultad"]] = por_dif.get(c["dificultad"], 0) + 1
    print(f"{len(casos)} casos → {SALIDA}")
    print("por tema:", ", ".join(f"{t} {n}" for t, n in sorted(por_tema.items())))
    print("dificultad:", por_dif)
    print("catálogos:", ", ".join(f"{k} {len(v)}" for k, v in catalogos.items()))
    for a in avisos:
        print(" aviso:", a)
    if errores:
        print(f"\n{len(errores)} problema(s):")
        for e in errores:
            print(" -", e)
        sys.exit(1)
    print("validación OK")


if __name__ == "__main__":
    main()
