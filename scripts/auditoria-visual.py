# -*- coding: utf-8 -*-
"""Auditoría del sistema visual de s.ai lab.

Mide cada pantalla contra los tokens reales, no contra la memoria de nadie.
Determinista: la misma entrada da la misma lista, y la lista es COMPLETA.
"""
import io, re, glob, json, sys

RADIOS   = {10,12,16,20,24,28,999}
ESPACIOS = {0,4,8,12,20,32,44,56,72,96,120}
TIPOS    = {11,13,15,19,20,34,56,88}
PESOS    = {300,400,500,700}
TIEMPOS  = {160,180,220,240}

def sin_comentarios(s):
    """Quita comentarios de bloque y de línea para no marcar prosa."""
    s = re.sub(r'/\*.*?\*/', lambda m: '\n'*m.group(0).count('\n'), s, flags=re.S)
    s = re.sub(r'^\s*//.*$', '', s, flags=re.M)
    s = re.sub(r'\{/\*.*?\*/\}', lambda m: '\n'*m.group(0).count('\n'), s, flags=re.S)
    return s

def lineas(s):
    return s.split('\n')

def en_reduccion(s, n, L):
    """¿La línea n cae dentro de un bloque de «prefers-reduced-motion»?

    Ahí el !important es CORRECTO —hay que ganarle a una animación escrita en
    línea— y un :hover sin consulta de medio también, porque lo que hace es
    apagar el efecto, no encenderlo. Marcarlos sería ruido, y una lista con
    ruido no sirve para decidir."""
    ini = s.rfind('prefers-reduced-motion', 0, sum(len(x)+1 for x in L[:n]))
    if ini == -1: return False
    tramo = s[ini:sum(len(x)+1 for x in L[:n])]
    return tramo.count('{') > tramo.count('}')

def revisar(ruta):
    crudo = io.open(ruta, encoding='utf-8').read()
    s = sin_comentarios(crudo)
    L = lineas(s)
    h = []
    def add(cat, n, txt, nota=''):
        h.append({'cat':cat,'linea':n+1,'txt':txt.strip()[:78],'nota':nota})

    for n, l in enumerate(L):
        # 1 · color escrito a mano
        for m in re.finditer(r'#[0-9A-Fa-f]{6}\b|rgba?\(\s*\d+\s*,', l):
            if 'sai-' in l and 'style*=' in l:   # los parches por atributo son a propósito
                continue
            add('color a mano', n, l, m.group(0))
        # 2 · radio fuera de la familia
        for m in re.finditer(r'borderRadius:\s*"?(\d+)', l):
            v = int(m.group(1))
            if v not in RADIOS: add('radio fuera de escala', n, l, str(v))
        for m in re.finditer(r'border-radius:\s*(\d+)px', l):
            v = int(m.group(1))
            if v not in RADIOS: add('radio fuera de escala', n, l, str(v))
        # 3 · espacio fuera de escala
        for prop in ('padding','margin','marginTop','marginBottom','marginLeft',
                     'marginRight','gap','rowGap','columnGap','paddingTop',
                     'paddingBottom','paddingLeft','paddingRight'):
            for m in re.finditer(prop + r':\s*(\d+)\b', l):
                v = int(m.group(1))
                if v not in ESPACIOS: add('espacio fuera de escala', n, l, prop+'='+str(v))
        for m in re.finditer(r'(?:padding|margin|gap):\s*"([^"]+)"', l):
            for num in re.findall(r'(\d+)px', m.group(1)):
                if int(num) not in ESPACIOS:
                    add('espacio fuera de escala', n, l, num+'px')
        # 4 · tipografía
        for m in re.finditer(r'fontSize:\s*"?(\d+(?:\.\d+)?)', l):
            v = float(m.group(1))
            if v not in TIPOS: add('tipo fuera de escala', n, l, str(v))
        for m in re.finditer(r'font-size:\s*(\d+(?:\.\d+)?)px', l):
            v = float(m.group(1))
            if v not in TIPOS: add('tipo fuera de escala', n, l, str(v))
        for m in re.finditer(r'fontWeight:\s*"?(\d{3})', l):
            if int(m.group(1)) not in PESOS: add('peso fuera de escala', n, l, m.group(1))
        for m in re.finditer(r'font-weight:\s*(\d{3})', l):
            if int(m.group(1)) not in PESOS: add('peso fuera de escala', n, l, m.group(1))
        # 5 · duración
        for m in re.finditer(r'(\d*\.?\d+)m?s\b', l):
            if 'sai-tiempo' in l or 'infinite' in l: continue
            t = m.group(1); ms = float(t)*1000 if ('.' in t or 'ms' not in m.group(0)) else float(t)
            if 'ms' in m.group(0): ms = float(t)
            if ms in (0,) or ms > 3000: continue
            if ms not in TIEMPOS: add('duración fuera de escala', n, l, m.group(0))
        # 5b · curva ajena
        for m in re.finditer(r'cubic-bezier\(([^)]+)\)', l):
            if m.group(1).replace(' ','') != '.2,.6,.2,1':
                add('curva ajena al sistema', n, l, m.group(0))
        # 6 · toque chico
        for m in re.finditer(r'minHeight:\s*(\d+)', l):
            if int(m.group(1)) < 44: add('toque menor a 44', n, l, m.group(1))
        # 7 · important
        if '!important' in l and not en_reduccion(s, n, L):
            add('!important fuera de menos-movimiento', n, l)
        # 8 · hoja como hijo de texto
        if '<style>{' in l: add('hoja sin __html (hidratación)', n, l)

    # 9 · hover sin consulta de medio
    for m in re.finditer(r':hover', s):
        ini = s.rfind('@media', 0, m.start())
        bloque = s[ini:m.start()] if ini != -1 else ''
        n = s[:m.start()].count('\n')
        if ('hover: hover' not in bloque and 'hover:hover' not in bloque
                and not en_reduccion(s, n, L)):
            add('hover sin @media (hover:hover)', n, L[n] if n < len(L) else '')
    return h

todo = {}
for ruta in sorted(glob.glob('components/app/*.tsx')):
    hs = revisar(ruta)
    if hs: todo[ruta] = hs

io.open('/private/tmp/claude-501/-Users-sairammg/ade71d2a-5c4f-49c5-a260-d5638c79e726/scratchpad/auditoria.json','w',encoding='utf-8').write(
    json.dumps(todo, ensure_ascii=False, indent=1))

cats = {}
for r, hs in todo.items():
    for x in hs: cats[x['cat']] = cats.get(x['cat'],0)+1
print("TOTAL DE HALLAZGOS:", sum(cats.values()), "en", len(todo), "pantallas\n")
print("por categoría:")
for c,v in sorted(cats.items(), key=lambda x:-x[1]):
    print("  %-38s %s" % (c, v))
print("\npor pantalla (peores 14):")
for r, hs in sorted(todo.items(), key=lambda x:-len(x[1]))[:14]:
    print("  %-34s %s" % (r.replace('components/app/','').replace('.tsx',''), len(hs)))
