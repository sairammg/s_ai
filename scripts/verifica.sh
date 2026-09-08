#!/usr/bin/env bash
# Todo lo que hay que pasar antes de dar algo por bueno, en el orden correcto.
#
#   ./scripts/verifica.sh
#
# EL ORDEN IMPORTA, y por eso existe este archivo. `revisa-estilos.py` caza la
# comilla invertida dentro de una plantilla literal —el error que más veces se
# ha cometido en este repo— y lo dice con el archivo y la línea. `tsc` caza lo
# mismo, pero lo reporta como «',' expected» treinta líneas más abajo, y hay
# que ir a buscarlo. Correr primero el barato y específico ahorra el viaje.
set -u
fallo=0

echo "── hojas en plantilla ──────────────────────────────"
python3 scripts/revisa-estilos.py || fallo=1

echo
echo "── tokens y contraste ──────────────────────────────"
python3 scripts/auditoria-visual.py | tail -n +1 | head -8 || fallo=1

echo
echo "── banco del caso del día ──────────────────────────"
python3 scripts/revisa-casos-dx.py || fallo=1

echo
echo "── banco del farmadle ──────────────────────────────"
python3 scripts/farmadle/casos_a_jsonl.py scripts/farmadle | tail -n 2 || fallo=1

echo
echo "── tipos ───────────────────────────────────────────"
if npx tsc --noEmit; then echo "  ✓ sin errores"; else fallo=1; fi

echo
if [ "$fallo" -eq 0 ]; then echo "✓ todo limpio"; else echo "✗ hay algo que arreglar"; fi
exit "$fallo"
