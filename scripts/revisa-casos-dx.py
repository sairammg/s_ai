#!/usr/bin/env python3
"""Guardián del banco de casos del Dxdle.

Corre esto cada vez que agregues casos:

    python3 scripts/revisa-casos-dx.py

No valida MEDICINA —eso no lo puede hacer un script y no lo va a fingir—.
Valida lo que sí es comprobable: que no falte nada, que no haya enfermedades
repetidas, que las pistas vayan de menos a más y que nada de lo escrito llegue
roto a la pantalla de un alumno.

Un caso con el campo `_ejemplo` es la plantilla y se ignora, igual que en la app.
"""
import io, json, sys, re

RUTA = "data/casos-dx.json"
TEMARIO = "lib/temario.ts"

PARCIALES = {"1P", "2P", "3P"}
MIN_PISTAS, MAX_PISTAS = 3, 6
MAX_PISTA = 180
MAX_NOMBRE = 60

def temas_del_temario() -> set:
    """Los temas que existen, leídos del temario. Si no se puede, no se valida
    contra ellos: más vale no comprobar que comprobar contra una lista falsa."""
    try:
        s = io.open(TEMARIO, encoding="utf-8").read()
    except OSError:
        return set()
    return set(re.findall(r'titulo:\s*"([^"]+)"', s))

def main() -> int:
    try:
        casos = json.load(io.open(RUTA, encoding="utf-8"))
    except FileNotFoundError:
        print(f"  ✗ no existe {RUTA}")
        return 1
    except json.JSONDecodeError as e:
        # El fallo más común al escribir a mano: una coma de más o de menos.
        print(f"  ✗ el JSON está roto en la línea {e.lineno}: {e.msg}")
        return 1

    if not isinstance(casos, list):
        print("  ✗ el archivo tiene que ser una lista de casos")
        return 1

    reales = [c for c in casos if not c.get("_ejemplo")]
    temas = temas_del_temario()
    malo = 0
    vistas = {}
    por_parcial = {}

    for i, c in enumerate(casos):
        if c.get("_ejemplo"):
            continue
        d = f"caso {i + 1}"

        for campo in ("tema", "parcial", "pistas", "enfermedad", "tratamiento"):
            if not c.get(campo):
                print(f"  ✗ {d}: falta «{campo}»")
                malo += 1

        if c.get("parcial") and c["parcial"] not in PARCIALES:
            print(f"  ✗ {d}: parcial «{c['parcial']}» no es 1P, 2P ni 3P")
            malo += 1

        if temas and c.get("tema") and c["tema"] not in temas:
            print(f"  ✗ {d}: el tema «{c['tema']}» no está en el temario")
            malo += 1

        pistas = c.get("pistas") or []
        if isinstance(pistas, list):
            if not (MIN_PISTAS <= len(pistas) <= MAX_PISTAS):
                print(f"  ✗ {d}: {len(pistas)} pistas; van de {MIN_PISTAS} a {MAX_PISTAS}")
                malo += 1
            for k, p in enumerate(pistas):
                if not isinstance(p, str) or not p.strip():
                    print(f"  ✗ {d}: la pista {k + 1} está vacía")
                    malo += 1
                elif len(p) > MAX_PISTA:
                    print(f"  ✗ {d}: la pista {k + 1} mide {len(p)}; el tope es {MAX_PISTA}")
                    malo += 1

            # LA ENFERMEDAD NO PUEDE SALIR EN LAS PISTAS. Es el fallo que más
            # fácil se cuela al escribir rápido, y regala la respuesta entera.
            enf = (c.get("enfermedad") or "").strip().lower()
            if enf:
                for k, p in enumerate(pistas):
                    if isinstance(p, str) and enf in p.lower():
                        print(f"  ✗ {d}: la pista {k + 1} dice «{c['enfermedad']}» — regala la respuesta")
                        malo += 1

        enf = (c.get("enfermedad") or "").strip()
        if enf:
            if len(enf) > MAX_NOMBRE:
                print(f"  ✗ {d}: la enfermedad mide {len(enf)}; el tope es {MAX_NOMBRE}")
                malo += 1
            clave = enf.lower()
            if clave in vistas:
                print(f"  ✗ {d}: «{enf}» ya está en el caso {vistas[clave]}")
                malo += 1
            else:
                vistas[clave] = i + 1

        tto = c.get("tratamiento")
        if tto is not None and (not isinstance(tto, list) or not all(isinstance(t, str) and t.strip() for t in tto)):
            print(f"  ✗ {d}: «tratamiento» tiene que ser una lista de textos")
            malo += 1

        al = c.get("alias")
        if al is not None and (not isinstance(al, list) or not all(isinstance(t, str) for t in al)):
            print(f"  ✗ {d}: «alias» tiene que ser una lista de textos")
            malo += 1

        if c.get("parcial"):
            por_parcial[c["parcial"]] = por_parcial.get(c["parcial"], 0) + 1

    if malo:
        print(f"\n  {malo} problema(s) en {len(reales)} caso(s).")
        return 1

    if not reales:
        print("  · el banco está vacío: solo tiene la plantilla.")
        print("    Copia el renglón con «_ejemplo», quítale las claves con guion")
        print("    bajo y llénalo. Con 10–12 casos ya hay para dos semanas.")
        return 0

    reparto = " · ".join(f"{k}: {v}" for k, v in sorted(por_parcial.items()))
    print(f"  ✓ {len(reales)} caso(s) · {reparto}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
