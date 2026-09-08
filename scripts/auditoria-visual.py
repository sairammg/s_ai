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
# 40 es el PASO del escalonado, no una duración: es el que usa «Escalonado»
# en «movimiento.tsx». Se declara aquí para que no salga como hallazgo.
TIEMPOS  = {40,160,180,220,240}

def sin_comentarios(s):
    """Vacía los comentarios SIN mover una sola línea de sitio.

    La versión anterior los sustituía por saltos de línea y perdía una línea
    por cada comentario de bloque: un comentario de N líneas contiene N-1
    saltos, así que la primera y la última se fundían en una. El resultado era
    que TODOS los números de línea del informe salían corridos —tres o cuatro
    de más—, y una auditoría que señala la línea equivocada no sirve para nada.

    Ahora se vacía carácter a carácter conservando los saltos: el archivo mide
    exactamente lo mismo y cada hallazgo cae donde dice que cae.
    """
    fuera = []
    def vaciar(m):
        return ''.join(c if c == '\n' else ' ' for c in m.group(0))
    s = re.sub(r'/\*.*?\*/', vaciar, s, flags=re.S)
    s = re.sub(r'^(\s*)//.*$', lambda m: m.group(1), s, flags=re.M)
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

        # ── TERNARIOS ────────────────────────────────────────────────────────
        # `padding: manda ? "20px 20px" : "16px 18px"` se le escapaba a todo lo
        # de arriba, porque esos patrones exigen que el valor venga pegado a los
        # dos puntos. Un valor dentro de un ternario es tan valor como los
        # demás — y ahí es justo donde se esconden, porque son los estados.
        # Encontrado a ojo en «temario.tsx» DESPUÉS de que el informe dijera
        # cero hallazgos en ese archivo.
        if re.search(r'\b(padding|margin|gap|marginTop|marginBottom|paddingTop|paddingBottom)\w*:', l):
            for cad in re.findall(r'"((?:\d+px\s*)+)"', l):
                for num in re.findall(r'(\d+)px', cad):
                    if int(num) not in ESPACIOS:
                        add('espacio fuera de escala (ternario)', n, l, num+'px')
            for a, b in re.findall(r'\w*(?:padding|margin|gap)\w*:\s*[^,;]*?\?\s*(\d+)\s*:\s*(\d+)', l):
                for num in (a, b):
                    if int(num) not in ESPACIOS:
                        add('espacio fuera de escala (ternario)', n, l, num)
        for a, b in re.findall(r'fontSize:\s*[^,;]*?\?\s*"?(\d+(?:\.\d+)?)"?\s*:\s*"?(\d+(?:\.\d+)?)"?', l):
            for num in (a, b):
                if float(num) not in TIPOS:
                    add('tipo fuera de escala (ternario)', n, l, num)
        for a, b in re.findall(r'borderRadius:\s*[^,;]*?\?\s*(\d+)\s*:\s*(\d+)', l):
            for num in (a, b):
                if int(num) not in RADIOS:
                    add('radio fuera de escala (ternario)', n, l, num)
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
            # «1s linear» en la barra del contrarreloj NO es una transición
            # de interfaz: es el tic del reloj, y tiene que durar exactamente
            # lo que dura un segundo. Una cadencia no se ajusta a la escala.
            if 'linear' in l: continue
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
# El alcance: TODO lo que pinta pantalla y es nuestro.
#
# Antes era solo «components/app/*.tsx», y eso dejaba fuera «app/page.tsx» —la
# pantalla de entrada, la primera que ve cualquier alumno— y las rutas de
# «app/auth/». Un informe que dice «cero hallazgos» mientras no mira la
# portada no está diciendo la verdad; solo está diciendo dónde miró.
#
# «components/sai/» queda fuera A PROPÓSITO: es el paquete V3.6 y no se toca.
ARCHIVOS = sorted(
    set(glob.glob('components/app/*.tsx'))
    | set(glob.glob('app/**/*.tsx', recursive=True))
)

for ruta in ARCHIVOS:
    hs = revisar(ruta)
    if hs: todo[ruta] = hs

# El informe completo va al directorio temporal del sistema: la ruta fija de
# antes apuntaba al scratchpad de una sesión que ya no existe y el script
# reventaba al escribir, con los hallazgos ya calculados y sin enseñar.
import os, tempfile
io.open(os.path.join(tempfile.gettempdir(), 'auditoria.json'),'w',encoding='utf-8').write(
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
