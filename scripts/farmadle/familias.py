# Catálogo de familias farmacológicas para la pregunta 1 (autocompletado y respuestas aceptadas).
# clave = nombre canónico; valor = alias aceptados (se comparan normalizados: sin acentos, minúsculas, α→alfa, β→beta)

FAMILIAS = {
    # --- SNA ---
    "Catecolaminas (simpaticomiméticos de acción directa)": [
        "catecolaminas", "catecolaminas endógenas", "simpaticomiméticos", "agonistas adrenérgicos",
        "simpaticomiméticos de acción directa", "adrenérgicos", "agonistas adrenérgicos directos"],
    "Agonistas β no selectivos": [
        "agonistas beta no selectivos", "agonista beta", "agonistas beta", "agonistas beta 1 y beta 2",
        "simpaticomiméticos beta", "agonistas adrenérgicos", "simpaticomiméticos"],
    "Agonistas β1 (inotrópicos adrenérgicos)": [
        "agonistas beta 1", "agonista beta1", "inotrópicos", "inotrópico adrenérgico", "simpaticomiméticos beta 1",
        "agonistas beta", "agonistas adrenérgicos", "simpaticomiméticos"],
    "Agonistas β2 de acción corta (SABA)": [
        "saba", "agonistas beta 2 de acción corta", "beta 2 agonistas", "agonistas beta 2", "broncodilatadores beta 2",
        "simpaticomiméticos beta 2", "agonistas beta 2 selectivos", "beta 2 agonistas de acción corta", "agonistas beta"],
    "Agonistas β2 de acción larga (LABA)": [
        "laba", "agonistas beta 2 de acción larga", "agonistas beta 2 de acción prolongada", "beta 2 agonistas de acción larga",
        "agonistas beta 2", "beta 2 agonistas", "agonistas beta"],
    "Agonistas β3": ["agonistas beta 3", "agonista beta3", "beta 3 agonista", "agonistas beta"],
    "Agonistas α1": [
        "agonistas alfa 1", "agonista alfa1", "alfa 1 agonistas", "vasopresores alfa", "descongestionantes alfa adrenérgicos",
        "simpaticomiméticos alfa 1", "agonistas alfa", "agonistas adrenérgicos alfa", "vasoconstrictores alfa 1"],
    "Agonistas α2 centrales": [
        "agonistas alfa 2", "agonista alfa2 central", "simpaticolíticos centrales", "antihipertensivos de acción central",
        "alfa 2 agonistas", "agonistas alfa 2 centrales", "antihipertensivos centrales"],
    "Estimulantes del SNC (anfetamínicos)": [
        "psicoestimulantes", "estimulantes", "anfetamínicos", "anfetaminas", "simpaticomiméticos de acción indirecta",
        "estimulantes del sistema nervioso central", "estimulantes anfetamínicos"],
    "Alfabloqueadores no selectivos (antagonistas α1/α2)": [
        "alfabloqueadores no selectivos", "antagonistas alfa no selectivos", "bloqueadores alfa no selectivos",
        "alfabloqueadores", "antagonistas alfa", "bloqueadores alfa", "alfa bloqueadores", "simpaticolíticos alfa"],
    "Alfabloqueadores α1 selectivos": [
        "alfabloqueadores selectivos", "antagonistas alfa 1", "bloqueadores alfa 1", "antagonistas alfa 1 selectivos",
        "alfa 1 bloqueadores", "zosinas", "alfabloqueadores", "bloqueadores alfa", "alfa bloqueadores", "antagonistas alfa"],
    "Inhibidores de la síntesis de catecolaminas": [
        "inhibidores de la tirosina hidroxilasa", "simpaticolíticos de acción indirecta", "inhibidor de síntesis de catecolaminas",
        "simpaticolíticos indirectos"],
    "Betabloqueadores no selectivos": [
        "betabloqueadores no selectivos", "beta bloqueadores no selectivos", "antagonistas beta no selectivos",
        "betabloqueadores", "beta bloqueadores", "antagonistas beta", "bloqueadores beta", "betabloqueadores de primera generación",
        "beta bloqueadores no selectivos", "simpaticolíticos beta"],
    "Betabloqueadores β1 selectivos (cardioselectivos)": [
        "betabloqueadores selectivos", "betabloqueadores cardioselectivos", "beta 1 bloqueadores", "antagonistas beta 1",
        "bloqueadores beta 1", "betabloqueadores", "beta bloqueadores", "antagonistas beta", "betabloqueadores de segunda generación",
        "betabloqueadores beta 1 selectivos", "cardioselectivos", "simpaticolíticos beta"],
    "Betabloqueadores con bloqueo α (tercera generación)": [
        "betabloqueadores de tercera generación", "betabloqueadores con acción alfa", "bloqueadores alfa y beta",
        "antagonistas alfa y beta", "betabloqueadores mixtos", "alfa-beta bloqueadores", "betabloqueadores", "beta bloqueadores",
        "antagonistas beta", "betabloqueadores vasodilatadores", "simpaticolíticos beta"],
    "Agonistas muscarínicos directos (colinomiméticos)": [
        "agonistas muscarínicos", "parasimpaticomiméticos", "parasimpaticomiméticos de acción directa", "colinérgicos",
        "colinomiméticos", "ésteres de colina", "esteres de colina", "alcaloides colinomiméticos", "agonistas colinérgicos",
        "colinérgicos directos", "agonistas colinérgicos directos"],
    "Inhibidores de la acetilcolinesterasa (anticolinesterásicos)": [
        "anticolinesterásicos", "anticolinesterasicos", "inhibidores de acetilcolinesterasa", "inhibidores de la colinesterasa",
        "parasimpaticomiméticos de acción indirecta", "parasimpaticomiméticos", "colinérgicos indirectos", "anticolinesterasas",
        "colinérgicos", "inhibidores de colinesterasa"],
    "Antimuscarínicos (parasimpaticolíticos)": [
        "antimuscarínicos", "antimuscarinicos", "anticolinérgicos", "anticolinergicos", "parasimpaticolíticos",
        "antagonistas muscarínicos", "bloqueadores muscarínicos", "antagonistas colinérgicos", "anticolinérgicos antimuscarínicos"],
    # --- Unidad 1 (fármacos ejemplo) ---
    "Glucósidos cardiacos (digitálicos)": ["digitálicos", "glucósidos cardiacos", "glucosidos cardiacos", "digitalicos", "inotrópicos digitálicos", "glucósidos digitálicos"],
    "Antimicóticos azólicos": ["azoles", "azólicos", "imidazoles", "antifúngicos azólicos", "antimicóticos", "antifúngicos", "triazoles"],
    "Hormonas tiroideas": ["hormona tiroidea", "hormonas tiroideas", "reemplazo tiroideo", "tiroideos"],
    "Anticoagulantes antagonistas de la vitamina K (cumarínicos)": ["cumarínicos", "cumarinicos", "antagonistas de vitamina k", "anticoagulantes orales", "anticoagulantes", "warfarínicos", "antivitamina k"],
    "Antidiarreicos opioides": ["antidiarreicos", "opioides periféricos", "opioides antidiarreicos", "opioides", "antimotilidad"],
    "Barbitúricos": ["barbituricos", "anestésicos barbitúricos", "anestésicos intravenosos", "hipnóticos barbitúricos"],
    "Antiagregantes inhibidores de P2Y12 (tienopiridinas)": ["tienopiridinas", "inhibidores de p2y12", "antiagregantes plaquetarios", "antiagregantes", "antiplaquetarios", "inhibidores del receptor p2y12"],
    "Anticonvulsivantes bloqueadores de canales de sodio": ["anticonvulsivantes", "antiepilépticos", "antiepilepticos", "bloqueadores de canales de sodio", "hidantoínas", "hidantoinas", "iminostilbenos", "anticonvulsivos", "antiepilépticos bloqueadores de sodio"],
    "Alcalinizantes (sales alcalinas)": ["alcalinizantes", "alcalinizantes urinarios", "sales alcalinas", "buffers", "amortiguadores", "álcalis", "alcalis"],
    "Antagonistas opioides": ["antagonistas de opioides", "antagonista opioide", "antídotos de opioides", "antagonistas del receptor mu", "antagonistas mu"],
    "Opioides agonistas parciales": ["agonistas parciales opioides", "opioides", "agonistas-antagonistas opioides", "opioides de acción mixta", "agonista parcial mu", "opioides agonistas parciales", "agonistas parciales"],
    "AINE (salicilatos)": ["aine", "aines", "salicilatos", "antiinflamatorios no esteroideos", "antiagregantes", "analgésicos no opioides", "antiinflamatorios"],
    "Nitratos orgánicos": ["nitratos", "vasodilatadores nitratos", "antianginosos", "donadores de óxido nítrico", "vasodilatadores", "nitrovasodilatadores"],
    "Benzodiacepinas": ["benzodiacepinas", "benzodiazepinas", "bzd", "ansiolíticos", "sedantes", "hipnóticos"],
    "Penicilinas (betalactámicos)": ["penicilinas", "betalactámicos", "betalactamicos", "antibióticos betalactámicos", "antibióticos", "penicilina"],
    "Inhibidores de la fosfodiesterasa 5": ["inhibidores de pde5", "inhibidores de fosfodiesterasa", "ipde5", "inhibidores de la pde5", "fármacos para disfunción eréctil", "inhibidores de fosfodiesterasa 5"],
    "Antipalúdicos (8-aminoquinolinas)": ["antipalúdicos", "antimaláricos", "antimalaricos", "8-aminoquinolinas", "aminoquinolinas", "antipaludicos"],
    # --- Unidad 3 (SNC) ---
    "Anticonvulsivantes de amplio espectro (valproato)": ["valproato", "ácidos grasos anticonvulsivantes", "anticonvulsivantes", "antiepilépticos", "anticonvulsivantes de amplio espectro", "estabilizadores del ánimo"],
    "Succinimidas (bloqueadores de canales de calcio tipo T)": ["succinimidas", "bloqueadores de canales de calcio tipo t", "anticonvulsivantes", "antiepilépticos", "antiausencias"],
    "Análogos de GABA (gabapentinoides)": ["gabapentinoides", "análogos de gaba", "analogos de gaba", "ligandos alfa 2 delta", "anticonvulsivantes", "antiepilépticos", "antineuríticos"],
    "Inhibidores de la GABA-transaminasa": ["inhibidores de gaba transaminasa", "anticonvulsivantes gabaérgicos", "anticonvulsivantes", "antiepilépticos", "análogos de gaba"],
    "Anticonvulsivantes ligandos de SV2A": ["ligandos de sv2a", "sv2a", "anticonvulsivantes", "antiepilépticos", "racetamos"],
    "Anticonvulsivantes de mecanismo múltiple": ["anticonvulsivantes", "antiepilépticos", "sulfamatos", "anticonvulsivantes de amplio espectro"],
    "Anestésicos locales tipo amida": ["amidas", "anestésicos locales amida", "anestésicos locales", "anestesicos locales", "bloqueadores de canales de sodio", "anestésicos"],
    "Anestésicos locales tipo éster": ["ésteres", "esteres", "anestésicos locales éster", "anestésicos locales", "anestesicos locales", "anestésicos"],
    "Anestésicos intravenosos (hipnóticos GABAérgicos)": ["anestésicos intravenosos", "anestesicos intravenosos", "anestésicos generales", "hipnóticos intravenosos", "inductores anestésicos", "anestésicos parenterales", "anestésicos"],
    "Anestésicos disociativos (antagonistas NMDA)": ["anestésicos disociativos", "antagonistas nmda", "antagonistas del receptor nmda", "anestésicos intravenosos", "anestésicos generales", "anestésicos"],
    "Inhibidores selectivos de la recaptura de serotonina (ISRS)": ["isrs", "inhibidores selectivos de la recaptura de serotonina", "inhibidores de recaptura de serotonina", "antidepresivos", "antidepresivos de segunda generación", "ssri"],
    "Inhibidores de la recaptura de serotonina y noradrenalina (IRSN, duales)": ["irsn", "duales", "antidepresivos duales", "inhibidores de recaptura de serotonina y noradrenalina", "antidepresivos", "snri", "inhibidores duales"],
    "Antidepresivos atípicos": ["atípicos", "antidepresivos atipicos", "antidepresivos", "antidepresivos de segunda generación", "tetracíclicos", "nassa", "inhibidores de recaptura de dopamina y noradrenalina"],
    "Antidepresivos tricíclicos": ["tricíclicos", "triciclicos", "atc", "antidepresivos triciclicos", "antidepresivos", "antidepresivos de primera generación", "tca"],
    "Inhibidores de la monoaminooxidasa (IMAO)": ["imao", "imaos", "inhibidores de la mao", "inhibidores de monoaminooxidasa", "antidepresivos", "antidepresivos de primera generación", "maoi"],
    "Estabilizadores del ánimo (litio)": ["litio", "estabilizadores del ánimo", "estabilizadores del animo", "estabilizadores del estado de ánimo", "antimaniacos", "sales de litio"],
    "Antagonistas de benzodiacepinas": ["antagonista de benzodiacepinas", "antagonistas del receptor gaba a", "antídoto de benzodiacepinas", "antagonista gaba", "antagonistas de benzodiazepinas"],
    "Fármacos Z (hipnóticos no benzodiacepínicos)": ["fármacos z", "farmacos z", "compuestos z", "hipnóticos no benzodiacepínicos", "hipnóticos", "agonistas no benzodiacepínicos del gaba a", "z drugs"],
    "Agonistas de receptores de melatonina": ["agonistas de melatonina", "agonistas mt1 mt2", "análogos de melatonina", "hipnóticos", "melatoninérgicos"],
    "Azapironas (agonistas parciales 5-HT1A)": ["azapironas", "agonistas parciales 5-ht1a", "agonistas 5ht1a", "ansiolíticos no benzodiacepínicos", "ansiolíticos", "ansioliticos", "agonistas serotoninérgicos"],
    "Antihistamínicos H1 de primera generación": ["antihistamínicos", "antihistaminicos", "antihistamínicos h1", "antagonistas h1", "antihistamínicos de primera generación", "antihistamínicos sedantes"],
    # --- Unidad 4 (inflamación, dolor y alergia) ---
    "Analgésicos no opioides (paraaminofenol)": ["paraaminofenol", "para-aminofenol", "analgésicos no opioides", "analgésicos antipiréticos", "analgesicos no opioides", "aine", "aines"],
    "AINE derivados del ácido propiónico": ["derivados del ácido propiónico", "propiónicos", "propionicos", "aine", "aines", "antiinflamatorios no esteroideos", "aine no selectivos", "profenos"],
    "AINE derivados del ácido acético": ["derivados del ácido acético", "acéticos", "aceticos", "aine", "aines", "antiinflamatorios no esteroideos", "aine no selectivos", "indolacéticos", "fenilacéticos"],
    "AINE selectivos de COX-2 (coxibs)": ["coxibs", "coxib", "inhibidores selectivos de cox-2", "inhibidores de cox 2", "aine selectivos", "aine", "aines", "antiinflamatorios no esteroideos"],
    "AINE derivados del ácido enólico (oxicams)": ["oxicams", "oxicam", "derivados del ácido enólico", "enólicos", "aine", "aines", "antiinflamatorios no esteroideos"],
    "Pirazolonas (metamizol)": ["pirazolonas", "pirazolona", "dipirona", "analgésicos pirazolónicos", "aine", "aines", "analgésicos no opioides"],
    "AINE fenamatos": ["fenamatos", "fenamato", "derivados del ácido antranílico", "antranílicos", "aine", "aines", "antiinflamatorios no esteroideos"],
    "Antigotosos antiinflamatorios (colchicina)": ["colchicina", "antigotosos", "antiinflamatorios antigotosos", "alcaloides antimitóticos", "antimitóticos", "fármacos para la gota"],
    "Inhibidores de la xantina oxidasa": ["inhibidores de xantina oxidasa", "hipouricemiantes", "inhibidores de la síntesis de urato", "antigotosos", "fármacos para la gota", "inhibidores de xantino oxidasa"],
    "Uricosúricos": ["uricosuricos", "agentes uricosúricos", "hipouricemiantes", "inhibidores de urat1", "antigotosos", "fármacos para la gota"],
    "Uricasas recombinantes": ["uricasas", "uricasa", "urato oxidasa", "urato oxidasa recombinante", "hipouricemiantes", "antigotosos", "enzimas uricolíticas"],
    "Diuréticos tiazídicos": ["tiazidas", "tiazídicos", "tiazidicos", "diuréticos tiazídicos", "diuréticos", "diureticos", "diuréticos del túbulo distal", "antihipertensivos"],
    "Opioides agonistas potentes": ["opioides", "opiáceos", "opiaceos", "agonistas opioides", "agonistas mu", "opioides potentes", "opioides fuertes", "agonistas opioides potentes", "analgésicos opioides", "narcóticos", "tercer escalón"],
    "Opioides agonistas débiles (segundo escalón)": ["opioides débiles", "opioides debiles", "opioides menores", "opioides", "agonistas opioides", "analgésicos opioides", "segundo escalón", "opioides moderados"],
    "Opioides agonistas-antagonistas mixtos": ["agonistas antagonistas", "agonistas-antagonistas", "opioides mixtos", "agonistas kappa", "agonistas parciales", "opioides", "analgésicos opioides", "agonistas kappa antagonistas mu"],
    "Antitusivos de acción central": ["antitusivos", "antitusígenos", "antitusigenos", "antitusivos centrales", "supresores de la tos", "antagonistas nmda"],
    "Antihistamínicos H1 de segunda generación": ["antihistamínicos de segunda generación", "antihistaminicos de segunda generacion", "antihistamínicos no sedantes", "antihistamínicos", "antihistaminicos", "antagonistas h1", "antihistamínicos h1"],
    "Antagonistas H2": ["antagonistas h2", "anti h2", "anti-h2", "bloqueadores h2", "antihistamínicos h2", "antisecretores", "antiulcerosos", "antagonistas del receptor h2"],
    # --- Unidad 5 (renal y presión arterial) ---
    "Inhibidores de la anhidrasa carbónica": ["inhibidores de anhidrasa carbónica", "inhibidores de la anhidrasa carbonica", "diuréticos del túbulo proximal", "diuréticos", "diureticos", "sulfonamidas diuréticas"],
    "Diuréticos osmóticos": ["osmóticos", "osmoticos", "diuréticos osmóticos", "diureticos osmoticos", "agentes osmóticos", "diuréticos", "diureticos"],
    "Diuréticos de asa": ["diuréticos de asa", "diureticos de asa", "diuréticos del asa", "de asa", "diuréticos de techo alto", "diuréticos potentes", "diuréticos", "diureticos", "inhibidores del cotransportador na k 2cl"],
    "Antagonistas del receptor de mineralocorticoides": ["antagonistas de aldosterona", "antagonistas de la aldosterona", "antialdosterónicos", "antialdosteronicos", "antagonistas de mineralocorticoides", "ahorradores de potasio", "diuréticos ahorradores de potasio", "diuréticos", "diureticos", "arm"],
    "Ahorradores de potasio (bloqueadores de ENaC)": ["ahorradores de potasio", "ahorradores de k", "bloqueadores de enac", "inhibidores de enac", "bloqueadores del canal de sodio epitelial", "diuréticos ahorradores de potasio", "diuréticos", "diureticos"],
    "Inhibidores de SGLT2 (gliflozinas)": ["gliflozinas", "glifozinas", "inhibidores de sglt2", "inhibidores del cotransportador sodio glucosa", "isglt2", "sglt2", "antidiabéticos orales", "hipoglucemiantes"],
    "Antagonistas de vasopresina (vaptanos)": ["vaptanos", "vaptanes", "antagonistas de vasopresina", "antagonistas de adh", "antagonistas del receptor v2", "acuaréticos", "acuareticos", "antagonistas de la hormona antidiurética"],
    "Péptidos natriuréticos e inhibidores de neprilisina": ["péptidos natriuréticos", "peptidos natriureticos", "agonistas del péptido natriurético", "inhibidores de neprilisina", "arni", "inhibidor de neprilisina y receptor de angiotensina", "bnp recombinante"],
    "Inhibidores de la enzima convertidora de angiotensina (IECA)": ["ieca", "iecas", "inhibidores de la eca", "inhibidores de eca", "inhibidores de la enzima convertidora", "priles", "antihipertensivos", "bloqueadores del sistema renina angiotensina"],
    "Antagonistas del receptor AT1 de angiotensina II (ARA II)": ["ara ii", "ara 2", "ara-ii", "araii", "sartanes", "sartanas", "antagonistas de angiotensina ii", "bloqueadores del receptor de angiotensina", "brа", "antihipertensivos", "bloqueadores del sistema renina angiotensina"],
    "Inhibidores directos de renina": ["inhibidores de renina", "inhibidor directo de renina", "bloqueadores de renina", "antihipertensivos", "bloqueadores del sistema renina angiotensina"],
    "Calcioantagonistas dihidropiridínicos": ["dihidropiridinas", "dihidropiridínicos", "dihidropiridinicos", "calcioantagonistas", "calcio antagonistas", "bloqueadores de canales de calcio", "antagonistas de calcio", "antagonistas del calcio", "bcc", "dipinas", "antihipertensivos"],
    "Calcioantagonistas no dihidropiridínicos": ["no dihidropiridinas", "no dihidropiridínicos", "no dihidropiridinicos", "calcioantagonistas", "calcio antagonistas", "bloqueadores de canales de calcio", "antagonistas de calcio", "antagonistas del calcio", "bcc", "antiarrítmicos clase iv", "fenilalquilaminas", "benzotiazepinas"],
    "Vasodilatadores directos": ["vasodilatadores", "vasodilatadores directos", "vasodilatadores arteriales", "vasodilatadores de acción directa", "antihipertensivos", "activadores de canales de potasio", "donadores de óxido nítrico"],
    "Depletores de catecolaminas (reserpina)": ["depletores de catecolaminas", "bloqueadores adrenérgicos", "inhibidores de vmat2", "alcaloides de rauwolfia", "simpaticolíticos", "simpaticoliticos", "antihipertensivos", "bloqueadores de neurona adrenérgica"],
}

# Nombres genéricos que también aparecen en el autocompletado (nivel "familia grande")
FAMILIAS_GENERICAS = [
    "Simpaticomiméticos", "Simpaticolíticos", "Parasimpaticomiméticos", "Parasimpaticolíticos",
    "Betabloqueadores", "Alfabloqueadores", "Anticolinérgicos", "Agonistas adrenérgicos", "Antagonistas adrenérgicos",
    "Colinérgicos", "Anticolinesterásicos", "Opioides", "Anticonvulsivantes", "Anticoagulantes", "Antiagregantes",
    "Antibióticos", "Antimicóticos", "Vasodilatadores", "Antihipertensivos", "Analgésicos",
    "Antidepresivos", "Ansiolíticos", "Hipnóticos", "Anestésicos locales", "Anestésicos generales", "Antiepilépticos",
    "AINE", "Antiinflamatorios no esteroideos", "Antigotosos", "Hipouricemiantes", "Opioides", "Antitusivos", "Antihistamínicos", "Diuréticos",
    "Calcioantagonistas", "Bloqueadores del sistema renina-angiotensina", "Sartanes", "Vasodilatadores", "Ahorradores de potasio",
]

PREGUNTA_FAMILIA = "Ante la sospecha diagnóstica, ¿a qué familia pertenece el fármaco?"
PREGUNTA_FARMACO = "¿Cuál es el fármaco?"
