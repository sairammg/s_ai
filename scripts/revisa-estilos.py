"""Guardián de hojas de estilo en plantilla. Correr antes de cada tsc.

Vigila DOS cosas:

  1. Acentos graves sin escapar dentro de la plantilla: cierran la cadena a
     media hoja y el archivo deja de compilar. Los comentarios de estas hojas
     usan comillas angulares. Me costó cuatro veces.

  2. Que la hoja se monte con __html y no como hijo de texto. Como texto,
     React escapa & < > " y ' en el servidor y no en el cliente: dos hojas
     distintas, hidratación rota, raíz repintada en el navegador. Compila y se
     ve bien, así que se queda años. La explicación larga está en
     `components/app/boton-vivo.tsx`.

panel.tsx ESTUVO excluido mientras Sairam pidió no tocarlo. Ya no: lo pidió
reescrito entero —«hazlo lo más minimalista posible»— así que entra al guardián
como todos. Una exención que sobrevive al motivo que la creó es una zona ciega.
"""
import io, re, glob, sys

FUERA: set[str] = set()
PLANTILLAS = [re.compile(r'<style[^>]*__html: `(.*?)` \}\} />', re.S),
              re.compile(r'^const [A-Z_]+ = `(.*?)`;$', re.S | re.M)]
GRAVE = re.compile(r'(?<!\\)`')
TEXTO = re.compile(r'<style>\{')

malo = 0
for p in sorted(glob.glob('components/**/*.tsx', recursive=True)):
    s = io.open(p, encoding='utf-8').read()
    for m in TEXTO.finditer(s):
        ln = s[:m.start()].count('\n') + 1
        etiqueta = "PENDIENTE (excluido)" if p in FUERA else "HOJA COMO TEXTO"
        print(f"  [{etiqueta}] {p}:{ln}")
        if p not in FUERA:
            malo += 1
    for pat in PLANTILLAS:
        for m in pat.finditer(s):
            ini = s[:m.start(1)].count('\n') + 1
            for j, l in enumerate(m.group(1).split('\n')):
                if GRAVE.search(l):
                    print(f"  [ACENTO GRAVE] {p}:{ini+j}  {l.strip()[:70]}")
                    malo += 1
print("PROBLEMAS:", malo)
sys.exit(1 if malo else 0)
