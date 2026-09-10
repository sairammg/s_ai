# Tablas comparativas por familia para la ventana "Fármaco / Familia" del prototipo.
# Cada fila: Fármaco | Rasgo distintivo | Uso clave | Ojo con
COLUMNAS = ["Fármaco", "Rasgo distintivo", "Uso clave", "Ojo con"]

GG = "Goodman & Gilman, Las bases farmacológicas de la terapéutica, 14.ª ed."
KZ = "Katzung, Farmacología básica y clínica, 16.ª ed."
NOTAS = "Notas de clase de Farmacología UANL (Mely / Mariana)"

TABLAS = {
"Glucósidos cardiacos (digitálicos)": ("""
Digoxina | Inhibe la ATPasa Na+/K+; índice terapéutico ~3; eliminación renal | Control de frecuencia en FA con IC; inotrópico | Hipokalemia, ERC, amiodarona; antídoto Fab
Digitoxina | Metabolismo hepático, vida media 7 días | Alternativa en falla renal (casi no disponible) | Acumulación prolongada""", [NOTAS + " — T01", GG + " (Tratamiento de la insuficiencia cardiaca)", KZ + " (Fármacos usados en insuficiencia cardiaca)"]),

"Antimicóticos azólicos": ("""
Ketoconazol | Imidazol oral; necesita pH ácido; inhibe esteroidogénesis | En desuso (hepatotoxicidad) | Omeprazol y antiácidos reducen absorción; ginecomastia
Fluconazol | Triazol hidrosoluble, absorción independiente del pH, penetra LCR | Candidiasis, criptococosis | Inhibe CYP2C9 (warfarina), QT
Itraconazol | Cápsula necesita ácido; solución no; inotrópico negativo | Histoplasmosis, onicomicosis | Insuficiencia cardiaca
Voriconazol | Triazol de espectro amplio | Aspergilosis invasiva | Alteraciones visuales, fototoxicidad""", [NOTAS + " — T01", GG + " (Antimicóticos)", KZ + " (Antimicóticos)"]),

"Hormonas tiroideas": ("""
Levotiroxina (T4) | Vida media 7 días; una toma en ayuno | Hipotiroidismo (elección) | Calcio, hierro, café y IBP bajan absorción; ajustar por TSH a las 6–8 semanas
Liotironina (T3) | Vida media 1 día, inicio rápido | Coma mixedematoso, supresión breve | Más cardiotoxicidad""", [NOTAS + " — T01", GG + " (Tiroides y fármacos antitiroideos)", KZ + " (Fármacos tiroideos y antitiroideos)"]),

"Anticoagulantes antagonistas de la vitamina K (cumarínicos)": ("""
Warfarina | Antagonista de vitamina K; 99 % unida a albúmina; CYP2C9 (isómero S) | Válvulas mecánicas, FA, TEV | INR; sulfas, amiodarona, metronidazol la potencian; teratógena; antídoto fitomenadiona
Acenocumarol | Vida media más corta (8–11 h) | Igual que warfarina en Europa/México | INR más inestable
Rivaroxabán / apixabán | Inhibidores directos del factor Xa; sin INR | FA no valvular, TEV | No en válvulas mecánicas; andexanet como antídoto""", [NOTAS + " — T02", GG + " (Coagulación sanguínea y anticoagulantes)", KZ + " (Fármacos usados en trastornos de la coagulación)"]),

"Antidiarreicos opioides": ("""
Loperamida | Agonista µ periférico; la glucoproteína P la expulsa del SNC | Diarrea aguda no infecciosa | Menores de 2 años (BHE inmadura), disentería; a megadosis, QT y torsades
Difenoxilato (+ atropina) | Agonista µ con atropina para evitar abuso | Diarrea | Efectos anticolinérgicos; requiere receta
Racecadotrilo | Inhibidor de encefalinasa (no opioide) | Diarrea aguda en niños | No produce estreñimiento de rebote""", [NOTAS + " — T02", GG + " (Motilidad gastrointestinal)", KZ + " (Fármacos usados en enfermedades gastrointestinales)"]),

"Barbitúricos": ("""
Tiopental | Ultracorto: efecto termina por redistribución; vida media 8–12 h | Inducción anestésica (histórico), estado epiléptico refractario | Porfiria, acumulación con dosis repetidas, necrosis intraarterial
Metohexital | Eliminación más rápida | Anestesia para terapia electroconvulsiva | Dolor a la inyección, mioclonías
Fenobarbital | Acción larga (vida media 50–140 h); inductor CYP/UGT | Crisis neonatales (#1), epilepsia refractaria | Sedación, osteomalacia, hiperactividad en niños
Primidona | Profármaco → fenobarbital + PEMA | Temblor esencial (con propranolol) | Reacción de primera dosis; porfiria""", [NOTAS + " — T02, T12, T16", GG + " (Hipnóticos y sedantes)", KZ + " (Sedantes-hipnóticos)"]),

"Antiagregantes inhibidores de P2Y12 (tienopiridinas)": ("""
Clopidogrel | Profármaco (CYP2C19), bloqueo irreversible de P2Y12 | SCA con stent, EVC, EAP | Metabolizadores lentos y omeprazol reducen su efecto
Prasugrel | Profármaco más eficiente; más potente | SCA con ICP | Más sangrado; contraindicado con EVC previo, > 75 años, < 60 kg
Ticagrelor | No profármaco, reversible, no tienopiridina | SCA (elección en guías) | Disnea, bradiarritmias; dos tomas al día
Ticlopidina | Primera tienopiridina | Obsoleta | Neutropenia, PTT""", [NOTAS + " — T03", GG + " (Coagulación sanguínea y antiagregantes)", KZ + " (Fármacos usados en trastornos de la coagulación)"]),

"Anticonvulsivantes bloqueadores de canales de sodio": ("""
Fenitoína | Cinética de orden cero; 90 % unida a proteínas; inductor | Crisis focales y tónico-clónicas; no ausencias | Hiperplasia gingival, hirsutismo, osteomalacia, teratógena, nistagmo/ataxia a niveles altos
Fosfenitoína | Profármaco hidrosoluble IV/IM; dosis en PE | Estado epiléptico (2.ª línea) | Monitoreo cardiaco; menos flebitis que fenitoína
Carbamazepina | Iminostilbeno; inductor más potente del CYP3A4; autoinducción | Neuralgia del trigémino (#1), focales, bipolar (2.ª línea) | Hiponatremia, agranulocitosis, SJS (HLA-B*15:02); empeora ausencias y mioclonías
Oxcarbazepina | Profármaco → licarbazepina; menos inducción | Crisis focales (niños y adultos) | Más hiponatremia; alergia cruzada 25–30 %
Lamotrigina | Feniltriazina; inhibe liberación de glutamato; sin CYP | Amplio espectro; embarazo; bipolar | SJS con titulación rápida; valproato duplica sus niveles; anticonceptivos los bajan
Lacosamida | Inactivación lenta del canal de sodio | Focales (coadyuvante) | Prolonga PR; ideación suicida""", [NOTAS + " — T03, T06, T12, T13", GG + " (Farmacoterapia de las epilepsias)", KZ + " (Fármacos antiepilépticos)", "GPC Diagnóstico y tratamiento de la epilepsia en el adulto (CENETEC)"]),

"Alcalinizantes (sales alcalinas)": ("""
Bicarbonato de sodio | Eleva pH plasmático y urinario; carga de sodio | Alcalinización urinaria (salicilatos, fenobarbital), cardiotoxicidad por tricíclicos, acidosis grave, hiperkalemia | Hipokalemia, sobrecarga de volumen, alcalosis; sin potasio la orina no se alcaliniza
Acetazolamida | Inhibe anhidrasa carbónica: alcaliniza orina pero acidifica sangre | Glaucoma, mal de montaña, alcalosis metabólica | No sirve para atrapamiento iónico de ácidos (acidosis sistémica)
Citrato de potasio | Alcalinizante oral | Litiasis por ácido úrico y cistina | Hiperkalemia""", [NOTAS + " — T03", GG + " (Diuréticos; Principios de toxicología)", KZ + " (Diuréticos)"]),

"Antagonistas opioides": ("""
Naloxona | Antagonista µ/κ/δ competitivo; vida media 30–90 min; casi nula por vía oral | Sobredosis de opioides (IV, IM, nasal) | Renarcotización; abstinencia precipitada
Naltrexona | Oral e inyectable mensual; vida media larga | Prevención de recaídas en opioides y alcohol | Hepatotoxicidad a dosis altas; requiere 7–10 días sin opioides
Metilnaltrexona | Cuaternaria: no cruza la BHE | Estreñimiento por opioides | No revierte analgesia ni depresión respiratoria
Naloxegol | Antagonista periférico oral | Estreñimiento por opioides | Inhibidores de CYP3A4""", [NOTAS + " — T04", GG + " (Opioides)", KZ + " (Agonistas y antagonistas opioides)"]),

"Opioides agonistas parciales": ("""
Buprenorfina | Agonista parcial µ de alta afinidad; efecto techo respiratorio; sublingual y parche | Trastorno por uso de opioides, dolor crónico | Abstinencia precipitada si hay agonista completo; combinar con naloxona (Suboxone)
Nalbufina | Agonista κ / antagonista µ | Analgesia obstétrica y posoperatoria | Precipita abstinencia en dependientes
Pentazocina | Agonista κ / antagonista débil µ | Complemento anestésico (histórico) | Disforia, alucinaciones
Butorfanol | Agonista κ / antagonista µ; aerosol nasal | Migraña, analgesia | Abuso""", [NOTAS + " — T04", GG + " (Opioides)", KZ + " (Agonistas y antagonistas opioides)"]),

"AINE (salicilatos)": ("""
Ácido acetilsalicílico | Acetila COX-1 de forma irreversible; efecto antiagregante de 7–10 días | Antiagregante a dosis baja; analgésico/antipirético; Kawasaki | Reye en niños con virosis, sangrado, salicilismo, gota a dosis bajas
Diflunisal | Difluorofenil salicilato sin efecto antipirético | Dolor y osteoartritis | Menos antiagregante
Salicilato de metilo | Tópico (linimentos) | Dolor musculoesquelético | Muy tóxico si se ingiere (1 cucharada = 7 g de AAS)
Sulfasalazina / mesalazina | Salicilatos con acción intestinal local | Enfermedad inflamatoria intestinal, artritis reumatoide | Hipersensibilidad a sulfas (sulfasalazina)""", [NOTAS + " — T04, T17", GG + " (Antiinflamatorios no esteroideos)", KZ + " (AINE, antirreumáticos y fármacos para la gota)"]),

"Nitratos orgánicos": ("""
Nitroglicerina | Libera NO → GMPc; 90 % de primer paso oral; sublingual actúa en 1–3 min | Angina de rescate (sublingual), SCA e IC aguda (IV) | Sildenafil (24 h) y tadalafilo (48 h); cefalea, tolerancia
Dinitrato de isosorbida | Oral, efecto 4–6 h; metabolito activo mononitrato | Angina crónica; IC con hidralazina | Tolerancia: dejar 8–12 h libres
Mononitrato de isosorbida | Sin primer paso, biodisponibilidad 100 % | Profilaxis de angina | Misma tolerancia
Nitroprusiato | Dona NO en arterias y venas; IV, acción de segundos | Crisis hipertensiva, disección | Toxicidad por cianuro y tiocianato""", [NOTAS + " — T05", GG + " (Tratamiento de la isquemia miocárdica)", KZ + " (Vasodilatadores y tratamiento de la angina)"]),

"Benzodiacepinas": ("""
Midazolam | Ultracorta; hidrosoluble a pH ácido (IM, nasal, bucal); CYP3A4 | Sedación en procedimientos, inducción, estatus sin vía IV | Amnesia anterógrada, depresión respiratoria
Triazolam | Vida media 2–3 h | Insomnio de conciliación (#1 según la clase) | Rebote, amnesia; máximo 7–10 días
Alprazolam | Intermedia (12 h); alta potencia | Pánico y agorafobia (#1 según la clase) | Mayor dependencia; CYP3A4
Lorazepam | Intermedia; solo glucuronidación (sin metabolitos activos) | Estatus con vía IV, abstinencia alcohólica, hepatópatas | Menos redistribución que diazepam
Clonazepam | Prolongada (23 h) | Pánico, mioclonías, ausencias (apoyo) | Estatus si se suspende brusco
Diazepam | Prolongada, muy lipofílica, metabolitos activos | Crisis febril (rectal), estatus IV, espasticidad, abstinencia | Acumulación; IM errático
Clordiazepóxido | Prolongada; primera benzodiacepina | Abstinencia alcohólica | Acumulación en hepatópatas y ancianos""", [NOTAS + " — T05, T12, T16", GG + " (Hipnóticos y sedantes)", KZ + " (Sedantes-hipnóticos)"]),

"Penicilinas (betalactámicos)": ("""
Penicilina G benzatínica | Depósito IM: niveles bajos durante 3–4 semanas | Sífilis primaria/secundaria/latente, profilaxis de fiebre reumática | Nunca IV; no alcanza LCR
Penicilina G sódica (cristalina) | IV, vida media 30 min | Neurosífilis, endocarditis, meningitis | Dosis frecuentes; hiperkalemia a dosis altas
Penicilina G procaínica | IM, dura 24 h | Neumonía neumocócica (histórico) | Reacción a procaína
Amoxicilina | Aminopenicilina oral, mejor absorción que ampicilina | Otitis, sinusitis, H. pylori | Exantema en mononucleosis
Piperacilina-tazobactam | Ureidopenicilina + inhibidor de betalactamasa | Infecciones nosocomiales, Pseudomonas | Nefrotoxicidad con vancomicina""", [NOTAS + " — T05", GG + " (Penicilinas y cefalosporinas)", KZ + " (Antibióticos betalactámicos)"]),

"Inhibidores de la fosfodiesterasa 5": ("""
Sildenafil | Vida media 4 h; inhibe también PDE6 (visión azul) | Disfunción eréctil, hipertensión pulmonar | Nitratos (24 h), alfabloqueadores, hipotensión
Tadalafilo | Vida media 17.5 h ("la píldora del fin de semana") | Disfunción eréctil, hiperplasia prostática, HAP | Nitratos (48 h); lumbalgia
Vardenafilo | Similar a sildenafil, más potente | Disfunción eréctil | Prolonga QT""", [NOTAS + " — T06", GG + " (Tratamiento de la isquemia miocárdica; Farmacología del aparato genitourinario)", KZ + " (Vasodilatadores)"]),

"Antipalúdicos (8-aminoquinolinas)": ("""
Primaquina | Única que elimina hipnozoítos (P. vivax/ovale) y gametocitos | Cura radical de vivax (14 días); profilaxis terminal | Hemólisis en déficit de G6PD (medir antes); embarazo
Tafenoquina | Dosis única, vida media larga | Cura radical de vivax | Igual: G6PD obligatoria
Cloroquina | 4-aminoquinolina; esquizonticida sanguíneo | Vivax sensible, lupus, artritis | Retinopatía, QT
Artemeter-lumefantrina | Derivados de artemisinina | Falciparum no complicado (elección) | QT (lumefantrina)""", [NOTAS + " — T06", GG + " (Quimioterapia del paludismo)", KZ + " (Antipalúdicos)"]),

"Catecolaminas (simpaticomiméticos de acción directa)": ("""
Adrenalina | α1, β1, β2; β a dosis bajas, α a altas; COMT/MAO (no oral) | Anafilaxia (IM 1:1000), paro (IV 1:10 000), crup nebulizado, con anestésicos locales | Isquemia en circulación terminal (fentolamina); arritmias
Noradrenalina | α1 con β1 moderado, casi sin β2 | Choque séptico (#1) y cardiogénico | Extravasación → necrosis (fentolamina); requiere vía central
Dopamina | D1 → β1 → α1 según dosis; precursor de NA | Bradicardia refractaria (puente), choque (2.ª línea) | Arritmias, IMAO; más mortalidad que NA en choque cardiogénico
Isoproterenol | β1/β2 puro sin α; no deriva de tirosina | Bloqueo AV, torsades por bradicardia, sobredosis de betabloqueador | Hipotensión diastólica, arritmias
Dobutamina | β1 predominante; racémico con efectos α opuestos | IC con bajo gasto, eco de estrés | Tolerancia a 72 h; FA rápida""", [NOTAS + " — T07, T08", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Agonistas de adrenoceptores y simpaticomiméticos)", "Surviving Sepsis Campaign 2021"]),

"Agonistas β no selectivos": ("""
Isoproterenol | β1 = β2, sin α; sube FC y baja diastólica | Bloqueo AV completo (puente), torsades, sobredosis de betabloqueador | Arritmias, isquemia
Adrenalina | Además α1 | Anafilaxia, paro | Ver catecolaminas
Dobutamina | β1 > β2 | Inotrópico | Taquiarritmias""", [NOTAS + " — T08", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Agonistas de adrenoceptores)"]),

"Agonistas β1 (inotrópicos adrenérgicos)": ("""
Dobutamina | β1 predominante; inotrópico > cronotrópico; vida media 2 min | IC aguda con bajo gasto y PA conservada; eco de estrés | Tolerancia a 72 h, taquiarritmias
Dopamina (5–10 µg/kg/min) | β1 a dosis intermedias | Choque con bradicardia | Arritmias
Milrinona | Inhibidor de PDE3 (no adrenérgico): inodilatador | IC con betabloqueador previo, HAP | Hipotensión, arritmias, ajuste renal
Levosimendán | Sensibilizador de calcio | IC aguda descompensada | Hipotensión""", [NOTAS + " — T08", GG + " (Agonistas adrenérgicos; Tratamiento de la insuficiencia cardiaca)", KZ + " (Fármacos usados en insuficiencia cardiaca)"]),

"Agonistas β2 de acción corta (SABA)": ("""
Salbutamol (albuterol) | Inicio 5 min, dura 4–6 h; 10 % llega al pulmón | Crisis asmática (#1), hiperkalemia (nebulizado a dosis altas), tocólisis | Temblor, taquicardia, hipokalemia; abuso = mal control
Terbutalina | SC/oral además de inhalada | Crisis asmática, tocólisis | Igual; contraindicada en tocólisis > 48–72 h (FDA)
Levalbuterol | Enantiómero R del salbutamol | Asma | Más caro, misma eficacia
Fenoterol | Más β1 residual | Asma (histórico) | Mayor cardiotoxicidad""", [NOTAS + " — T08", GG + " (Farmacoterapia del asma)", KZ + " (Fármacos usados en asma)", "GINA 2024"]),

"Agonistas β2 de acción larga (LABA)": ("""
Salmeterol | Muy lipofílico, inicio lento (20–30 min), 12 h | Mantenimiento con CEI (fluticasona) | Nunca solo (mortalidad, SMART); no sirve de rescate
Formoterol | Inicio rápido (1–3 min), 12 h | Mantenimiento y rescate con budesonida (MART, GINA) | Nunca solo en asma
Indacaterol | Ultralarga (24 h), una toma | EPOC | No aprobado en asma
Vilanterol / olodaterol | 24 h | EPOC y asma (vilanterol + fluticasona) | Igual""", [NOTAS + " — T08", GG + " (Farmacoterapia del asma)", KZ + " (Fármacos usados en asma)", "GINA 2024"]),

"Agonistas β3": ("""
Mirabegrón | Relaja el detrusor en el llenado; vida media 50 h; inhibe CYP2D6 | Vejiga hiperactiva (alternativa a antimuscarínicos) | Hipertensión, interacción con metoprolol y tricíclicos
Vibegrón | Agonista β3 más selectivo, sin CYP2D6 | Vejiga hiperactiva | Retención urinaria (rara)
Oxibutinina (comparación) | Antimuscarínico | Vejiga hiperactiva | Boca seca, confusión en ancianos""", [NOTAS + " — T08", GG + " (Agonistas adrenérgicos; Farmacología del aparato genitourinario)", "AUA/SUFU Guideline on Overactive Bladder"]),

"Agonistas α1": ("""
Fenilefrina | α1 puro, bradicardia refleja; IV, oral y oftálmica | Hipotensión por raquia (obstetricia), descongestionante, midriasis sin cicloplejía | Bradicardia, hipertensión; poco eficaz oral
Oximetazolina | Imidazolina tópica nasal/ocular, dura 12 h | Congestión nasal ≤ 3–5 días, ojo rojo | Rinitis medicamentosa (taquifilaxia y rebote)
Midodrina | Profármaco → desglimidodrina; no cruza BHE | Hipotensión ortostática neurogénica | Hipertensión supina: última dosis antes de las 6 pm
Pseudoefedrina | Acción directa e indirecta, oral | Descongestionante sistémico | Hipertensión, insomnio; precursor de metanfetamina
Metoxamina / metaraminol | α1 puros IV | Hipotensión (histórico) | Bradicardia refleja""", [NOTAS + " — T08", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Agonistas de adrenoceptores)"]),

"Agonistas α2 centrales": ("""
Clonidina | α2 (e imidazolínico); vida media corta; parche semanal | HTA resistente, abstinencia a opioides, TDAH, Tourette | Rebote al suspender (RAM tipo E); sedación, boca seca
Metildopa | Profármaco → α-metilnoradrenalina; análogo de L-dopa | HTA en el embarazo (mayor seguridad fetal) | Coombs positivo (20 %), hemólisis, hepatitis, depresión
Guanfacina | α2A más selectiva, vida media larga | TDAH (liberación prolongada), HTA | Sedación, hipotensión
Dexmedetomidina | α2 muy selectiva, IV | Sedación en UCI sin depresión respiratoria | Bradicardia, hipotensión
Tizanidina | α2 central | Espasticidad | Hepatotoxicidad, hipotensión""", [NOTAS + " — T08", GG + " (Agonistas adrenérgicos; Tratamiento de la hipertensión)", KZ + " (Antihipertensivos)"]),

"Estimulantes del SNC (anfetamínicos)": ("""
Metilfenidato | Bloquea DAT y NET sin liberar catecolaminas; vida media corta | TDAH (#1 farmacológico), narcolepsia | Anorexia, insomnio, retraso de crecimiento; controlado; glaucoma
Anfetamina / lisdexanfetamina | Libera dopamina y NA de vesículas (acción indirecta); lisdexanfetamina es profármaco | TDAH, narcolepsia, trastorno por atracón | Abuso, hipertensión, psicosis
Atomoxetina | Inhibidor selectivo de NET (no estimulante, no controlado) | TDAH alternativa (abuso, tics) | Tarda semanas; hepatotoxicidad, ideación suicida
Modafinilo | Promotor de vigilia, mecanismo dopaminérgico parcial | Narcolepsia, apnea, trabajo por turnos | SJS raro; interacción con anticonceptivos""", [NOTAS + " — T08", GG + " (Agonistas adrenérgicos; Farmacoterapia del TDAH)", KZ + " (Agonistas de adrenoceptores)", "GPC TDAH en niños y adolescentes (CENETEC)"]),

"Alfabloqueadores no selectivos (antagonistas α1/α2)": ("""
Fenoxibenzamina | Irreversible (covalente), > 20 h; oral | Preparación preoperatoria del feocromocitoma (10–14 días) | Hipotensión ortostática, congestión nasal, taquicardia refleja
Fentolamina | Competitiva reversible, IV, 10–15 min | Crisis por feocromocitoma, cocaína, rebote de clonidina; extravasación de NA e isquemia por adrenalina | Taquicardia refleja, priapismo
Tolazolina | Similar a fentolamina | Hipertensión pulmonar neonatal (histórico) | Hipotensión
Yohimbina | Antagonista α2 selectivo | Disfunción eréctil (obsoleto) | Ansiedad, hipertensión""", [NOTAS + " — T09", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Antagonistas de adrenoceptores)"]),

"Inhibidores de la síntesis de catecolaminas": ("""
Metirosina | Inhibe tirosina hidroxilasa (enzima limitante); reduce 50–80 % las catecolaminas | Feocromocitoma inoperable o preparación con bloqueo α insuficiente | Sedación, parkinsonismo, diarrea, cristaluria (hidratar)
Reserpina | Depleta vesículas (VMAT) de NA, dopamina y serotonina | HTA (histórico) | Depresión, ulcus
Carbidopa (comparación) | Inhibe dopa-descarboxilasa periférica | Con levodopa en Parkinson | Aumenta niveles centrales de levodopa""", [NOTAS + " — T09", GG + " (Agonistas y antagonistas adrenérgicos)", "Endocrine Society Guideline: Pheochromocytoma"]),

"Alfabloqueadores α1 selectivos": ("""
Prazosina | Prototipo; vida media 3 h; dilata arterias y venas | HTA, HPB, pesadillas del TEPT | Efecto de primera dosis (síncope): iniciar bajo y nocturno
Terazosina / doxazosina | Vida media más larga (una toma) | HTA + HPB | Hipotensión ortostática; ALLHAT: más IC que clortalidona
Tamsulosina | Selectiva α1A (próstata, uréter distal) | HPB (#1), expulsión de litos ureterales | Eyaculación anormal, iris flácido en catarata; casi no baja PA
Silodosina | Aún más selectiva α1A | HPB | Eyaculación retrógrada frecuente
Alfuzosina | Uroselectiva por distribución | HPB | Prolonga QT""", [NOTAS + " — T09", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Antagonistas de adrenoceptores)", "GPC Hiperplasia prostática benigna (CENETEC)"]),

"Betabloqueadores no selectivos": ("""
Propranolol | El más lipofílico; estabilizador de membrana; 25 % biodisponibilidad | Hemangioma infantil, migraña, temblor esencial, várices esofágicas, tirotoxicosis | Broncoespasmo, enmascara hipoglucemia; intoxicación: glucagón
Timolol | Oftálmico (reduce humor acuoso) y oral | Glaucoma, migraña | Absorción nasolagrimal: asma y bradicardia
Nadolol | Hidrofílico, vida media 20–24 h, eliminación renal | Várices esofágicas, HTA | Acumulación en ERC
Pindolol | Actividad simpaticomimética intrínseca | HTA con bradicardia basal | No reduce mortalidad post-IAM
Sotalol | Además bloquea canales de potasio (clase III) | Arritmias | Torsades""", [NOTAS + " — T09", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Antagonistas de adrenoceptores)"]),

"Betabloqueadores β1 selectivos (cardioselectivos)": ("""
Esmolol | Vida media 9 min (esterasas eritrocitarias); solo infusión IV | Tormenta tiroidea con IC, disección aórtica, arritmias perioperatorias | Hipotensión; retirar = efecto desaparece en 10–20 min
Metoprolol | Tartrato (corta) y succinato (larga, IC) | IAM, IC (succinato), FA | Broncoespasmo a dosis altas; CYP2D6
Atenolol | Hidrofílico, renal, una toma | HTA (menos evidencia) | Disfunción eréctil, no cruza BHE (menos pesadillas)
Bisoprolol | Muy β1 selectivo; una toma | IC (evidencia de mortalidad), HTA | Acumulación en ERC
Nebivolol | El más β1 selectivo; libera NO (vasodilata) | HTA en diabéticos y disfunción eréctil | CYP2D6 (metabolizadores lentos)
Betaxolol | β1 selectivo oftálmico | Glaucoma en asmáticos | Menos potente que timolol""", [NOTAS + " — T09", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Antagonistas de adrenoceptores)"]),

"Betabloqueadores con bloqueo α (tercera generación)": ("""
Labetalol | β1/β2 + α1 (1:7 IV); cuatro estereoisómeros | Preeclampsia grave (IV en bolos), crisis hipertensivas | Asma, bradicardia; hepatotoxicidad rara
Carvedilol | β1/β2 + α1; antioxidante; muy lipofílico; CYP2D6 | IC con FEVI reducida (mortalidad), HTA, post-IAM | Pesadillas, hipotensión; iniciar en euvolemia y titular
Nebivolol | β1 + NO (vasodilata sin α) | HTA | CYP2D6
Bucindolol | β no selectivo + α1 débil | Estudiado en IC (BEST) | Sin beneficio claro""", [NOTAS + " — T09", GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Antagonistas de adrenoceptores)", "ESC Guidelines heart failure 2021"]),

"Agonistas muscarínicos directos (colinomiméticos)": ("""
Betanecol | Éster de colina resistente a AChE; selectivo M3 vesical/GI; oral o SC | Retención urinaria no obstructiva, atonía gástrica | Nunca IV/IM; obstrucción, asma, úlcera
Pilocarpina | Alcaloide, agonista parcial; amina terciaria | Xerostomía (radioterapia, Sjögren), glaucoma agudo (gotas) | Diaforesis, visión borrosa de lejos; ajustar en hepatopatía
Cevimelina | Selectiva M1/M3; vida media 5 h | Xerostomía del Sjögren | Menos sudoración que pilocarpina; asma no controlada, iritis
Metacolina | β-metilcolina, resistente a AChE; solo inhalada | Reto bronquial diagnóstico (PC20 ≤ 8 mg/mL) | Sin uso terapéutico; contraindicada con VEF1 bajo
Carbacol | Éster de colina con acción nicotínica; gotas | Miosis intraoperatoria, glaucoma | Muy potente; no sistémico""", [NOTAS + " — T10", GG + " (Agonistas y antagonistas muscarínicos)", KZ + " (Fármacos activadores de colinoceptores e inhibidores de colinesterasa)"]),

"Inhibidores de la acetilcolinesterasa (anticolinesterásicos)": ("""
Neostigmina | Carbamato reversible, cuaternario (no SNC) | Ogilvie, reversión de bloqueo neuromuscular (con glicopirrolato), miastenia | Bradicardia, broncoespasmo; obstrucción/perforación intestinal
Piridostigmina | Carbamato cuaternario de mayor duración; liberación prolongada nocturna | Miastenia gravis (mantenimiento) | Crisis colinérgica por exceso
Edrofonio | No covalente, ultracorto (5–15 min) | Prueba diagnóstica (crisis miasténica vs colinérgica) | Atropina lista
Fisostigmina | Carbamato terciario: cruza BHE | Síndrome anticolinérgico central (Datura, antihistamínicos) | Convulsiones, asistolia; no si QRS ancho (tricíclicos)
Donepezilo | Reversible, selectivo SNC, vida media 70 h | Alzheimer leve-moderado (una toma nocturna) | Bradicardia, síncope, náusea, pesadillas
Rivastigmina | Rivastigmina también inhibe butirilcolinesterasa (parche); galantamina modula nicotínicos | Alzheimer, demencia de Parkinson | GI (parche lo reduce)
Organofosforados (comparación) | Fosforilación irreversible que "envejece" | Insecticidas, gases nerviosos | Antídotos: atropina + pralidoxima temprana""", [NOTAS + " — T10", GG + " (Anticolinesterásicos)", KZ + " (Fármacos activadores de colinoceptores e inhibidores de colinesterasa)"]),

"Antimuscarínicos (parasimpaticolíticos)": ("""
Atropina | Alcaloide terciario, no selectivo | Organofosforados (duplicar dosis), bradicardia sintomática (1 mg, máx 3), premedicación | < 0.5 mg = bradicardia paradójica; no en trasplante cardiaco
Escopolamina (hioscina) | Terciaria, muy central | Cinetosis (parche 72 h), náusea posoperatoria | Sedación, amnesia; midriasis si se toca el ojo
Butilhioscina | Derivado cuaternario de escopolamina; < 10 % oral | Cólico biliar, renal, intestinal | Sin efectos centrales
Ipratropio | Cuaternario inhalado (SAMA), 4–6 h | Crisis asmática grave (agregado a SABA), EPOC | No es de mantenimiento en asma; no rociar en ojos
Tiotropio | LAMA cuaternario, 24 h; disociación lenta de M3 | EPOC (#1), asma grave escalón 4–5 | Boca seca; glaucoma de ángulo cerrado
Oxibutinina | Terciaria no selectiva M1/M3 | Vejiga hiperactiva, enuresis | Mayor carga anticolinérgica central (Beers); solifenacina menos
Biperideno / trihexifenidilo | Terciarios centrales | Distonía aguda por antipsicóticos, parkinsonismo (temblor y rigidez) | Confusión en ancianos; no mejoran bradicinesia
Tropicamida | Oftálmica corta (4–6 h) | Fondo de ojo | Glaucoma de ángulo cerrado en cámara estrecha
Glicopirrolato | Cuaternario | Reducir secreciones, con neostigmina | Sin efectos centrales""", [NOTAS + " — T11", GG + " (Agonistas y antagonistas muscarínicos)", KZ + " (Fármacos bloqueadores de colinoceptores)", "GOLD 2024; GINA 2024"]),

"Anticonvulsivantes de amplio espectro (valproato)": ("""
Ácido valproico / valproato | Bloquea Na y Ca-T y aumenta GABA; 90 % unido a proteínas; inhibidor del CYP | Epilepsia mioclónica juvenil (#1), idiopática generalizada, ausencias (#2), bipolar, migraña | Teratógeno (tubo neural), hepatotóxico (< 2 años), pancreatitis, hiperamonemia, peso, alopecia; duplica lamotrigina
Levetiracetam (comparación) | SV2A; sin interacciones | Amplio espectro, embarazo | Irritabilidad
Lamotrigina (comparación) | Bloqueo de Na + glutamato | Amplio espectro, embarazo | SJS con titulación rápida
Topiramato (comparación) | Mecanismo múltiple | Amplio espectro, migraña, obesidad | Cognición, litiasis""", [NOTAS + " — T13", GG + " (Farmacoterapia de las epilepsias)", KZ + " (Fármacos antiepilépticos)", "GPC Epilepsia en el adulto (CENETEC)"]),

"Succinimidas (bloqueadores de canales de calcio tipo T)": ("""
Etosuximida | Bloquea canales Ca-T talámicos; vida media 40–50 h; sin unión a proteínas | Ausencias infantiles (#1) | Solo ausencias; náusea, hipo, lupus medicamentoso, discrasias raras
Metsuximida / fensuximida | Succinimidas menos usadas | Ausencias refractarias | Más toxicidad
Zonisamida (comparación) | Sulfonamida que bloquea Ca-T y Na | Focales, mioclonías | Acidosis, litiasis, hipohidrosis
Valproato (comparación) | También bloquea Ca-T | Ausencias con crisis tónico-clónicas | Hepatotoxicidad, teratógeno""", [NOTAS + " — T13", GG + " (Farmacoterapia de las epilepsias)", KZ + " (Fármacos antiepilépticos)", "Glauser TA et al., NEJM 2010"]),

"Anticonvulsivantes ligandos de SV2A": ("""
Levetiracetam | Se une a SV2A; sin proteínas ni CYP; eliminación renal; IV u oral a dosis plena | Amplio espectro; ancianos, hepatópatas, anticoagulados; embarazo; estatus (2.ª línea) | Irritabilidad, agresividad, depresión; ajustar a depuración
Brivaracetam | Mayor afinidad por SV2A, más liposoluble | Focales (coadyuvante) | Menos efectos conductuales, más caro""", [NOTAS + " — T13", GG + " (Farmacoterapia de las epilepsias)", KZ + " (Fármacos antiepilépticos)"]),

"Anticonvulsivantes de mecanismo múltiple": ("""
Topiramato | Bloquea Na, potencia GABA-A, antagoniza AMPA/kainato, inhibe anhidrasa carbónica | Focales y generalizadas, Lennox-Gastaut, migraña (#1 profilaxis), obesidad (con fentermina) | Parestesias, litiasis, acidosis, disgeusia, cognición, glaucoma agudo; baja estradiol
Zonisamida | Na + Ca-T + anhidrasa carbónica; vida media 60 h | Focales, mioclonías, Parkinson (Japón) | Litiasis, acidosis, hipohidrosis; sulfonamida
Felbamato | Antagonista NMDA + potencia GABA | Lennox-Gastaut y focales refractarias | Anemia aplásica e insuficiencia hepática
Perampanel | Antagonista no competitivo AMPA | Focales (> 12 años) | Hostilidad, ideación suicida""", [NOTAS + " — T13", GG + " (Farmacoterapia de las epilepsias)", KZ + " (Fármacos antiepilépticos)", "AAN/AHS Guideline: Migraine prevention"]),

"Análogos de GABA (gabapentinoides)": ("""
Gabapentina | Ligando α2δ; absorción saturable (biodisponibilidad cae con la dosis); tres tomas; renal | Neuralgia postherpética, focales (coadyuvante), piernas inquietas (enacarbil), bochornos | Somnolencia, mareo, edema, peso; ajustar en ERC
Pregabalina | Ligando α2δ; cinética lineal; dos tomas; renal; controlada | Neuropatía diabética, postherpética, fibromialgia, lesión medular, TAG | Mareo, edema, peso, euforia/abuso; ajustar en ERC
Vigabatrina (comparación) | Análogo de GABA que inhibe GABA-transaminasa | Espasmos infantiles | Pérdida de campo visual""", [NOTAS + " — T13", GG + " (Farmacoterapia de las epilepsias)", KZ + " (Fármacos antiepilépticos)", "ADA Standards of Care 2024 (neuropatía)"]),

"Inhibidores de la GABA-transaminasa": ("""
Vigabatrina | Inhibe irreversiblemente la GABA-transaminasa (aumenta GABA) | Síndrome de West (#1 en esclerosis tuberosa), focales refractarias | Constricción concéntrica y permanente del campo visual (campimetría)
Valproato (comparación) | También inhibe GABA-T (parcial) | Amplio espectro | Hepatotoxicidad
Tiagabina (comparación) | Inhibe recaptura de GABA (GAT1) | Focales (coadyuvante) | Estado epiléptico no convulsivo en sanos
ACTH / corticoides (comparación) | Mecanismo no GABAérgico | Síndrome de West (otras etiologías) | Hipertensión, infecciones, irritabilidad""", [NOTAS + " — T13", GG + " (Farmacoterapia de las epilepsias)", "AAN/CNS Guideline: Infantile Spasms"]),

"Anestésicos locales tipo amida": ("""
Lidocaína | Inicio rápido, duración intermedia; eficaz sola; máx 4.5 mg/kg (7 con adrenalina) | Infiltración, tópica/mucosas, parche postherpético, antiarrítmico IB, tumescente | LAST: sabor metálico, tinnitus, convulsiones → intralípido
Bupivacaína | Larga (6–8 h), inicio lento; más sensitiva que motora | Raquia (cesárea, próstata), epidural, episiotomía | La más cardiotóxica; aspirar; no en regional IV
Ropivacaína | Enantiómero S; bloqueo diferencial sensitivo > motor; menos cardiotóxica | Analgesia epidural obstétrica, bloqueos de plexo | Menos potente que bupivacaína
Levobupivacaína | Enantiómero S de bupivacaína | Igual que bupivacaína con menos cardiotoxicidad | Disponibilidad
Mepivacaína | Rápida, intermedia, vasoconstricción intrínseca; no tópica | Odontología sin vasoconstrictor | Tóxica para el neonato: no en obstetricia
Prilocaína | Mayor Vd, menos toxicidad SNC | Bloqueos regionales, EMLA (con lidocaína) | Metahemoglobinemia (o-toluidina): azul de metileno
Articaína | Amida con éster (rápida hidrólisis) | Odontología (con adrenalina) | Tóxica IV""", [NOTAS + " — T14", GG + " (Anestésicos locales)", KZ + " (Anestésicos locales)", "ASRA Practice Advisory on LAST 2020"]),

"Anestésicos locales tipo éster": ("""
Procaína | Poca potencia, lenta, breve (20–45 min); se hidroliza a PABA | Infiltración (histórico), bloqueos diagnósticos | Inhibe sulfonamidas; alergia por PABA
Cloroprocaína | La más rápida y breve; mínima toxicidad; hidrólisis en segundos | Cirugía ambulatoria < 40 min, refuerzo epidural en cesárea urgente | Dorsalgia por EDTA; alergia cruzada entre ésteres
Tetracaína | Potente, larga (2–3 h), la más tóxica | Anestesia oftálmica (#1), raquia larga, con lidocaína en dermatología | Queratopatía si se abusa; no gotas para casa
Benzocaína | Tópica, absorción lenta | Úlceras bucales, spray para endoscopia | Metahemoglobinemia
Proparacaína | Tópica ocular, arde menos | Tonometría, cuerpos extraños, suturas | Uso repetido daña la córnea
Cocaína | Éster natural con vasoconstricción propia | Anestesia nasal/ORL | Abuso, hipertensión, isquemia""", [NOTAS + " — T14", GG + " (Anestésicos locales)", KZ + " (Anestésicos locales)"]),

"Anestésicos intravenosos (hipnóticos GABAérgicos)": ("""
Propofol | GABA-A; inicio 30–45 s, recuperación 8–10 min; antiemético; emulsión de soya/huevo | Inducción (#1), sedación en procedimientos y UCI | Hipotensión, apnea, dolor a la inyección, síndrome de infusión
Etomidato | GABA-A; imidazol; estabilidad cardiovascular | Intubación en choque e isquemia | Supresión suprarrenal (11β-hidroxilasa), mioclonías, náusea
Tiopental | GABA-A (barbitúrico); redistribución; acumulación | Estatus refractario, inducción (histórico) | Porfiria, hipotensión, liberación de histamina
Midazolam | GABA-A (benzodiacepina); amnesia | Sedación, inducción, premedicación | Depresión respiratoria; flumazenil
Ketamina (comparación) | NMDA, no GABA; analgesia y estimulación cardiovascular | Choque, asma, niños | Emergencia, sialorrea
Dexmedetomidina (comparación) | α2 central; sedación sin depresión respiratoria | UCI, sedación consciente | Bradicardia, hipotensión""", [NOTAS + " — T14", GG + " (Anestésicos generales y gases terapéuticos)", KZ + " (Anestésicos generales)"]),

"Anestésicos disociativos (antagonistas NMDA)": ("""
Ketamina | Antagonista NMDA; analgesia + hipnosis con catalepsia; sube FC/PA; broncodilata | Sedoanalgesia pediátrica, choque, asma, inducción en hipotensión, dolor, depresión resistente (esketamina) | Fenómenos de emergencia (benzodiacepina), sialorrea (atropina), psicosis, isquemia
Esketamina | Enantiómero S intranasal | Depresión resistente | Disociación, hipertensión; administración supervisada
Fenciclidina (PCP) | Antagonista NMDA de abuso ("polvo de ángel") | Sin uso médico | Psicosis, nistagmo, violencia
Dextrometorfano | Antagonista NMDA débil | Antitusivo | Serotoninérgico con IMAO/ISRS; abuso""", [NOTAS + " — T14", GG + " (Anestésicos generales y gases terapéuticos)", KZ + " (Anestésicos generales)", "ACEP Clinical Practice Guideline: Ketamine sedation"]),

"Inhibidores selectivos de la recaptura de serotonina (ISRS)": ("""
Sertralina | Inhibe SERT; pocas interacciones; mejor con alimento | Depresión (#1), pánico, TOC, TEPT; cardiópatas (SADHART); lactancia | Diarrea, disfunción sexual
Fluoxetina | Vida media 1–2 semanas (norfluoxetina); activador; inhibe CYP2D6 | Adolescentes (#1), bulimia (única aprobada), TOC, pánico | Lavado de 5 semanas para IMAO; bloquea tamoxifeno
Paroxetina | Vida media 21 h, sin metabolitos activos; sedante, anticolinérgica | TEPT (#1 clase), fobia social, TAG | Discontinuación, peso, disfunción sexual, embarazo (septales)
Citalopram | Racémico; CYP3A4/2C19 | Depresión, disforia premenstrual | QT dosis-dependiente (máx 40 mg; 20 en > 60 años); ECG previo
Escitalopram | Enantiómero S; el más ansiolítico | TAG, pánico, depresión | Menos QT que citalopram
Fluvoxamina | Sedante; potente inhibidor de CYP1A2 | TOC (niños), fobia social | Interacciones (ramelteón, teofilina, clozapina)""", [NOTAS + " — T15", GG + " (Farmacoterapia de la depresión y los trastornos de ansiedad)", KZ + " (Antidepresivos)", "GPC Trastorno depresivo en el adulto (CENETEC)"]),

"Inhibidores de la recaptura de serotonina y noradrenalina (IRSN, duales)": ("""
Venlafaxina | SERT a dosis bajas, NET a altas; vida media 5 h; no inhibe CYP2D6 | Depresión con tamoxifeno (#1 clase), TAG, pánico, TEPT, bochornos, dolor neuropático | Hipertensión diastólica, discontinuación intensa, pérdida de peso
Desvenlafaxina | Metabolito activo de venlafaxina; vida media 10 h | Depresión, bochornos | Hipertensión
Duloxetina | Inhibición equilibrada; CYP1A2/2D6 | Neuropatía diabética, fibromialgia, dolor musculoesquelético, osteoartritis, incontinencia de esfuerzo | Hepatopatía, ERC terminal, alcohol
Milnaciprán / levomilnaciprán | Más noradrenérgico | Fibromialgia (milnaciprán), depresión | Taquicardia, retención urinaria""", [NOTAS + " — T15", GG + " (Farmacoterapia de la depresión y los trastornos de ansiedad)", KZ + " (Antidepresivos)"]),

"Antidepresivos atípicos": ("""
Bupropión | Inhibe recaptura de dopamina y NA; antagonista nicotínico; aminocetona | Depresión, dejar de fumar, trastorno afectivo estacional, TDAH | Convulsiones (máx 450 mg): epilepsia, anorexia/bulimia, abstinencia; sin disfunción sexual
Mirtazapina | Antagonista α2, 5-HT2, 5-HT3 y H1 (el más sedante) | Depresión con insomnio y anorexia; ancianos; náusea de quimioterapia | Peso, sedación, agranulocitosis rara
Trazodona | Antagonista 5-HT2A (bajas dosis) y α1; débil inhibidor de SERT | Insomnio con depresión | Priapismo, hipotensión ortostática (ancianos), sedación
Nefazodona | Antagonista 5-HT2A; CYP3A4 | Depresión, insomnio | Hepatotoxicidad grave, priapismo
Vortioxetina | Multimodal serotoninérgico | Depresión con síntomas cognitivos | Náusea""", [NOTAS + " — T15", GG + " (Farmacoterapia de la depresión y los trastornos de ansiedad)", KZ + " (Antidepresivos)"]),

"Antidepresivos tricíclicos": ("""
Amitriptilina | Amina terciaria; la más sedante y anticolinérgica; metabolito nortriptilina | Dolor neuropático (#1 clase), migraña, insomnio con depresión | Sobredosis: QRS ancho, convulsiones, anticolinérgico → bicarbonato; no en cardiópatas ni ancianos
Imipramina | Terciaria; antagonista α1 | Enuresis nocturna (2.ª línea), depresión | Hipotensión ortostática (no en ancianos)
Clomipramina | Terciaria, la más serotoninérgica | TOC resistente | Convulsiones, síndrome serotoninérgico
Nortriptilina | Amina secundaria (metabolito de amitriptilina); menos sedante y ortostática | Depresión en ancianos, dolor neuropático, dejar de fumar | Ventana terapéutica; cardiotoxicidad
Desipramina | Secundaria, más noradrenérgica, menos sedante | Depresión, TDAH, Tourette | Cardiotoxicidad
Doxepina | Terciaria; potente H1 | Insomnio (dosis bajas), prurito | Anticolinérgica a dosis antidepresivas""", [NOTAS + " — T15", GG + " (Farmacoterapia de la depresión y los trastornos de ansiedad)", KZ + " (Antidepresivos)", "Goldfrank's Toxicologic Emergencies (tricíclicos)"]),

"Estabilizadores del ánimo (litio)": ("""
Litio | Catión manejado como el sodio; índice terapéutico 0.6–1.2 mEq/L; inhibe IP3 y GSK-3 | Bipolar y manía (#1), reduce suicidio | Tiazidas, AINE, IECA, deshidratación → intoxicación; hipotiroidismo, diabetes insípida nefrogénica, Ebstein; hemodiálisis
Valproato | Amplio espectro; hepatotóxico | Manía aguda, bipolar con ciclado rápido | Teratógeno, pancreatitis
Carbamazepina | Inductor potente | Bipolar (2.ª línea) | Hiponatremia, agranulocitosis
Lamotrigina | Antiglutamatérgico | Depresión bipolar (mantenimiento) | SJS con titulación rápida
Quetiapina / olanzapina (comparación) | Antipsicóticos atípicos | Manía y depresión bipolar | Metabólicos""", [NOTAS + " — T15", GG + " (Farmacoterapia de la psicosis y la manía)", KZ + " (Antipsicóticos y litio)"]),

"Inhibidores de la monoaminooxidasa (IMAO)": ("""
Fenelzina | Hidrazina; inhibición irreversible no selectiva MAO-A/B; acetilación | Depresión atípica y resistente | Crisis por tiramina (fentolamina), hepatotoxicidad, lavado de 2 semanas (5 con fluoxetina)
Tranilcipromina | No hidrazina, irreversible; estructura anfetamínica | Depresión resistente | Crisis por tiramina, insomnio, hipertensión
Isocarboxazida | Hidrazina irreversible | Depresión resistente | Igual que fenelzina
Selegilina | Selectiva MAO-B a dosis bajas (reversible); parche evita el intestino | Parkinson inicial y coadyuvante; depresión (parche) | A dosis altas pierde selectividad; meperidina
Moclobemida | Reversible selectiva MAO-A (RIMA) | Depresión | Menor riesgo de tiramina""", [NOTAS + " — T15", GG + " (Farmacoterapia de la depresión y los trastornos de ansiedad)", KZ + " (Antidepresivos)"]),

"Antagonistas de benzodiacepinas": ("""
Flumazenil | Antagonista competitivo del sitio benzodiacepínico; vida media 1 h | Intoxicación pura por benzodiacepinas o fármacos Z, reversión posprocedimiento, prueba en coma | Resedación; convulsiones en dependientes o con tricíclicos; no revierte barbitúricos ni alcohol
Naloxona (comparación) | Antagonista opioide | Sobredosis de opioides | Renarcotización
Fisostigmina (comparación) | Anticolinesterásico central | Síndrome anticolinérgico | No con QRS ancho""", [NOTAS + " — T16", GG + " (Hipnóticos y sedantes)", KZ + " (Sedantes-hipnóticos)", "Goldfrank's Toxicologic Emergencies"]),

"Fármacos Z (hipnóticos no benzodiacepínicos)": ("""
Zolpidem | Imidazopiridina selectiva α1; vida media 2–3 h; sin ansiólisis | Insomnio de conciliación a corto plazo (#1 exámenes) | Amnesia, sonambulismo y conductas complejas; mujeres 5 mg
Zaleplón | Pirazolopirimidina, vida media 1 h | Insomnio de conciliación, despertares nocturnos | Duración muy corta
Eszopiclona | Ciclopirrolona, vida media 6 h; aprobada 6 meses | Insomnio de conciliación y mantenimiento | Disgeusia (sabor metálico), sedación matutina
Triazolam (comparación) | Benzodiacepina corta | Insomnio | Rebote, amnesia
Flumazenil (comparación) | Antídoto | Sobredosis de fármacos Z | —""", [NOTAS + " — T16", GG + " (Hipnóticos y sedantes)", KZ + " (Sedantes-hipnóticos)", "AASM Clinical Practice Guideline for Chronic Insomnia 2017"]),

"Agonistas de receptores de melatonina": ("""
Ramelteón | Agonista MT1/MT2; sin dependencia; CYP1A2 | Insomnio de conciliación (adicción, ancianos), jet lag | Fluvoxamina (contraindicada), hiperprolactinemia; eficacia modesta
Tasimelteón | Agonista MT1/MT2 | Trastorno del ciclo no-24 h en ciegos | Costo
Melatonina | Hormona pineal (suplemento) | Jet lag, insomnio leve, niños con TEA | Calidad variable de productos
Agomelatina | MT1/MT2 + antagonista 5-HT2C | Depresión (Europa) | Hepatotoxicidad""", [NOTAS + " — T16", GG + " (Hipnóticos y sedantes)", KZ + " (Sedantes-hipnóticos)", "AASM Clinical Practice Guideline for Chronic Insomnia 2017"]),

"Azapironas (agonistas parciales 5-HT1A)": ("""
Buspirona | Agonista parcial 5-HT1A; sin GABA: no seda, no miorrelaja, sin dependencia; tarda 1–2 semanas; CYP3A4 | TAG (conductores, pacientes con abuso de sustancias) | No sirve de rescate ni para retirar benzodiacepinas; mareo, cefalea
Tandospirona / gepirona | Azapironas similares | Ansiedad, depresión | Poco disponibles
Hidroxizina (comparación) | Antihistamínico H1 sedante | Ansiedad con sedación deseable, pediatría | Sedación, QT
Alprazolam (comparación) | Benzodiacepina | Pánico, ansiedad aguda | Dependencia""", [NOTAS + " — T16", GG + " (Farmacoterapia de la depresión y los trastornos de ansiedad)", KZ + " (Sedantes-hipnóticos)"]),

"Antihistamínicos H1 de primera generación": ("""
Hidroxizina | Piperazina; ansiolítico, antipruriginoso, antiemético; metabolito cetirizina | Ansiedad sin dependencia, prurito, premedicación pediátrica | Sedación, boca seca, QT a dosis altas
Difenhidramina | Etanolamina, muy sedante y anticolinérgica | Insomnio ocasional, alergia aguda, distonía aguda | Delirio en ancianos (Beers), sobredosis anticolinérgica
Doxilamina | Etanolamina | Insomnio (venta libre), náusea del embarazo (con piridoxina) | Sedación residual
Dimenhidrinato / meclizina | Antihistamínicos antivertiginosos | Cinetosis, vértigo | Sedación
Clorfenamina (clorfeniramina) | Alquilamina, menos sedante; vida media 24 h | Rinitis alérgica, embarazo, reacciones transfusionales y a contraste, antigripales | Secreciones espesas, sedación leve
Prometazina | Fenotiazina: H1 + muscarínico + α1 + D2; la más sedante y anticolinérgica | Antiemético potente (quimio, cinetosis, embarazo), sedación | Gangrena por extravasación IV, contraindicada < 2 años, extrapiramidalismo
Ciproheptadina | H1 + antagonista 5-HT2A; solo oral | Antídoto del síndrome serotoninérgico, apetito (anorexia), migraña infantil, urticaria por frío | Sedación, aumento de peso; inhibe ACTH
Carbinoxamina / pirilamina | Etanolamina / etilendiamina | Alergia, rinitis; pirilamina en cólicos menstruales | Anticolinérgicos""", [NOTAS + " — T16, T20", GG + " (Histamina, bradicinina y sus antagonistas)", KZ + " (Histamina, serotonina y alcaloides del cornezuelo)"]),

"Analgésicos no opioides (paraaminofenol)": ("""
Paracetamol | Inhibe COX central (poco peróxido); analgésico y antipirético, no antiinflamatorio; sin daño gástrico ni plaquetario | Fiebre y dolor leve en niños, embarazo, alérgicos a AINE; primer escalón | Sobredosis: NAPQI → necrosis hepática (fase 1 asintomática); antídoto N-acetilcisteína; alcohol y desnutrición
Ácido acetilsalicílico (comparación) | Acetila COX irreversible | Antiagregante, Kawasaki | Reye, sangrado
Metamizol (comparación) | Pirazolona analgésica y espasmolítica | Dolor visceral, fiebre | Agranulocitosis""", [NOTAS + " — T17", GG + " (Antiinflamatorios no esteroideos)", KZ + " (AINE, antirreumáticos y fármacos para la gota)", "Goldfrank's Toxicologic Emergencies (Acetaminophen)"]),

"AINE derivados del ácido propiónico": ("""
Ibuprofeno | No selectivo, reversible; el más seguro en lactancia y niños | Fiebre y dolor en niños, dismenorrea, cierre del conducto arterioso (IV), tocólisis | Bloquea la antiagregación de aspirina si se toma antes; visión borrosa
Naproxeno | Vida media 12–17 h (dos tomas); antiagregación sostenida | Dismenorrea, gota, artritis juvenil, migraña | Menor riesgo cardiovascular, mayor gástrico; ototoxicidad rara; no en 3.er trimestre
Ketoprofeno / fenoprofeno | Antiinflamatorios clásicos | Artritis reumatoide, osteoartritis | Elevan transaminasas
Flurbiprofeno | Oftálmico | Miosis transoperatoria | Transaminasas
Oxaprozina | Vida media muy larga (50 h) | Artritis | Acumulación""", [NOTAS + " — T17", GG + " (Antiinflamatorios no esteroideos)", KZ + " (AINE, antirreumáticos y fármacos para la gota)"]),

"AINE derivados del ácido acético": ("""
Indometacina | El más potente (20× aspirina); inhibe fosfolipasa y migración de neutrófilos | Gota aguda, hemicránea paroxística, cierre del conducto, espondilitis | Cefalea frontal (el más común), discrasias, intolerancia GI; tocolítico semanas 20–32
Ketorolaco | Analgésico potente sin antiinflamación útil; IV, IM, oral, sublingual, oftálmico | Dolor posoperatorio ≤ 5 días, conjuntivitis alérgica | Lesión renal y sangrado; dosis reducida > 65 años
Diclofenaco | Selectividad relativa COX-2; se acumula en líquido sinovial; gel, parche, gotas | Artritis, dismenorrea, migraña | Mayor riesgo cardiovascular; transaminasas; con misoprostol protege el estómago
Sulindaco | Profármaco (sulfuro activo), circulación enterohepática | Poliposis adenomatosa familiar, gota, espondilitis | Hepatitis, pancreatitis; el "más renal-friendly"
Etodolaco | Parcialmente selectivo COX-2 | Analgesia posoperatoria, artritis | Pocos efectos adversos
Nabumetona | Profármaco no ácido | Artritis (no de elección) | Pseudoporfiria, fotosensibilidad
Tolmetina | Se almacena en líquido sinovial | Artritis juvenil (3.ª línea) | Gastrointestinales""", [NOTAS + " — T17, T18", GG + " (Antiinflamatorios no esteroideos)", KZ + " (AINE, antirreumáticos y fármacos para la gota)"]),

"AINE selectivos de COX-2 (coxibs)": ("""
Celecoxib | Sulfonamida selectiva COX-2; CYP2C9; el único con ensayo de seguridad (PRECISION) | Artritis con alto riesgo gastrointestinal, dismenorrea, poliposis familiar | Alergia a sulfas, trombosis, no tras cirugía coronaria
Etoricoxib | El más potente y selectivo; una toma | Gota aguda, osteoartritis, dolor posoperatorio | Hipertensión, infarto
Parecoxib | Profármaco de valdecoxib; el único parenteral | Dolor posoperatorio (sustituto de ketorolaco) | Reacciones cutáneas
Rofecoxib / valdecoxib | Retirados | — | Infartos y trombosis (2004–2005)
Meloxicam (comparación) | Oxicam preferencial COX-2 a dosis baja | Osteoartritis | Pierde selectividad a 15 mg""", [NOTAS + " — T17", GG + " (Antiinflamatorios no esteroideos)", KZ + " (AINE, antirreumáticos y fármacos para la gota)", "PRECISION trial (NEJM 2016)"]),

"AINE derivados del ácido enólico (oxicams)": ("""
Piroxicam | Vida media 50 h: una toma, efecto pleno en 7–12 días; inhibe activación de neutrófilos | Artritis reumatoide, osteoartritis, gota (no dolor agudo) | El más gastrolesivo y cutáneo; sube el litio (contraindicado en bipolares); restringido por la EMA
Meloxicam | Selectividad relativa COX-2 solo a 7.5 mg; vida media 20 h | Osteoartritis, artritis reumatoide y juvenil | Mismo riesgo cardiovascular y renal; pierde selectividad a 15 mg
Tenoxicam / lornoxicam | Oxicams menos usados | Artritis, dolor | Gastrointestinales""", [NOTAS + " — T17, T18", GG + " (Antiinflamatorios no esteroideos)", "EMA: Restrictions on the use of piroxicam (2007)"]),

"Pirazolonas (metamizol)": ("""
Metamizol (dipirona) | Analgésico, antipirético y espasmolítico; poco antiinflamatorio y gastrolesivo; IV, IM, oral | Dolor de vísceras huecas, fiebre refractaria, dolor posoperatorio | Agranulocitosis idiosincrásica (RAM tipo B); hipotensión IV rápida; prohibido en EE. UU.
Fenilbutazona | Pirazolona antiinflamatoria potente | Retirada (uso veterinario) | Anemia aplásica
Propifenazona | Pirazolona en combinaciones analgésicas | Cefalea (combinaciones) | Agranulocitosis
Paracetamol (comparación) | Analgésico-antipirético sin efecto hematológico | Fiebre y dolor | Hepatotoxicidad""", [NOTAS + " — T17", GG + " (Antiinflamatorios no esteroideos)", KZ + " (AINE, antirreumáticos y fármacos para la gota)"]),

"AINE fenamatos": ("""
Ácido mefenámico | Inhibe COX y bloquea receptores de prostaglandinas; uso ≤ 7 días | Dismenorrea, menorragia, dolor de tejidos blandos | Diarrea, anemia hemolítica autoinmune; no en embarazo ni niños
Ácido meclofenámico | Más antiinflamatorio | Artritis, dismenorrea | Diarrea intensa
Ácido flufenámico | Tópico | Dolor musculoesquelético | Igual
Ácido tranexámico (comparación) | Antifibrinolítico, no AINE | Menorragia | Trombosis""", [NOTAS + " — T18", GG + " (Antiinflamatorios no esteroideos)", "FIGO PALM-COEIN; GPC Sangrado uterino anormal (CENETEC)"]),

"Antigotosos antiinflamatorios (colchicina)": ("""
Colchicina | Se une a tubulina: bloquea migración de neutrófilos y el inflamasoma NALP3; CYP3A4/P-gp | Ataque agudo (1.2 + 0.6 mg en 24 h), profilaxis al iniciar hipouricemiante, fiebre mediterránea familiar, pericarditis | Diarrea, mielosupresión, miopatía con estatinas; nunca IV; ajustar en ERC y con claritromicina/ciclosporina
AINE (indometacina, naproxeno, etoricoxib) | Inhiben COX | Ataque agudo (1.ª línea sin contraindicación) | ERC, úlcera, anticoagulación
Corticoides (prednisona, intraarticular) | Antiinflamatorio | Ataque agudo con contraindicación a AINE y colchicina | Hiperglucemia
Canakinumab / anakinra (comparación) | Bloqueo de IL-1 | Gota refractaria | Infecciones, costo""", [NOTAS + " — T18", GG + " (Farmacoterapia de la gota)", KZ + " (Fármacos usados en la gota)", "ACR Guideline for the Management of Gout 2020"]),

"Inhibidores de la xantina oxidasa": ("""
Alopurinol | Análogo de hipoxantina; metabolito oxipurinol (renal, vida media larga) | Gota (1.ª línea), lisis tumoral (profilaxis), litiasis de urato | Hipersensibilidad (HLA-B*58:01, ERC, dosis alta inicial); reducir 75 % azatioprina y mercaptopurina; precipita ataques al inicio
Febuxostat | No purínico, selectivo; metabolismo hepático (UGT, CYP) | Intolerancia o falla a alopurinol, ERC moderada | Mortalidad cardiovascular (CARES); misma interacción con azatioprina y teofilina
Topiroxostat | No purínico (Japón) | Hiperuricemia | Hepatotoxicidad
Rasburicasa (comparación) | Uricasa: degrada urato ya formado | Lisis tumoral | G6PD""", [NOTAS + " — T18", GG + " (Farmacoterapia de la gota)", KZ + " (Fármacos usados en la gota)", "ACR Guideline for the Management of Gout 2020"]),

"Uricosúricos": ("""
Probenecid | Inhibe URAT1 (reabsorción de urato) y la secreción de aniones orgánicos | Gota por hipoexcreción con función renal normal; prolongar penicilinas | Cálculos (hidratar, alcalinizar); salicilatos lo anulan; no con TFG < 50
Sulfinpirazona | Mismo mecanismo, más irritación gástrica | Gota tofácea | Gastrointestinales
Benzbromarona | Uricosúrico potente, útil en ERC | Gota con ERC (donde está disponible) | Hepatotoxicidad grave
Lesinurad | Inhibidor URAT1 y OAT4; CYP2C9 | Solo combinado con inhibidor de xantina oxidasa | Insuficiencia renal aguda (retirado en EE. UU.)
Losartán (comparación) | ARA II con efecto URAT1 | Hipertenso con gota | —""", [NOTAS + " — T18", GG + " (Farmacoterapia de la gota)", KZ + " (Fármacos usados en la gota)"]),

"Uricasas recombinantes": ("""
Rasburicasa | Urato oxidasa recombinante (Aspergillus en Saccharomyces); vida media 12–23 h | Síndrome de lisis tumoral (alto riesgo o establecido), hiperuricemia oncológica pediátrica | Hemólisis y metahemoglobinemia en déficit de G6PD; muestras en hielo; anticuerpos con dosis repetidas
Pegloticasa | Uricasa porcina pegilada; vida media 6–14 días; IV cada 2 semanas | Gota tofácea refractaria | Anticuerpos (pérdida de eficacia, anafilaxia: suspender si urato > 6 preinfusión); G6PD; con metotrexato
Alopurinol (comparación) | Previene la síntesis, no degrada el urato existente | Profilaxis de lisis tumoral | Acumula xantina""", [NOTAS + " — T18", GG + " (Farmacoterapia de la gota)", "ACR Guideline for the Management of Gout 2020"]),

"Diuréticos tiazídicos": ("""
Hidroclorotiazida | Inhibe Na+/Cl- en el túbulo distal; vida media 6–12 h; techo bajo | HTA (1.ª línea), edema leve, litiasis por hipercalciuria, diabetes insípida nefrogénica | Hipo-Na/K, hiper-GLUC (glucosa, lípidos, urato → gota, calcio); ineficaz con TFG < 30
Clortalidona | Vida media 40–60 h, más potente; evidencia en eventos (ALLHAT, SPRINT) | HTA (preferida por guías) | Más hipokalemia e hiponatremia
Indapamida | Tiazida-like con efecto vasodilatador; neutra en lípidos | HTA, evidencia en ancianos (HYVET) | Hiponatremia
Metolazona | Tiazida-like (quinazolina) que funciona con TFG < 30; vida media 20 h | Bloqueo secuencial con furosemida en IC y ERC | Hipokalemia e hiponatremia intensas: electrolitos diarios
Clorotiazida | La primera tiazida; biodisponibilidad oral 50 %; la ÚNICA IV | Bloqueo secuencial en hospitalizados sin vía oral | Contraindicada en embarazo (clase)
Usos paradójicos (clase) | Retienen calcio y reducen la orina por contracción de volumen | Diabetes insípida nefrogénica (#4), litiasis por hipercalciuria (#3), osteoporosis | —
Furosemida (comparación) | Diurético de asa (calciúrico) | Edema, IC, hipercalcemia | También eleva el urato""", [NOTAS + " — T18, T21", GG + " (Diuréticos)", KZ + " (Diuréticos)", "ACR Guideline for the Management of Gout 2020"]),

"Opioides agonistas potentes": ("""
Morfina | Prototipo µ; hidrofílica; M6G activo y M3G excitatorio; libera histamina; vida media 2 h | Dolor oncológico (3.er escalón, oral), disnea terminal, edema pulmonar | Acumulación en ERC; asma, cólico biliar, hipertensión intracraneal; estreñimiento sin tolerancia
Fentanilo | 100× morfina; muy liposoluble; sin metabolitos activos; no libera histamina | Anestesia, parche transdérmico (dolor crónico), transmucoso (irruptivo), ERC | Rigidez torácica, bradicardia; parche tarda 12–24 h
Metadona | Agonista µ + antagonista NMDA; vida media 15–60 h; CYP3A4 | Mantenimiento en dependencia, dolor neuropático, rotación | QT largo (hERG), acumulación, conversión no lineal; rifampicina precipita abstinencia
Meperidina | Fenilpiperidina antimuscarínica (midriasis); serotoninérgica | Escalofríos posanestésicos (dosis única) | Normeperidina: convulsiones sin respuesta a naloxona; síndrome serotoninérgico con IMAO; no > 48 h
Oxicodona | Congénere semisintético (tebaína); biodisponibilidad oral alta; CYP3A4/2D6 | Dolor moderado-intenso oral | Abuso (OxyContin triturado = epidemia); con paracetamol o naloxona
Hidromorfona / oximorfona | Semisintéticos 5–10× morfina | Dolor intenso, ERC (hidromorfona) | Sobredosis por confusión de potencia
Remifentanilo | Éster hidrolizado por esterasas: vida media sensible al contexto 3–5 min | Anestesia total IV, procedimientos breves | Hiperalgesia y dolor al suspender; rigidez
Sufentanilo / alfentanilo | 1 000× / 10× morfina; ultrarrápidos | Anestesia | No intrarraquídeo con glicina (clase)""", [NOTAS + " — T19", GG + " (Opioides)", KZ + " (Agonistas y antagonistas opioides)", "OMS: Directrices sobre el tratamiento del dolor por cáncer 2018"]),

"Opioides agonistas débiles (segundo escalón)": ("""
Tramadol | µ débil (metabolito por CYP2D6) + inhibe recaptura de NA y 5-HT; con paracetamol | Dolor moderado (2.º escalón), dolor mixto/neuropático, cólico | Convulsiones (> 400 mg, tricíclicos), síndrome serotoninérgico (ISRS, IMAO); metabolizadores lentos sin analgesia
Codeína | Profármaco → morfina (10 %, CYP2D6); antitusivo | Dolor leve-moderado, tos (10–20 mg) | Ultrarrápidos: depresión respiratoria (< 12 años, amigdalectomía, lactancia); lentos sin efecto
Tapentadol | µ + inhibe recaptura de NA (poco 5-HT) | Dolor neuropático, moderado-intenso | Serotoninérgico menor; convulsiones
Hidrocodona | Semisintético de codeína, 8–10× morfina según la clase; CYP2D6/3A4 | Dolor (con paracetamol, Vicodin), tos | Acumulación de metabolitos; abuso
Dihidrocodeína | Derivado de codeína | Dolor moderado, tos | Igual que codeína
Propoxifeno | Retirado | — | Cardiotóxico""", [NOTAS + " — T19", GG + " (Opioides)", KZ + " (Agonistas y antagonistas opioides)", "OMS: Escalera analgésica"]),

"Opioides agonistas-antagonistas mixtos": ("""
Pentazocina | Agonista κ / antagonista débil µ (benzomorfano); techo; efecto simpaticomimético a dosis altas | Dolor moderado-intenso, complemento anestésico | Disforia, alucinaciones, sube presión y frecuencia (no en infarto); precipita abstinencia en dependientes
Nalbufina | Agonista κ / antagonista µ; no sube la presión | Analgesia obstétrica y posoperatoria; prurito por opioides | Psicotomiméticos a dosis altas; precipita abstinencia
Butorfanol | Agonista κ / antagonista µ; nasal, IV, IM | Migraña (nasal), dolor agudo | Somnolencia, "sensación de flotar", sube presión pulmonar
Buprenorfina | Agonista parcial µ de alta afinidad, antagonista κ | Dependencia a opioides, dolor crónico (parche) | Techo respiratorio; abstinencia precipitada si hay agonista completo
Naloxona (comparación) | Antagonista puro | Sobredosis | Los revierte de forma incompleta""", [NOTAS + " — T04, T19", GG + " (Opioides)", KZ + " (Agonistas y antagonistas opioides)"]),

"Antitusivos de acción central": ("""
Dextrometorfano | Isómero D del levorfanol; antitusivo central sin efecto opioide; antagonista NMDA a dosis altas; serotoninérgico; CYP2D6 | Tos seca (venta libre); con quinidina, afecto pseudobulbar; con bupropión, depresión | Abuso ("robotripping"), síndrome serotoninérgico con IMAO/ISRS, disociación
Codeína | Opioide antitusivo de referencia | Tos seca (10–20 mg) | Miosis, depresión respiratoria, dependencia
Benzonatato | Anestésico local periférico (receptores de estiramiento) | Tos seca | Convulsiones si se mastica la cápsula; no central
Levodropropizina / cloperastina | Antitusivos periféricos y mixtos | Tos seca | Sedación (cloperastina)""", [NOTAS + " — T19", GG + " (Opioides)", KZ + " (Agonistas y antagonistas opioides)"]),

"Antihistamínicos H1 de segunda generación": ("""
Loratadina | Piperidina; no cruza BHE (P-gp); profármaco de desloratadina (CYP3A4/2D6); vida media larga | Urticaria crónica (hasta 4× dosis), rinitis alérgica, embarazo, niños ≥ 2 años | Sin sedación ni anticolinérgicos; interacción leve con inhibidores de CYP
Desloratadina | Metabolito activo de loratadina; 27 h; sin CYP; "regulador de mastocitos" | Rinitis y urticaria pediátricas (desde 6 meses); #1 antigripal (clase) | No recomendada en embarazo (clase)
Fexofenadina | Metabolito activo de terfenadina; sin CYP, eliminación fecal; la menos sedante (pilotos) | Rinitis alérgica, urticaria crónica | Jugos de frutas y antiácidos con aluminio bajan su absorción (OATP)
Cetirizina | Metabolito de hidroxizina; la única de 2.ª generación que seda algo; embarazo | Urticaria, rinitis, dermatitis atópica | Somnolencia leve
Levocetirizina | Enantiómero activo de cetirizina | Rinitis alérgica | Menos efectos adversos
Azelastina | Ftalazinona tópica (nasal y oftálmica); estabiliza mastocitos | Rinitis alérgica moderada-grave (con fluticasona), conjuntivitis | Cacogeusia (sabor amargo), epistaxis
Olopatadina / ketotifeno | Antihistamínicos tópicos oftálmicos con estabilización de mastocitos | Conjuntivitis alérgica | Ardor local
Terfenadina / astemizol | Retirados | — | Torsades de pointes (hERG) con ketoconazol y eritromicina""", [NOTAS + " — T20", GG + " (Histamina, bradicinina y sus antagonistas)", KZ + " (Histamina, serotonina y alcaloides del cornezuelo)", "ARIA 2020; International Urticaria Guideline 2022"]),

"Antagonistas H2": ("""
Cimetidina | Primer anti-H2; inhibe CYP1A2, 2C9, 2D6 y 3A4; antiandrógeno | Pirosis (venta libre), úlcera, ERGE (2.ª línea tras IBP) | Ginecomastia, impotencia, galactorrea; sube warfarina, fenitoína, teofilina; confusión en ancianos
Ranitidina | Retirada en 2020 por NDMA | (Histórico) ERGE, úlcera, profilaxis de estrés | Cancerígeno potencial
Famotidina | El más potente; sin interacciones con CYP ni efecto antiandrogénico | ERGE nocturno, úlcera, Zollinger-Ellison, profilaxis | Taquifilaxia en días; ajustar en ERC
Nizatidina | Biodisponibilidad oral completa | Úlcera por AINE, ERGE, pirosis | Igual
Omeprazol (comparación) | Inhibidor de bomba de protones, más potente | ERGE (1.ª línea), H. pylori | Interacción con clopidogrel (CYP2C19); hipomagnesemia""", [NOTAS + " — T20", GG + " (Farmacoterapia de la acidez gástrica)", KZ + " (Fármacos usados en enfermedades gastrointestinales)", "ACG Clinical Guideline: GERD 2022"]),

"Inhibidores de la anhidrasa carbónica": ("""
Acetazolamida | Sulfonamida oral; inhibe la enzima del túbulo proximal (pierde bicarbonato, acidosis metabólica), plexo coroideo y cuerpo ciliar; diurético débil | Mal de montaña, glaucoma, hipertensión intracraneal idiopática, alcalosis metabólica, epilepsia | Parestesias, disgeusia, litiasis, somnolencia; cirrosis (encefalopatía), alergia a sulfas
Metazolamida | Igual, vida media más larga (14 h) | Glaucoma | Igual
Dorzolamida / brinzolamida | Tópicas oftálmicas (menos humor acuoso) | Glaucoma de ángulo abierto (asmáticos) | Sabor amargo, ardor; sulfas
Topiramato (comparación) | Anticonvulsivante que inhibe la enzima | Hipertensión intracraneal idiopática, migraña | Litiasis, acidosis, cognición""", [NOTAS + " — T21", GG + " (Diuréticos)", KZ + " (Diuréticos)", "Wilderness Medical Society Guidelines 2019"]),

"Diuréticos osmóticos": ("""
Manitol | Alcohol de azúcar IV; se filtra y no se reabsorbe; extrae agua del intracelular | Hipertensión intracraneal, presión intraocular preoperatoria, síndrome de desequilibrio | IC (edema pulmonar), anuria, hemorragia activa; osmolaridad < 320; hiponatremia luego hipernatremia
Glicerina | Osmótico oral, se metaboliza a glucosa; vida media de minutos | Glaucoma agudo (bajar PIO antes de iridotomía) | Hiperglucemia (diabéticos), náusea
Isosorbide (oral) | Osmótico oral sin efecto en glucosa | Glaucoma agudo en diabéticos | Náusea
Urea | IV | Edema cerebral (histórico) | Trombosis, rebote
Salino hipertónico (comparación) | Osmótico con sodio | Hipertensión intracraneal, hiponatremia sintomática | Hipernatremia, desmielinización si se corrige rápido""", [NOTAS + " — T21", GG + " (Diuréticos)", KZ + " (Diuréticos)", "Brain Trauma Foundation Guidelines 4.ª ed."]),

"Diuréticos de asa": ("""
Furosemida | Sulfonamida; Na+/K+/2Cl- (sitio del cloro); biodisponibilidad oral 10–90 %; venodilata antes de la diuresis | Edema pulmonar agudo (#1), IC, hipercalcemia (tras salino), edema nefrótico y cirrótico, hiperkalemia | Hipokalemia, alcalosis, hipocalcemia, hipomagnesemia, hiperuricemia, ototoxicidad; AINE la bloquean; alergia a sulfas
Bumetanida | 40× más potente por mg; biodisponibilidad 80–100 % | Edema con mala absorción de furosemida; oral, IV, IM | Igual perfil
Torasemida | Biodisponibilidad constante, 12–16 h, metabolismo hepático (CYP2C9), leve antialdosterónico | IC crónica (una toma), edema por lupus/glomerulonefritis (clase) | Igual mortalidad que furosemida (TRANSFORM-HF)
Ácido etacrínico | NO sulfonamida (fenoxiacético); biodisponibilidad 100 % | Alérgicos a sulfonamidas | El MÁS ototóxico y gastrolesivo
Tiazidas (comparación) | Túbulo distal, techo bajo, retienen calcio | HTA | Hiponatremia, hipercalcemia""", [NOTAS + " — T21", GG + " (Diuréticos)", KZ + " (Diuréticos)", "ESC Guidelines heart failure 2021"]),

"Antagonistas del receptor de mineralocorticoides": ("""
Espironolactona | Esteroide; antagonista competitivo del receptor en distal/colector; efecto en 3–5 días; metabolito canrenona; afinidad a receptores de progesterona y andrógenos | Ascitis cirrótica (#1, con furosemida 100:40), IC con FEVI reducida (RALES), hiperaldosteronismo primario, HTA resistente (4.º fármaco), hirsutismo/acné | Hiperkalemia (IECA/ARA II, ERC), ginecomastia, impotencia, irregularidad menstrual, acidosis; la aspirina reduce su eficacia (clase)
Eplerenona | Selectivo (sin efectos sexuales), menos potente; CYP3A4 | IC posinfarto (EPHESUS), IC clase II (EMPHASIS-HF), ginecomastia por espironolactona | Hiperkalemia; no con ketoconazol/claritromicina; ERC no oligúrica (clase)
Finerenona | No esteroideo, alta afinidad, distribución equilibrada riñón/corazón | Nefropatía diabética con albuminuria residual (FIDELIO, FIGARO) | Hiperkalemia (K < 5, TFG > 25); CYP3A4
Canrenona | Metabolito activo IV/oral (Europa) | Ascitis, IC | Hiperkalemia
Amilorida (comparación) | Bloquea ENaC, no el receptor | Liddle, DI por litio | Hiperkalemia""", [NOTAS + " — T22", GG + " (Diuréticos)", KZ + " (Diuréticos)", "ESC HF 2021; AASLD Ascites 2021; Endocrine Society PA 2016"]),

"Ahorradores de potasio (bloqueadores de ENaC)": ("""
Amilorida | Bloquea ENaC del túbulo colector desde la luz; no se metaboliza (renal); diurético débil | Síndrome de Liddle, diabetes insípida por litio (#1 clase), fibrosis quística (aerosol), con tiazidas para conservar potasio, hiperaldosteronismo (2.ª línea) | Hiperkalemia (IECA/ARA II, ERC, suplementos de K), acidosis; los AINE la inhiben
Triamtereno | Pteridina profármaco (sulfato de 4-hidroxitriamtereno); casi siempre con hidroclorotiazida | HTA y edema (combinación), Liddle | Cálculos radiolúcidos y cristaluria, falla renal con AINE, antifolato (megaloblastosis), menor tolerancia a glucosa, fotosensibilidad
Espironolactona (comparación) | Antagonista del receptor de aldosterona | Cirrosis, IC, hiperaldosteronismo | Ginecomastia
Trimetoprim (comparación) | Bloquea ENaC como efecto adverso | Antibiótico | Hiperkalemia a dosis altas""", [NOTAS + " — T22", GG + " (Diuréticos)", KZ + " (Diuréticos)"]),

"Inhibidores de SGLT2 (gliflozinas)": ("""
Empagliflozina | Inhibe SGLT2 proximal: glucosuria, natriuresis, baja peso y presión | Diabetes con enfermedad cardiovascular (EMPA-REG), IC de cualquier FEVI (EMPEROR), ERC (EMPA-KIDNEY) | Micosis genital, ITU, depleción de volumen, cetoacidosis euglucémica (suspender 3 días antes de cirugía), Fournier raro
Dapagliflozina | Selectivo SGLT2 | IC de cualquier FEVI (DAPA-HF, DELIVER), ERC con o sin diabetes (DAPA-CKD), diabetes | Igual perfil; sin señal de amputación
Canagliflozina | Inhibe también SGLT1 intestinal (débil); la primera (2013) | Nefropatía diabética (CREDENCE), riesgo cardiovascular (CANVAS) | Amputaciones y fracturas (CANVAS): evitar en arteriopatía periférica
Ertugliflozina / sotagliflozina | Ertugliflozina neutra en eventos (VERTIS); sotagliflozina inhibe SGLT1 y SGLT2 | Diabetes; sotagliflozina en IC (SOLOIST) | Igual perfil de clase
Metformina (comparación) | Biguanida, primera línea glucémica | Diabetes tipo 2 | Acidosis láctica, no con TFG < 30""", [NOTAS + " — T22", "ADA Standards of Care 2024", "ESC Guidelines heart failure 2021 y actualización 2023", "KDIGO Diabetes in CKD 2022"]),

"Antagonistas de vasopresina (vaptanos)": ("""
Tolvaptán | Antagonista selectivo V2 oral: acuaresis (agua libre); vida media 12–24 h | Hiponatremia euvolémica/hipervolémica (SIADH, IC, cirrosis) en hospital ≤ 30 días; poliquistosis renal (TEMPO, REPRISE) | Corrección rápida (desmielinización osmótica), sed, hepatotoxicidad (PFH mensuales en ADPKD); no en hipovolemia ni anuria
Conivaptán | Antagonista V1a y V2, solo IV, máximo 4 días | Hiponatremia euvolémica e hipervolémica hospitalizada | Desmielinización osmótica, flebitis; no ambulatorio (clase); CYP3A4
Mozavaptán / lixivaptán | Selectivos V2 (Japón / en desarrollo) | Hiponatremia por SIADH | Xerostomía, PFH
Demeclociclina (comparación) | Tetraciclina que induce DI nefrogénica | SIADH crónico (histórico) | Nefrotoxicidad, lento
Desmopresina (comparación) | Agonista V2 | Diabetes insípida central, enuresis, von Willebrand | Hiponatremia""", [NOTAS + " — T22", GG + " (Diuréticos; Vasopresina)", "ERBP/ESE Hyponatraemia Guideline 2014", "KDIGO ADPKD 2025"]),

"Péptidos natriuréticos e inhibidores de neprilisina": ("""
Nesiritida | BNP humano recombinante IV: GMPc, venodilatación y vasodilatación arterial, natriuresis | IC aguda con disnea en reposo (alivio sintomático) | Hipotensión (PAS < 90); sin beneficio en mortalidad (ASCEND-HF); uso marginal
Carperitida | ANP recombinante (Japón) | IC aguda | Hipotensión; no disponible
Sacubitril/valsartán | Inhibidor de neprilisina (más péptidos natriuréticos y bradicinina) + ARA II | IC con FEVI reducida sintomática (PARADIGM-HF), FEVI preservada (PARAGON) | Angioedema (lavado de 36 h desde IECA), hipotensión, hiperkalemia, falla renal; sube BNP (vigilar NT-proBNP); embarazo
Enalapril (comparación) | IECA de referencia en IC | IC con FEVI reducida | Tos, angioedema; inferior a ARNI en PARADIGM""", [NOTAS + " — T22", GG + " (Tratamiento de la insuficiencia cardiaca)", "ESC Guidelines heart failure 2021", "PARADIGM-HF (NEJM 2014); ASCEND-HF (NEJM 2011)"]),

"Inhibidores de la enzima convertidora de angiotensina (IECA)": ("""
Captopril | Activo (no profármaco), grupo sulfhidrilo, vida media 2 h, 2–3 tomas; oral o sublingual en 15 min | Urgencia hipertensiva, IC, renograma con captopril | Disgeusia, exantema, proteinuria, neutropenia (sulfhidrilo); tos, hiperkalemia, angioedema
Enalapril | Profármaco (esterasas hepáticas) → enalaprilato; vida media efectiva 11 h | HTA (1.ª línea, diabéticos, nefropatía), IC, posinfarto | Tos por bradicinina, angioedema, hiperkalemia, creatinina +30 % aceptable; embarazo, estenosis bilateral
Enalaprilato | Metabolito activo, único IECA IV | Emergencias hipertensivas con IC aguda, renovascular unilateral | Respuesta impredecible con renina alta; infarto agudo
Lisinopril | Activo, hidrofílico, sin metabolismo hepático, eliminación renal, una toma | HTA (ALLHAT), IC con agotamiento de sodio (clase) | Angioedema (más en afrodescendientes), hiperkalemia
Ramipril | Profármaco, cinética trifásica (ECA tisular), una toma | Alto riesgo cardiovascular (HOPE), IC posinfarto (AIRE), nefropatía | Fetotoxicidad, tos
Quinapril / trandolapril / perindopril | Profármacos de eliminación bifásica; perindopril en HYVET/EUROPA | HTA, IC | Igual perfil de clase
Fosinopril / benazepril | Fosinopril: grupo fosfinato, eliminación hepática y renal; benazepril se acumula en pulmón (clase) | HTA con ERC (fosinopril) | Igual perfil""", [NOTAS + " — T23", GG + " (Renina y angiotensina; Tratamiento de la hipertensión)", KZ + " (Antihipertensivos)", "ACC/AHA Hypertension Guideline 2017"]),

"Antagonistas del receptor AT1 de angiotensina II (ARA II)": ("""
Losartán | Bloqueo AT1 competitivo insalvable; metabolito EXP3174 (CYP2C9/3A4) más potente; uricosúrico (URAT1); antiagregante débil | HTA con gota, tos por IECA, hipertrofia ventricular (LIFE), nefropatía diabética (RENAAL), Marfan | Hiperkalemia, fetotoxicidad; no con aliskiren en diabéticos
Valsartán | Alimentos reducen su absorción; eliminación hepática | IC (Val-HeFT), posinfarto (VALIANT), HTA; componente del ARNI | Igual perfil
Candesartán | Profármaco (cilexetilo), unión insalvable lenta, efecto 24 h | IC intolerante a IECA (CHARM), profilaxis de migraña | Hiperkalemia y falla renal si se suma a IECA
Irbesartán | Vida media 11–15 h | Nefropatía diabética (IDNT, IRMA-2), HTA | Igual perfil
Telmisartán | Vida media 24 h (la más larga), eliminación biliar, sin ajuste renal, agonista parcial PPAR-γ | HTA con ERC y síndrome metabólico, alto riesgo (ONTARGET) | No combinar con IECA (ONTARGET)
Olmesartán / azilsartán | Profármacos medoxomilo | HTA | Olmesartán: enteropatía tipo esprúe
Eprosartán | Vida media 5–9 h | HTA | Igual perfil""", [NOTAS + " — T23", GG + " (Renina y angiotensina; Tratamiento de la hipertensión)", KZ + " (Antihipertensivos)", "ACC/AHA Hypertension Guideline 2017"]),

"Inhibidores directos de renina": ("""
Aliskiren | Inhibidor competitivo no peptídico de la renina: baja angiotensina I, II y aldosterona; biodisponibilidad oral 3 %; vida media 20–45 h | HTA leve a moderada (solo o con hidroclorotiazida) | Diarrea, angioedema; contraindicado con IECA/ARA II en diabéticos y ERC (ALTITUDE), embarazo
Losartán (comparación) | Bloquea AT1 | HTA, nefropatía diabética | Hiperkalemia
Enalapril (comparación) | Inhibe la ECA | HTA, IC | Tos, angioedema""", [NOTAS + " — T23", GG + " (Renina y angiotensina)", KZ + " (Antihipertensivos)", "ALTITUDE (NEJM 2012)"]),

"Calcioantagonistas dihidropiridínicos": ("""
Amlodipino | Vida media 35–50 h (una toma, inicio gradual); vascular > cardiaco; CYP3A4 | HTA (ALLHAT, ASCOT), ancianos y afrodescendientes, angina vasoespástica, embarazo (2.ª línea) | Edema maleolar (no responde a diuréticos), cefalea, rubor, hiperplasia gingival
Nifedipino | Prototipo, acción corta (usar liberación prolongada); taquicardia refleja | Raynaud (1.ª línea), HTA en embarazo (oral), tocólisis, angina vasoespástica, acalasia | NUNCA sublingual en crisis hipertensivas (infarto, EVC)
Nicardipino / clevidipina | IV titulables, acción corta | Emergencias hipertensivas, hemorragia subaracnoidea | Hipotensión, taquicardia refleja; clevidipina en lípidos (huevo/soya)
Nimodipino | Liposoluble, selectivo cerebral | Vasoespasmo por hemorragia subaracnoidea (oral) | Hipotensión
Felodipino / lercanidipino | Larga duración, menos edema (lercanidipino) | HTA | Edema, cefalea
Verapamilo (comparación) | No dihidropiridina, cardiaco | Arritmias supraventriculares | Estreñimiento, bradicardia""", [NOTAS + " — T23", GG + " (Tratamiento de la hipertensión; Isquemia miocárdica)", KZ + " (Antihipertensivos)", "ACC/AHA Hypertension Guideline 2017"]),

"Calcioantagonistas no dihidropiridínicos": ("""
Verapamilo | Fenilalquilamina; el más cardiaco (nodo AV y miocardio): cronotrópico, dromotrópico e inotrópico negativo; clase IV; inhibe CYP3A4 y P-gp | TSVP (tras adenosina), control de frecuencia en FA, angina, migraña y cefalea en racimos, miocardiopatía hipertrófica | Estreñimiento (el más frecuente), bradicardia, bloqueo AV; no con betabloqueador IV, ni en IC con FEVI reducida ni en WPW con FA; sube la digoxina
Diltiazem | Benzotiazepina intermedia (nodo AV + dilata coronarias); menos inotrópico negativo | Control de frecuencia en FA (asma/EPOC), angina vasoespástica y estable, TSVP | Bradicardia, edema, cefalea; mismas contraindicaciones; CYP3A4
Adenosina (comparación) | Agonista A1: bloqueo AV de segundos | TSVP (1.ª línea) | Rubor, disnea, broncoespasmo
Betabloqueadores (comparación) | Bloqueo β1 del nodo AV | FA, TSVP, IC (FEVI reducida) | Broncoespasmo, bradicardia""", [NOTAS + " — T23", GG + " (Antiarrítmicos; Tratamiento de la hipertensión)", KZ + " (Antiarrítmicos)", "AHA/ACC/HRS SVT Guideline 2015; ESC AF 2024"]),

"Vasodilatadores directos": ("""
Hidralazina | Vasodilatador arteriolar (baja Ca intracelular, abre canales de K); oral e IV; acetilación | Preeclampsia grave (IV), IC con nitratos en afrodescendientes (A-HeFT), HTA resistente | Taquicardia refleja, retención de sodio (dar con betabloqueador y diurético), lupus inducido (acetiladores lentos, > 200 mg), angina; contraindicada en coronariopatía (clase)
Minoxidil | Profármaco (sulfato) activador de canales K-ATP: el vasodilatador oral más potente | HTA resistente, sobre todo en ERC; tópico en alopecia androgénica | Hipertricosis, derrame pericárdico, IC, retención hídrica; siempre con betabloqueador y diurético de asa
Nitroprusiato de sodio | Profármaco que libera NO y cianuro: dilata arterias y venas en 1–2 min, efecto de 3 min; IV, fotosensible | Emergencias hipertensivas, disección (con betabloqueador), IC aguda con poscarga alta, síndrome serotoninérgico (clase) | Cianuro (acidosis láctica, saturación venosa alta; > 48 h, ERC, > 2 µg/kg/min) y tiocianato; antídotos tiosulfato o hidroxocobalamina; rebote al suspender
Diazóxido | Activador de canales K-ATP; inhibe insulina | Hipoglucemia por insulinoma; HTA (histórico) | Hiperglucemia, retención hídrica
Nitroglicerina (comparación) | Nitrato venoso > arterial | Angina, edema pulmonar hipertensivo | Cefalea, tolerancia""", [NOTAS + " — T23", GG + " (Tratamiento de la hipertensión; Tratamiento de la insuficiencia cardiaca)", KZ + " (Antihipertensivos; Vasodilatadores)", "ACC/AHA Hypertension Guideline 2017"]),

"Depletores de catecolaminas (reserpina)": ("""
Reserpina | Alcaloide de Rauwolfia; bloqueo irreversible de VMAT2: agota NA, dopamina y serotonina en periferia y SNC; efecto lento y prolongado | HTA de bajo costo (con tiazida); histórico en psicosis y corea | Depresión con riesgo suicida (contraindicada con antecedente), sedación, congestión nasal, bradicardia, úlcera péptica, parkinsonismo, pseudotolerancia por retención de sal
Guanadrel / guanetidina | Falsos neurotransmisores que agotan NA en la neurona posganglionar periférica (no SNC) | HTA refractaria (histórico) | Hipotensión ortostática (ejercicio, alcohol, calor), eyaculación retrógrada, diarrea; no en feocromocitoma ni ERC (clase)
Metirosina (comparación) | Inhibe tirosina hidroxilasa | Feocromocitoma | Sedación, cristaluria
Tetrabenazina / deutetrabenazina (comparación) | Inhibidores reversibles de VMAT2 | Corea de Huntington, discinesia tardía | Depresión, parkinsonismo""", [NOTAS + " — T23", GG + " (Tratamiento de la hipertensión; Agonistas y antagonistas adrenérgicos)", KZ + " (Antihipertensivos)"]),
# ── Tablas añadidas el 9 de septiembre de 2026 ────────────────────────────
# Para los Exámenes Simulacros: 74 fármacos de los 20 exámenes no caían en
# ninguna de las 89 familias y se quedaban sin ventana de «Repasar sobre este
# fármaco». Mismo formato, mismas fuentes citables; escritas desde Goodman &
# Gilman y Katzung. Las cargó Claude a petición de Sairam: revisar antes del
# parcial si algún dato choca con lo visto en clase.

"Bloqueadores neuromusculares": ("""
Succinilcolina | Despolarizante (agonista nicotínico que no se hidroliza en la placa); bloqueo de fase I con fasciculaciones; la degrada la pseudocolinesterasa plasmática; inicio 1 min, dura 5–10 min | Intubación de secuencia rápida | Hiperkalemia (quemados, denervación, aplastamiento), hipertermia maligna, bradicardia, dolor muscular, apnea prolongada con colinesterasa atípica; NO se revierte con neostigmina
Rocuronio | No despolarizante aminoesteroide; inicio 1–2 min (el más rápido de los no despolarizantes); eliminación hepática | Secuencia rápida cuando la succinilcolina está contraindicada; mantenimiento | Reversión con sugammadex; anafilaxia (la más frecuente entre los bloqueadores)
Vecuronio | Aminoesteroide de duración intermedia; sin liberación de histamina ni efecto vagal | Cirugía general; paciente cardiópata | Acumulación en insuficiencia hepática y renal; miopatía en UCI
Pancuronio | Aminoesteroide de acción larga; bloqueo vagal → taquicardia; eliminación renal | Cirugía prolongada (histórico) | Taquicardia e hipertensión; acumulación en ERC
Atracurio | Bencilisoquinolina; eliminación de Hofmann (independiente de hígado y riñón) y esterasas; libera histamina | Insuficiencia hepática o renal | Hipotensión y broncoespasmo por histamina; laudanosina (convulsiones en infusiones largas)
Cisatracurio | Isómero del atracurio; eliminación de Hofmann; casi no libera histamina | UCI y falla orgánica | Laudanosina en infusión prolongada""", [GG + " (Agentes bloqueadores neuromusculares)", KZ + " (Relajantes del músculo esquelético)"]),

"Reversores del bloqueo neuromuscular": ("""
Sugammadex | γ-ciclodextrina que encapsula rocuronio y vecuronio en plasma; reversión completa en 2–3 min desde bloqueo profundo | Revertir aminoesteroides (rocuronio, vecuronio) | No sirve para succinilcolina ni bencilisoquinolinas; bradicardia, anafilaxia; inactiva anticonceptivos hormonales 7 días
Neostigmina (+ glicopirrolato) | Inhibe la colinesterasa: más ACh compite con el bloqueador; solo desde bloqueo superficial (TOF ≥ 2); se da con antimuscarínico | Revertir cualquier no despolarizante | Bradicardia, broncoespasmo, náusea; si se da con el bloqueo profundo no revierte; prolonga el bloqueo de succinilcolina
Edrofonio | Anticolinesterásico de acción corta | Prueba diagnóstica de miastenia (histórico) | Efectos muscarínicos""", [GG + " (Agentes bloqueadores neuromusculares)", KZ + " (Relajantes del músculo esquelético)"]),

"Relajantes musculares de acción directa y espasmolíticos": ("""
Dantroleno | Bloquea el receptor de rianodina (RyR1) del retículo sarcoplásmico: menos liberación de calcio en el músculo esquelético | Hipertermia maligna (elección, IV), síndrome neuroléptico maligno, espasticidad | Hepatotoxicidad con uso crónico, debilidad generalizada, no con verapamilo IV (hiperkalemia)
Baclofeno | Agonista GABA-B en la médula espinal: reduce reflejos mono y polisinápticos | Espasticidad de esclerosis múltiple y lesión medular (oral o intratecal) | Sedación; la suspensión brusca da abstinencia con convulsiones e hipertermia (sobre todo intratecal)
Tizanidina | Agonista α2 central: reduce la liberación de aminoácidos excitadores en la médula | Espasticidad | Hipotensión, sedación, hepatotoxicidad; interacciona con ciprofloxacino y fluvoxamina (CYP1A2)
Ciclobenzaprina | Estructura tricíclica; acción central en el tallo cerebral | Espasmo muscular agudo (no espasticidad) | Efectos anticolinérgicos, sedación; no con IMAO""", [GG + " (Agentes bloqueadores neuromusculares; espasmolíticos)", KZ + " (Relajantes del músculo esquelético)"]),

"Heparinas y anticoagulantes parenterales": ("""
Heparina no fraccionada (HNF) | Potencia a la antitrombina III: inhibe trombina (IIa) y Xa por igual; no cruza placenta; vida media 1–2 h; IV o SC | Anticoagulación aguda (TEP, SCA), embarazo, ERC, cuando puede hacer falta revertir rápido | Se vigila con TTPa; sangrado; trombocitopenia inducida por heparina (HIT) a los 5–10 días; osteoporosis; antídoto: protamina
Enoxaparina (HBPM) | Fragmento más corto: inhibe más Xa que IIa; biodisponibilidad SC ~90 %, vida media más larga; eliminación renal | Profilaxis y tratamiento de TEV, SCA, embarazo | No requiere TTPa (anti-Xa solo en ERC, obesidad, embarazo); ajustar con depuración < 30; menos HIT; la protamina la revierte solo en parte
Fondaparinux | Pentasacárido sintético: inhibe solo Xa vía antitrombina; una dosis SC al día | Profilaxis de TEV; alternativa en HIT | Eliminación renal (no con depuración < 30); sin antídoto; no se revierte con protamina
Protamina (antídoto) | Proteína básica que se une a la heparina y la neutraliza (1 mg por cada 100 U de HNF) | Revertir HNF (y parcialmente HBPM) | Hipotensión, bradicardia, anafilaxia (alérgicos al pescado, vasectomía, insulina NPH); en exceso es anticoagulante""", [GG + " (Coagulación sanguínea y anticoagulantes)", KZ + " (Fármacos usados en trastornos de la coagulación)"]),

"Simpaticomiméticos de acción indirecta y mixta": ("""
Efedrina | Acción mixta: libera noradrenalina y estimula directamente α y β; oral y parenteral; cruza al SNC; taquifilaxia | Hipotensión por anestesia raquídea; descongestionante (histórico) | Hipertensión, taquicardia, insomnio; taquifilaxia con dosis repetidas; no con IMAO
Pseudoefedrina | Isómero de la efedrina con menos efecto central y presor | Descongestionante nasal oral | Hipertensión, insomnio, retención urinaria; precursor de metanfetamina (venta regulada)
Fenilpropanolamina | Acción mixta, sobre todo α | Retirada como descongestionante y anorexígeno | Hemorragia cerebral en mujeres jóvenes (motivo del retiro)
Tiramina | Amina de alimentos fermentados (quesos añejos, vino, embutidos); libera noradrenalina; la MAO intestinal y hepática la degrada | No es fármaco: es la interacción clásica | Con IMAO no se degrada → crisis hipertensiva («reacción del queso»)
Fentermina | Anfetamínico liberador de noradrenalina; anorexígeno | Obesidad a corto plazo (con topiramato) | Hipertensión, taquicardia, insomnio, dependencia; no con IMAO ni en cardiopatía""", [GG + " (Agonistas y antagonistas adrenérgicos)", KZ + " (Agonistas de receptores adrenérgicos y simpaticomiméticos)"]),

"Antituberculosos de primera línea": ("""
Isoniazida | Profármaco activado por la catalasa KatG; inhibe la síntesis de ácido micólico; bactericida en bacilos activos; acetilación hepática (acetiladores lentos y rápidos) | Pilar del esquema; profilaxis de tuberculosis latente | Hepatitis (edad, alcohol), neuropatía periférica por déficit de piridoxina (prevenir con B6), lupus inducido; inhibe CYP (fenitoína)
Rifampicina | Inhibe la ARN polimerasa dependiente de ADN bacteriana; bactericida; el inductor más potente del CYP3A4 | Tuberculosis, lepra, profilaxis de meningococo, portadores de H. influenzae | Tiñe de naranja orina, lágrimas y lentes de contacto; hepatitis; reduce niveles de anticonceptivos, warfarina, antirretrovirales; síndrome gripal con dosis intermitentes
Pirazinamida | Profármaco → ácido pirazinoico; actúa en medio ácido (macrófagos, caseum); esteriliza | Fase intensiva (primeros 2 meses) | Hepatotoxicidad (la más frecuente del esquema), hiperuricemia y artralgias
Etambutol | Inhibe la arabinosil transferasa (arabinogalactano de la pared); bacteriostático | Fase intensiva; evita resistencia | Neuritis óptica retrobulbar: pérdida de visión rojo-verde y agudeza; revisar visión; ajustar en ERC
Estreptomicina | Aminoglucósido; inhibe 30S; IM | Tuberculosis resistente o meningitis tuberculosa (segunda elección hoy) | Ototoxicidad (vestibular), nefrotoxicidad; teratógeno""", [GG + " (Quimioterapia de la tuberculosis y la lepra)", KZ + " (Fármacos antimicobacterianos)"]),

"Antiarrítmicos clase III (bloqueadores de canales de potasio)": ("""
Amiodarona | Bloquea K+ (clase III) pero también Na+, Ca2+ y receptores β: «las cuatro clases»; vida media 25–110 días, muy lipofílica; inhibe CYP y glucoproteína P | FA y flúter, taquicardia ventricular, paro con FV/TV refractaria; segura en disfunción ventricular | Fibrosis pulmonar, hipo o hipertiroidismo (40 % yodo), hepatitis, microdepósitos corneales, fotosensibilidad y piel azul-gris, bradicardia; QT largo con poca torsade; sube digoxina y warfarina
Dronedarona | Amiodarona sin yodo y con vida media corta (24 h); menos potente | FA paroxística o persistente en corazón sano | Contraindicada en IC descompensada y FA permanente (más mortalidad); hepatotoxicidad
Sotalol | Betabloqueador no selectivo + bloqueo de K+ (prolonga el potencial de acción) | FA, arritmias ventriculares | Torsade de pointes dependiente de dosis (iniciar en hospital con QT), bradicardia, broncoespasmo; eliminación renal
Dofetilida / ibutilida | Bloqueo puro de IKr; ibutilida IV para cardioversión farmacológica | Cardioversión y mantenimiento del ritmo en FA | Torsade de pointes (ibutilida ~4–8 %): monitoreo, corregir K+ y Mg2+""", [GG + " (Antiarrítmicos)", KZ + " (Fármacos usados en arritmias cardiacas)"]),

"Agonistas nicotínicos y bloqueadores ganglionares": ("""
Nicotina | Agonista de receptores nicotínicos (NN ganglionares y del SNC, NM en dosis altas); estimula y después bloquea por despolarización; efecto bifásico | Terapia de reemplazo (parche, goma, spray) para dejar de fumar | En sobredosis: náusea, sialorrea, taquicardia y luego bradicardia, hipotensión, convulsiones y parálisis respiratoria (líquidos de vapeo en niños)
Vareniclina | Agonista parcial de α4β2: quita la abstinencia y bloquea la recompensa del cigarro | Dejar de fumar (la más eficaz en monoterapia) | Náusea, sueños vívidos; vigilar cambios de ánimo; ajustar en ERC
Acetilcolina | Éster de colina: agonista de todos los receptores colinérgicos (M y N); la degrada la colinesterasa en segundos | Miosis intraocular en cirugía; herramienta experimental | Sin uso sistémico por hidrólisis y efectos muscarínicos generalizados
Hexametonio | Bloqueador ganglionar competitivo de NN: quita el tono autonómico dominante (simpático en vasos → hipotensión; parasimpático en corazón → taquicardia, e intestino y vejiga → íleo y retención) | Prototipo experimental; histórico en HTA | Hipotensión ortostática, íleo, retención urinaria, visión borrosa, boca seca
Trimetafán | Bloqueador ganglionar de acción muy corta, IV | Hipotensión controlada y disección aórtica (histórico) | Liberación de histamina, hipotensión profunda""", [GG + " (Agonistas y antagonistas de receptores nicotínicos)", KZ + " (Fármacos activadores de receptores colinérgicos; bloqueadores ganglionares)"]),

"Inmunosupresores e inmunomoduladores": ("""
Talidomida | Inmunomodulador: inhibe TNF-α y la angiogénesis; efecto sedante | Eritema nudoso leproso, mieloma múltiple (con lenalidomida como sucesora) | Teratógeno clásico (focomelia): categoría X, anticoncepción obligatoria y programa de control; neuropatía periférica, trombosis, sedación
Azatioprina | Profármaco de 6-mercaptopurina: antimetabolito de purinas que frena linfocitos; la inactiva la TPMT y la xantina oxidasa | Trasplante, artritis reumatoide, enfermedad inflamatoria intestinal, lupus | Mielosupresión (medir TPMT); con alopurinol o febuxostat la toxicidad se dispara (bajar dosis a 25–33 %); hepatotoxicidad, linfoma
Metotrexato | Inhibe la dihidrofolato reductasa; a dosis baja es antiinflamatorio (adenosina); eliminación renal | Artritis reumatoide (fármaco ancla), psoriasis, leucemias y otros tumores, embarazo ectópico | Mielosupresión, mucositis, hepatotoxicidad, neumonitis; rescate con ácido folínico (leucovorina); teratógeno; AINE y TMP-SMX suben su toxicidad
Micofenolato | Inhibe la inosina monofosfato deshidrogenasa: bloquea la síntesis de guanina en linfocitos | Trasplante, nefritis lúpica | Diarrea, leucopenia, teratógeno; los antiácidos bajan su absorción
Ciclosporina / tacrolimus | Inhibidores de la calcineurina: menos IL-2 y activación de linfocitos T | Trasplante, psoriasis, uveítis | Nefrotoxicidad, hipertensión, hiperkalemia; ciclosporina: hirsutismo e hiperplasia gingival; tacrolimus: diabetes y neurotoxicidad; sustratos de CYP3A4""", [GG + " (Inmunosupresores e inmunoestimulantes)", KZ + " (Inmunofarmacología)"]),

"Insulinas y glucagón": ("""
Insulina regular (rápida) | Insulina humana sin modificar; SC inicia en 30 min, pico 2–3 h, dura 6–8 h; la única que va IV | Cetoacidosis diabética (IV), hiperkalemia, control prandial (30 min antes de comer) | Hipoglucemia, hipokalemia (mete K+ a la célula), aumento de peso, lipodistrofia si no se rota el sitio
Lispro / aspart / glulisina (ultrarrápidas) | Análogos que no forman hexámeros: inicio 5–15 min, pico 1 h, duración 3–5 h | Bolo prandial justo antes de comer; bombas de infusión | Hipoglucemia si se adelanta a la comida
NPH (intermedia) | Insulina + protamina: suspensión turbia; inicio 1–2 h, pico 4–10 h, dura 12–18 h | Basal en 1–2 dosis; se puede mezclar con regular | Hipoglucemia nocturna por el pico; hay que resuspenderla; alergia a protamina
Glargina / detemir (basales largas) | Glargina precipita a pH fisiológico y se libera lento; detemir se une a albúmina: perfil sin pico, ~24 h | Basal una vez al día | No se mezclan en la misma jeringa; menos hipoglucemia nocturna que NPH
Degludec (ultralarga) | Forma multihexámeros en el tejido: > 42 h, perfil plano | Basal con horario flexible | Igual: hipoglucemia, peso; tarda 3 días en alcanzar el estado estable
Glucagón | Hormona de células α: activa Gs → AMPc → glucogenólisis y gluconeogénesis; inotrópico independiente de β | Hipoglucemia grave sin acceso IV (IM, SC o nasal); sobredosis de betabloqueadores; relajar el tubo digestivo en radiología | No sirve sin glucógeno hepático (ayuno, alcohol); náusea y vómito""", [GG + " (Páncreas endocrino y farmacoterapia de la diabetes mellitus)", KZ + " (Hormonas pancreáticas y fármacos antidiabéticos)"]),

"Tetraciclinas": ("""
Tetraciclina | Inhibe la subunidad 30S (bloquea la unión del aminoacil-ARNt); bacteriostática; absorción irregular que bajan calcio, hierro, antiácidos y lácteos (quelación) | Acné, H. pylori (cuádruple), rickettsias, clamidia | Tinción dental y depósito óseo (no en < 8 años ni embarazo), fotosensibilidad, esofagitis, pseudotumor cerebral; se degrada al caducar (Fanconi)
Doxiciclina | Lipofílica; absorción casi completa y menos afectada por alimentos; eliminación biliar y fecal (sirve en ERC); una o dos tomas al día | Rickettsias (elección), Lyme, clamidia, cólera, acné, profilaxis de malaria, leptospirosis, brucelosis | Fotosensibilidad, esofagitis (tomar con agua y erguido); misma restricción en niños y embarazo
Minociclina | La más lipofílica: penetra SNC y sebo; eliminación hepática | Acné, portadores de meningococo | Vértigo y ataxia vestibular, pigmentación azul-gris de piel y dientes, lupus inducido, hepatitis autoinmune
Tigeciclina | Glicilciclina IV que evade los mecanismos de resistencia a tetraciclinas (eflujo y protección ribosomal); espectro amplio incluido MRSA y Acinetobacter | Infecciones complicadas de piel e intraabdominales, multirresistentes | Náusea y vómito intensos; mayor mortalidad en estudios (uso reservado); no en bacteriemia ni Pseudomonas""", [GG + " (Tetraciclinas, macrólidos, clindamicina, cloranfenicol)", KZ + " (Tetraciclinas, macrólidos, clindamicina, cloranfenicol, estreptograminas y oxazolidinonas)"]),

"Anestésicos inhalados": ("""
Óxido nitroso | Gas; CAM > 100 % (no anestesia solo); coeficiente sangre/gas 0.47: inducción y recuperación rapidísimas; analgésico; no relaja músculo | Coadyuvante que baja la CAM de los halogenados («segundo gas»); analgesia en parto y odontología | Se difunde a cavidades cerradas (neumotórax, oído medio, embolia, íleo); hipoxia por difusión al retirarlo (dar O2); inactiva la B12 (anemia megaloblástica, neuropatía) en exposición repetida
Halotano | Halogenado potente (CAM 0.75); sensibiliza el miocardio a catecolaminas; broncodilatador; olor agradable | Inducción inhalatoria en niños (histórico); países con pocos recursos | Hepatitis por halotano (metabolito trifluoroacetilado, exposiciones repetidas), arritmias con adrenalina, hipertermia maligna, depresión miocárdica
Isoflurano | Halogenado de referencia; CAM 1.2; el que menos deprime el gasto cardiaco; vasodilatador coronario; olor irritante (no para inducción) | Mantenimiento; neurocirugía (a < 1 CAM baja el consumo cerebral de O2) | Hipotensión por vasodilatación, taquicardia refleja, «robo coronario» (teórico), hipertermia maligna
Sevoflurano | CAM 2; coeficiente sangre/gas 0.65: inducción y despertar rápidos; no irrita la vía aérea; broncodilatador | Inducción inhalatoria en niños y adultos; ambulatorio | Compuesto A con cal sodada seca y flujos bajos (nefrotoxicidad en ratas); agitación al despertar en niños; hipertermia maligna
Desflurano | CAM 6; coeficiente sangre/gas 0.42: el despertar más rápido; muy volátil (vaporizador calentado) | Cirugía ambulatoria, obesos, procedimientos largos | Irrita la vía aérea (tos, laringoespasmo: no para inducción), taquicardia e hipertensión al subir rápido la concentración; gas de efecto invernadero""", [GG + " (Anestésicos generales y gases terapéuticos)", KZ + " (Anestésicos generales)"]),

"Antiparkinsonianos dopaminérgicos": ("""
Levodopa / carbidopa | Levodopa es el precursor que sí cruza la BHE; carbidopa inhibe la descarboxilasa periférica (más levodopa al cerebro, menos náusea); el más eficaz | Enfermedad de Parkinson (elección cuando la función lo exige) | Náusea, hipotensión ortostática, discinesias y fluctuaciones («on-off», fin de dosis) tras 5–10 años, alucinaciones; la piridoxina sin carbidopa la inactiva; proteínas compiten en la absorción; no con IMAO no selectivos
Pramipexol / ropinirol | Agonistas dopaminérgicos D2/D3 no ergóticos; menos discinesias que levodopa | Parkinson temprano en jóvenes; síndrome de piernas inquietas | Somnolencia súbita, trastornos del control de impulsos (juego, compras, hipersexualidad), alucinaciones, edema, náusea
Selegilina / rasagilina | Inhibidores selectivos de la MAO-B: prolongan la dopamina en el estriado | Monoterapia inicial leve; coadyuvante para el fin de dosis | Selegilina se metaboliza a anfetamina (insomnio); con ISRS o meperidina, síndrome serotoninérgico; a dosis altas pierde selectividad (reacción del queso)
Entacapona | Inhibe la COMT periférica: prolonga la vida media de la levodopa | Fin de dosis con levodopa (nunca sola) | Orina naranja, diarrea, aumento de discinesias (bajar levodopa); tolcapona (hepatotóxica) casi no se usa
Amantadina | Libera dopamina y antagoniza NMDA; también antiviral (influenza A, obsoleto) | Discinesias inducidas por levodopa; síntomas leves | Livedo reticularis, edema de tobillos, confusión y alucinaciones en ancianos; ajustar en ERC""", [GG + " (Tratamiento de los trastornos degenerativos del sistema nervioso central)", KZ + " (Tratamiento farmacológico del parkinsonismo y otros trastornos del movimiento)"]),

"Antimuscarínicos de acción central (antiparkinsonianos)": ("""
Trihexifenidilo | Antimuscarínico que cruza la BHE: reequilibra el exceso relativo de acetilcolina en el estriado | Temblor y rigidez en Parkinson joven; parkinsonismo por antipsicóticos | Boca seca, retención urinaria, estreñimiento, visión borrosa, glaucoma de ángulo cerrado; confusión y memoria en ancianos (evitar); no mejora la bradicinesia
Benzotropina | Antimuscarínico central con algo de bloqueo de recaptura de dopamina; IM o IV para urgencias | Distonía aguda por antipsicóticos o metoclopramida (IM), parkinsonismo farmacológico | Mismos efectos anticolinérgicos; delirio y golpe de calor en ancianos
Biperideno | Antimuscarínico central; IM/IV disponible en México | Distonía aguda y parkinsonismo por neurolépticos | Igual perfil anticolinérgico; abuso ocasional por euforia""", [GG + " (Tratamiento de los trastornos degenerativos del sistema nervioso central)", KZ + " (Tratamiento farmacológico del parkinsonismo)"]),

"Aminoglucósidos": ("""
Gentamicina | Inhibe la subunidad 30S y causa lectura errónea del ARNm; bactericida dependiente de concentración con efecto posantibiótico; entra a la bacteria por transporte dependiente de O2 (inútil en anaerobios y en pus ácido); no se absorbe oral | Gramnegativos aerobios graves (sepsis, pielonefritis), sinergia con betalactámicos en enterococo y endocarditis | Nefrotoxicidad (túbulo proximal, reversible) y ototoxicidad (coclear y vestibular, irreversible), ambas por acumulación: dosis única diaria y niveles valle; bloqueo neuromuscular (miastenia, con bloqueadores); teratógeno (sordera fetal)
Amikacina | Resistente a la mayoría de las enzimas inactivadoras de aminoglucósidos | Gramnegativos resistentes a gentamicina, micobacterias atípicas y tuberculosis resistente | Igual: nefro y ototoxicidad; ajustar por función renal
Tobramicina | Similar a gentamicina; más activa contra Pseudomonas; inhalada | Pseudomonas en fibrosis quística (inhalada) y en infecciones graves | Igual toxicidad; broncoespasmo con la inhalada
Estreptomicina | El primer aminoglucósido; IM | Tuberculosis (segunda línea), peste, tularemia, brucelosis (con doxiciclina) | Predomina la toxicidad vestibular; resistencia rápida en monoterapia
Neomicina | Demasiado tóxica para uso sistémico; no se absorbe | Descontaminación intestinal (encefalopatía hepática, preparación de colon), tópica | Ototoxicidad si se absorbe (mucosa dañada), dermatitis de contacto""", [GG + " (Aminoglucósidos)", KZ + " (Aminoglucósidos y espectinomicina)"]),

"Organofosforados y su antídoto": ("""
Malatión | Organofosforado que fosforila la acetilcolinesterasa (inhibición irreversible tras el «envejecimiento»); los mamíferos lo hidrolizan rápido por carboxilesterasas: el menos tóxico | Pediculosis (loción tópica); insecticida agrícola | Intoxicación en ingestas grandes: síndrome colinérgico (SLUDGE + fasciculaciones + miosis + bradicardia + broncorrea)
Paratión | Profármaco que el CYP convierte en paraoxón (activo); muy liposoluble: se absorbe por piel, pulmón y tubo digestivo | Insecticida agrícola (prohibido en muchos países) | La causa clásica de intoxicación laboral; crisis colinérgica grave, síndrome intermedio (parálisis proximal a los 1–4 días), neuropatía retardada
Sarín | Agente nervioso de guerra: gas volátil, inhibición ultrarrápida y envejecimiento en minutos | Sin uso médico | Muerte por parálisis respiratoria y broncorrea; la pralidoxima solo sirve si se da antes de que envejezca
Ecotiofato | Organofosforado de acción larga con amonio cuaternario: casi no cruza la BHE; tópico ocular | Glaucoma de ángulo abierto refractario (histórico), esotropía acomodativa | Cataratas con uso prolongado; miosis intensa; espasmo ciliar; absorción sistémica con efectos colinérgicos
Pralidoxima (antídoto) | Oxima que reactiva la colinesterasa fosforilada rompiendo el enlace P–enzima; actúa en la placa neuromuscular (nicotínico); no cruza bien la BHE | Intoxicación por organofosforados, junto con atropina (que cubre lo muscarínico) | Inútil después del envejecimiento (dar temprano) y no sirve en carbamatos; debilidad transitoria, hipertensión, laringoespasmo si se inyecta rápido""", [GG + " (Anticolinesterásicos)", KZ + " (Fármacos activadores de receptores colinérgicos e inhibidores de la colinesterasa; Toxicología)"]),

"Glucocorticoides sistémicos": ("""
Hidrocortisona (cortisol) | Actividad glucocorticoide 1 y mineralocorticoide 1; acción corta (8–12 h); IV disponible | Insuficiencia suprarrenal (sustitución y crisis), choque séptico refractario | Retención de sodio y edema; hiperglucemia; supresión del eje con uso prolongado
Prednisona / prednisolona | Prednisona es profármaco que el hígado activa a prednisolona; potencia 4; acción intermedia (12–36 h); algo de efecto mineralocorticoide | Asma y EPOC agudizados, artritis, lupus, nefrosis, trasplante; el oral de uso más común | Hiperglucemia, osteoporosis, cara de luna, miopatía, cataratas, infecciones, úlcera con AINE, psicosis; nunca suspender de golpe tras > 2–3 semanas (insuficiencia suprarrenal); en hepatopatía preferir prednisolona
Metilprednisolona | Potencia 5; casi sin efecto mineralocorticoide; IV en pulsos | Pulsos en lupus, esclerosis múltiple, rechazo agudo; asma grave | Igual perfil; con pulsos, arritmias e hiperglucemia aguda
Dexametasona | Potencia 25–30; acción larga (36–72 h); sin efecto mineralocorticoide; cruza la placenta sin inactivarse | Edema cerebral, maduración pulmonar fetal, COVID grave, náusea por quimioterapia, prueba de supresión, meningitis bacteriana | Supresión del eje más intensa y prolongada; hiperglucemia; insomnio; miopatía
Fludrocortisona | Mineralocorticoide casi puro (potencia mineralocorticoide 125) | Sustitución en Addison e hiperplasia suprarrenal perdedora de sal; hipotensión ortostática | Hipertensión, hipokalemia, edema""", [GG + " (ACTH, esteroides suprarrenales y farmacología de la corteza suprarrenal)", KZ + " (Corticosteroides suprarrenales y sus antagonistas)"]),

"Bloqueadores presinápticos de la transmisión colinérgica": ("""
Toxina botulínica | Proteasa que corta proteínas SNARE (SNAP-25, sinaptobrevina): impide la exocitosis de acetilcolina; el efecto dura 3–4 meses hasta que brotan terminales nuevas | Distonía cervical, blefaroespasmo, espasticidad, hiperhidrosis, migraña crónica, vejiga hiperactiva, arrugas | Debilidad del músculo vecino (ptosis, disfagia), diseminación a distancia, anticuerpos con dosis repetidas; el botulismo es la misma toxina en dosis letal (parálisis flácida descendente)
Hemicolinio-3 | Bloquea el transportador de colina de alta afinidad: la neurona no puede resintetizar acetilcolina | Herramienta experimental | Agota la ACh con la actividad
Vesamicol | Bloquea el transportador vesicular de acetilcolina (VAChT): no se empaqueta en vesículas | Herramienta experimental | Parálisis por vaciamiento vesicular""", [GG + " (Neurotransmisión: sistemas nerviosos autónomo y motor somático)", KZ + " (Introducción a la farmacología autonómica)"]),

"Antieméticos y procinéticos": ("""
Metoclopramida | Antagonista D2 en la zona gatillo y en el tubo digestivo; a dosis altas también 5-HT3; agonista 5-HT4 (procinético); cruza la BHE | Náusea y vómito (quimio, posoperatorio, migraña), gastroparesia diabética, reflujo | Distonía aguda y acatisia (jóvenes), parkinsonismo y discinesia tardía con uso > 12 semanas, hiperprolactinemia (galactorrea), síndrome neuroléptico maligno; no en obstrucción intestinal ni feocromocitoma
Domperidona | Antagonista D2 que casi no cruza la BHE | Náusea, gastroparesia, con levodopa | Prolonga el QT (muerte súbita a dosis altas o con inhibidores de CYP3A4); hiperprolactinemia; no aprobada en EE. UU.
Ondansetrón | Antagonista 5-HT3 central (área postrema) y periférico (aferentes vagales); sin efecto sobre dopamina | Vómito por quimioterapia y radioterapia, posoperatorio, gastroenteritis | Cefalea, estreñimiento, prolongación del QT; síndrome serotoninérgico con ISRS
Dimenhidrinato / meclizina | Antihistamínicos H1 de primera generación con efecto antimuscarínico sobre el vestíbulo | Cinetosis, vértigo | Sedación, boca seca, retención urinaria
Aprepitant | Antagonista del receptor NK1 de sustancia P | Vómito tardío por cisplatino (con ondansetrón y dexametasona) | Fatiga, hipo; inhibe CYP3A4 (sube dexametasona, warfarina)""", [GG + " (Tratamiento de los trastornos de la motilidad intestinal y del flujo de agua; antieméticos)", KZ + " (Fármacos usados en enfermedades gastrointestinales)"]),

"Antagonistas de orexina": ("""
Suvorexant | Antagonista dual de los receptores de orexina (OX1R y OX2R): apaga la señal de vigilia en vez de sedar; vida media 12 h | Insomnio de conciliación y mantenimiento | Somnolencia residual matutina, parálisis del sueño y alucinaciones hipnagógicas; contraindicado en narcolepsia; sustrato de CYP3A4; sustancia controlada
Lemborexant | Antagonista dual con vida media 17–19 h; menos efecto residual a dosis bajas | Insomnio | Somnolencia al día siguiente; no con inhibidores fuertes de CYP3A4
Daridorexant | Antagonista dual con vida media de 8 h (la más corta) | Insomnio | Cefalea, somnolencia; misma advertencia en narcolepsia""", [GG + " (Hipnóticos y sedantes)", KZ + " (Sedantes-hipnóticos)"]),

"Agonistas α2 oftálmicos": ("""
Brimonidina | Agonista α2 selectivo tópico: baja la producción de humor acuoso y aumenta el drenaje uveoescleral; posible neuroprotección | Glaucoma de ángulo abierto e hipertensión ocular (segunda línea); rosácea (gel) | Hiperemia y alergia conjuntival, boca seca, fatiga; en lactantes atraviesa la BHE: apnea, bradicardia, hipotermia (contraindicada < 2 años); no con IMAO
Apraclonidina | Agonista α2 (con algo de α1) derivado de la clonidina; poco cruce de la BHE; taquifilaxia en semanas | Prevenir el pico de presión tras láser ocular; a corto plazo en glaucoma; prueba diagnóstica del síndrome de Horner | Alergia ocular frecuente con uso crónico, midriasis, retracción palpebral, boca seca""", [GG + " (Farmacología ocular)", KZ + " (Agonistas de receptores adrenérgicos)"]),

"Antimuscarínicos para vejiga hiperactiva": ("""
Oxibutinina | Antimuscarínico no selectivo (M3 > M1) con efecto relajante directo; oral, parche y gel; metabolito activo N-desetil con más efecto anticolinérgico | Vejiga hiperactiva, enuresis, vejiga neurógena | Boca seca (la que más), estreñimiento, visión borrosa, confusión en ancianos (carga anticolinérgica, demencia); no en glaucoma de ángulo cerrado ni retención
Tolterodina | Selectividad funcional por la vejiga sobre la glándula salival; CYP2D6 y 3A4 | Vejiga hiperactiva | Boca seca menor que oxibutinina; QT a dosis altas; ajustar con inhibidores de CYP3A4
Solifenacina | Selectiva M3; vida media larga (45–68 h), una toma al día | Vejiga hiperactiva | Estreñimiento, boca seca, prolongación del QT; ajustar en ERC y hepatopatía
Trospio | Amonio cuaternario: no cruza la BHE ni se metaboliza por CYP; eliminación renal | Vejiga hiperactiva en ancianos y polimedicados | Boca seca, estreñimiento; tomar en ayuno; ajustar en ERC
Mirabegrón (comparación) | Agonista β3 que relaja el detrusor: sin efectos anticolinérgicos | Vejiga hiperactiva cuando no se toleran los antimuscarínicos | Hipertensión, inhibe CYP2D6 (sube metoprolol, desipramina)""", [GG + " (Agonistas y antagonistas de receptores muscarínicos)", KZ + " (Fármacos bloqueadores de receptores colinérgicos)"]),

"Antimuscarínicos oftálmicos y gastrointestinales": ("""
Tropicamida | Antimuscarínico tópico de acción corta (4–6 h): midriasis y cicloplejía | Fondo de ojo, refracción | Fotofobia, visión borrosa; puede precipitar glaucoma de ángulo cerrado
Ciclopentolato | Cicloplejía más completa que tropicamida; dura 24 h | Refracción en niños, uveítis (evita sinequias) | Toxicidad central en niños (ataxia, alucinaciones, convulsiones), fiebre; ocluir el conducto lagrimal
Homatropina | Acción intermedia (1–3 días) | Uveítis (reposo ciliar y evitar sinequias) | Visión borrosa prolongada; glaucoma agudo
Atropina tópica (comparación) | Midriasis y cicloplejía de 7–14 días; la más potente | Uveítis grave, ambliopía (penalización), miopía infantil a dosis bajas | Absorción sistémica en niños (taquicardia, fiebre, delirio); ocluir el conducto lagrimal
Diciclomina | Antimuscarínico con efecto relajante directo sobre el músculo liso intestinal | Síndrome de intestino irritable, cólico | Boca seca, mareo, visión borrosa; no en < 6 meses ni durante la lactancia
Pirenzepina | Antagonista selectivo M1 de las células enterocromafines y ganglios gástricos: baja la secreción ácida con pocos efectos en corazón y ojo | Úlcera péptica (histórico, sustituida por antagonistas H2 e IBP) | Boca seca, visión borrosa leves""", [GG + " (Agonistas y antagonistas de receptores muscarínicos)", KZ + " (Fármacos bloqueadores de receptores colinérgicos)"]),

"Antibióticos para vías urinarias": ("""
Nitrofurantoína | Nitrorreductasas bacterianas la activan a intermediarios que dañan ribosomas y ADN; se concentra en orina y casi nada en tejidos y sangre | Cistitis no complicada y profilaxis de infección urinaria recurrente (elección en embarazo salvo a término) | No sirve en pielonefritis ni bacteriemia (niveles tisulares bajos); inútil con depuración < 30–45; neumonitis aguda y fibrosis pulmonar crónica, neuropatía periférica, hepatitis; hemólisis en déficit de G6PD; evitar al término del embarazo (hemólisis neonatal)
Fosfomicina | Inhibe la MurA (primer paso del peptidoglucano); dosis única oral de 3 g que se concentra en orina | Cistitis no complicada (incluso por BLEE) | Diarrea; no en pielonefritis
Trimetoprim-sulfametoxazol | Bloqueo secuencial de la síntesis de folato bacteriano (dihidropteroato sintasa + dihidrofolato reductasa); bactericida en conjunto | Cistitis (si resistencia local < 20 %), Pneumocystis, prostatitis, Stenotrophomonas, MRSA de piel | Exantema y Stevens-Johnson, hiperkalemia (trimetoprim bloquea ENaC), mielosupresión, kernícterus (no en el tercer trimestre ni neonatos), sube warfarina, metotrexato y fenitoína
Fluoroquinolonas (comparación) | Inhiben ADN girasa y topoisomerasa IV; excelente concentración urinaria y prostática | Pielonefritis y prostatitis (reservar por resistencia) | Tendinopatía y rotura, prolongación del QT, disglucemia, neuropatía; no en niños ni embarazo; quelación con cationes""", [GG + " (Sulfonamidas, trimetoprim-sulfametoxazol, quinolonas y agentes para infecciones urinarias)", KZ + " (Sulfonamidas, trimetoprim y quinolonas; antisépticos urinarios)"]),

"Inhibidores de la subunidad 50S (macrólidos, cloranfenicol, lincosamidas)": ("""
Azitromicina | Azálida: inhibe la subunidad 50S (translocación); vida media 68 h y gran concentración intracelular; no inhibe CYP3A4 (a diferencia de eritromicina y claritromicina); esquemas de 3–5 días | Neumonía atípica, clamidia (dosis única de 1 g), tosferina, faringitis en alérgicos a penicilina, MAC en VIH | Prolongación del QT, diarrea, hepatotoxicidad colestásica; los antiácidos con Al/Mg bajan su absorción
Claritromicina | Macrólido con mejor absorción oral que eritromicina; inhibidor potente de CYP3A4 | H. pylori (triple esquema), neumonía adquirida en la comunidad, MAC | Sabor metálico; interacciones (estatinas, warfarina, colchicina, calcioantagonistas); QT; teratógena en animales
Eritromicina | El macrólido original; agonista de motilina (procinético); inhibe CYP3A4 | Alternativa en alérgicos a penicilina, gastroparesia (procinético), oftálmica neonatal | Intolerancia gastrointestinal frecuente, colestasis (estolato en embarazo), QT y torsade, estenosis pilórica en lactantes, ototoxicidad a dosis altas IV
Cloranfenicol | Inhibe la peptidil transferasa de la 50S; bacteriostático de amplio espectro; penetra LCR y ojo; se conjuga con glucurónido (el neonato no puede) | Meningitis en alérgicos a betalactámicos donde no hay alternativas, tifoidea, rickettsias, oftálmico | Anemia aplásica idiosincrásica (irreversible, 1/30 000) y mielosupresión dependiente de dosis; síndrome del niño gris (colapso cardiovascular en neonatos); inhibe CYP2C9 (warfarina, fenitoína)
Clindamicina | Lincosamida: misma diana 50S que los macrólidos (resistencia cruzada MLSB); excelente contra anaerobios por arriba del diafragma y grampositivos; frena la síntesis de toxinas | Infecciones de piel (MRSA comunitario), abscesos pulmonares, síndrome de choque tóxico (con betalactámico), fascitis necrosante, malaria (con quinina), Pneumocystis (con primaquina) | Colitis por Clostridioides difficile (el antibiótico más asociado), diarrea, exantema""", [GG + " (Tetraciclinas, macrólidos, clindamicina, cloranfenicol)", KZ + " (Tetraciclinas, macrólidos, clindamicina, cloranfenicol, estreptograminas y oxazolidinonas)"]),

"Fármacos para la enfermedad de Alzheimer": ("""
Donepezilo | Inhibidor reversible de la acetilcolinesterasa selectivo del SNC; una toma al día, vida media 70 h | Alzheimer leve a grave (elección por comodidad) | Náusea, diarrea, bradicardia y síncope (marcapasos), insomnio y sueños vívidos, calambres; no cura ni frena la enfermedad
Rivastigmina | Inhibe acetilcolinesterasa y butirilcolinesterasa; se degrada por esterasas (sin CYP); parche transdérmico | Alzheimer y demencia por Parkinson (la única aprobada) | Náusea y pérdida de peso (menos con el parche), bradicardia; retitular si se suspende > 3 días
Galantamina | Inhibidor de la acetilcolinesterasa que además modula alostéricamente los receptores nicotínicos; CYP2D6 y 3A4 | Alzheimer leve a moderado | Náusea, vómito, bradicardia; mayor mortalidad en deterioro cognitivo leve (no usar ahí); ajustar en hepatopatía y ERC
Memantina | Antagonista no competitivo de NMDA de baja afinidad y dependiente de voltaje: bloquea la excitotoxicidad por glutamato sin impedir la transmisión fisiológica | Alzheimer moderado a grave, solo o con donepezilo | Mareo, confusión, cefalea, estreñimiento; eliminación renal (evitar con orina alcalina; ajustar en ERC); no con amantadina ni ketamina""", [GG + " (Tratamiento de los trastornos degenerativos del sistema nervioso central)", KZ + " (Tratamiento farmacológico del parkinsonismo y otros trastornos del movimiento; Alzheimer)"]),

"Nitroimidazoles": ("""
Metronidazol | Profármaco reducido por ferredoxina en anaerobios y protozoarios a radicales que rompen el ADN; excelente biodisponibilidad oral y penetración en LCR y abscesos | Anaerobios (Bacteroides, C. difficile no grave), vaginosis bacteriana, tricomoniasis, giardiasis, amebiasis (con paromomicina), H. pylori, absceso cerebral | Efecto tipo disulfiram con alcohol (evitar hasta 48–72 h después), sabor metálico, neuropatía periférica y convulsiones con cursos largos, mutagénico en bacterias (evitar en el primer trimestre); sube la warfarina y el litio
Tinidazol | Mismo mecanismo con vida media más larga (12–14 h): esquemas de dosis única o corta | Tricomoniasis, giardiasis, amebiasis, vaginosis | Igual: alcohol, sabor metálico; no en el primer trimestre
Secnidazol | Vida media aún más larga; dosis única oral | Vaginosis bacteriana, tricomoniasis, giardiasis y amebiasis en México | Igual perfil; vulvovaginitis por Candida""", [GG + " (Quimioterapia de infecciones por protozoarios)", KZ + " (Fármacos antiprotozoarios; metronidazol)"]),

"Retinoides": ("""
Isotretinoína | Ácido 13-cis-retinoico oral: reduce el tamaño y la secreción de las glándulas sebáceas, normaliza la queratinización, baja P. acnes | Acné noduloquístico grave o resistente | Teratógeno mayor (categoría X: dos métodos anticonceptivos, prueba de embarazo mensual, programa de control); queilitis y xerosis, hipertrigliceridemia, transaminasas, mialgias, pseudotumor cerebral (no con tetraciclinas), posible depresión; no donar sangre durante y 1 mes después
Tretinoína (ácido retinoico) | Tópica: normaliza la descamación del folículo y aumenta el recambio epidérmico; oral (ATRA) induce diferenciación de promielocitos | Acné comedónico, fotoenvejecimiento; oral en leucemia promielocítica aguda | Irritación, fotosensibilidad (usar de noche y con protector); oral: síndrome de diferenciación (fiebre, edema pulmonar), teratógeno
Acitretina | Retinoide oral sistémico; con alcohol se reesterifica a etretinato, que se deposita en grasa durante años | Psoriasis grave (pustulosa, eritrodérmica) | Teratógeno con anticoncepción obligatoria 3 años después de suspender; xerosis, alopecia, hiperlipidemia, hepatotoxicidad; no alcohol
Adapaleno (comparación) | Retinoide tópico de tercera generación, más estable y menos irritante | Acné leve a moderado (venta libre en algunos países) | Irritación leve, fotosensibilidad""", [GG + " (Farmacología dermatológica)", KZ + " (Farmacología dermatológica)"]),

"Estatinas (inhibidores de la HMG-CoA reductasa)": ("""
Simvastatina | Profármaco lactona; lipofílica; metabolismo CYP3A4; se toma de noche (síntesis de colesterol nocturna) | Hipercolesterolemia y prevención cardiovascular (intensidad moderada) | Miopatía y rabdomiólisis, más con dosis de 80 mg (ya no se inicia) y con inhibidores de CYP3A4 (claritromicina, itraconazol, jugo de toronja, amlodipino a dosis altas, gemfibrozilo); hepatotoxicidad; contraindicada en embarazo
Atorvastatina | Lipofílica, vida media larga (se toma a cualquier hora); CYP3A4; alta intensidad a 40–80 mg | Prevención secundaria (SCA, EVC), diabetes, LDL muy alto | Mialgias, transaminasas, nueva diabetes (pequeño aumento); interacciones por CYP3A4
Rosuvastatina | Hidrofílica; casi sin CYP (2C9 mínimo); la más potente por mg; alta intensidad a 20–40 mg | Alta intensidad cuando hay interacciones por CYP3A4 | Proteinuria transitoria a dosis altas; en asiáticos niveles dobles (dosis menores); ciclosporina y gemfibrozilo suben su nivel
Pravastatina | Hidrofílica; sin metabolismo por CYP (sulfatación) | Pacientes con múltiples fármacos (VIH, trasplante) por pocas interacciones | Menos potente; mialgias raras
Fluvastatina (comparación) | CYP2C9; menor potencia | Alternativa con intolerancia | Interacciona con warfarina y fluconazol""", [GG + " (Farmacoterapia de la hipercolesterolemia y la dislipidemia)", KZ + " (Fármacos usados en dislipidemias)"]),

"Cannabinoides": ("""
Cannabidiol (CBD) | Sin afinidad relevante por CB1 (no psicoactivo); modula TRPV1, GPR55 y adenosina; inhibe CYP2C19 y 3A4 | Convulsiones de Lennox-Gastaut, Dravet y esclerosis tuberosa (Epidiolex) | Somnolencia, diarrea, transaminasas (más con valproato); sube el clobazam (N-desmetilclobazam); productos de venta libre sin control de contenido
Dronabinol | Δ9-THC sintético: agonista CB1 y CB2 | Náusea por quimioterapia refractaria, anorexia en VIH | Euforia o disforia, taquicardia, hipotensión ortostática, dependencia, psicosis en susceptibles
Nabilona | Análogo sintético del THC | Náusea por quimioterapia | Igual perfil psicoactivo; sedación
Nabiximols (comparación) | Extracto THC:CBD 1:1 en spray bucal | Espasticidad en esclerosis múltiple | Mareo, fatiga; no disponible en todos los países""", [GG + " (Farmacoterapia de las epilepsias; Drogas de abuso)", KZ + " (Fármacos antiepilépticos; Drogas de abuso)"]),

"Antipsicóticos": ("""
Haloperidol | Butirofenona de alta potencia: antagonista D2 con poca actividad anticolinérgica y antihistamínica; IM, IV y depot | Agitación psicótica aguda, esquizofrenia, delirium, tics de Tourette, corea | Síntomas extrapiramidales (distonía aguda, acatisia, parkinsonismo), discinesia tardía, síndrome neuroléptico maligno, hiperprolactinemia, QT y torsade (sobre todo IV)
Clorpromazina | Fenotiazina de baja potencia: D2 más bloqueo α1, H1 y muscarínico | Psicosis, hipo intratable, náusea | Sedación, hipotensión ortostática, efectos anticolinérgicos, fotosensibilidad y pigmentación azul-gris, retinopatía, ictericia colestásica, menos extrapiramidalismo
Risperidona | Atípico: antagonista 5-HT2A > D2; metabolito activo paliperidona; depot mensual | Esquizofrenia, manía, irritabilidad en autismo | El atípico con más hiperprolactinemia y extrapiramidalismo a dosis altas; aumento de peso moderado; hipotensión
Olanzapina | Atípico con bloqueo H1 y muscarínico intenso | Esquizofrenia, bipolar, agitación (IM) | Aumento de peso, diabetes y dislipidemia (síndrome metabólico, el peor junto con clozapina), sedación
Clozapina | El atípico más eficaz; baja afinidad D2, alta 5-HT2A, muscarínica y α; casi sin extrapiramidalismo ni prolactina | Esquizofrenia resistente (dos antipsicóticos fallidos), suicidalidad, psicosis en Parkinson | Agranulocitosis (1 %: conteo semanal y luego mensual), miocarditis, convulsiones dependientes de dosis, sialorrea, íleo, síndrome metabólico, hipotensión; el tabaco baja sus niveles (CYP1A2)
Quetiapina | Atípico de baja afinidad D2 (disociación rápida); sedante por H1 | Bipolar (depresión), esquizofrenia, psicosis en Parkinson, insomnio (fuera de indicación) | Sedación, aumento de peso, hipotensión, cataratas (animales), QT""", [GG + " (Farmacoterapia de la psicosis y la manía)", KZ + " (Antipsicóticos y litio)"]),

"Antiasmáticos no broncodilatadores": ("""
Cromoglicato / nedocromilo | Estabilizadores del mastocito: impiden la desgranulación (bloqueo de canales de cloro); solo profilácticos, no sirven en la crisis; inhalados u oftálmicos | Asma leve en niños (histórico), conjuntivitis alérgica, mastocitosis (oral) | Muy seguros: tos e irritación; efecto lento (semanas) y varias dosis al día
Montelukast | Antagonista del receptor CysLT1 de leucotrienos; oral, una toma nocturna | Asma leve persistente (alternativa al esteroide inhalado), asma por ejercicio y por aspirina, rinitis alérgica | Alteraciones neuropsiquiátricas (pesadillas, agitación, ideación suicida: advertencia en caja), síndrome de Churg-Strauss al retirar el esteroide oral
Zileutón (comparación) | Inhibe la 5-lipooxigenasa: no se sintetizan leucotrienos | Asma (poco usado) | Hepatotoxicidad (vigilar transaminasas), inhibe CYP1A2 (teofilina, warfarina)
Beclometasona / budesonida / fluticasona | Glucocorticoides inhalados: bajan la inflamación eosinofílica y la hiperreactividad; base del tratamiento de control | Asma persistente (primera línea de control), EPOC con exacerbaciones | Candidiasis oral y disfonía (enjuagar y espaciador), supresión suprarrenal y menor velocidad de crecimiento a dosis altas, neumonía en EPOC
Omalizumab | Anticuerpo monoclonal anti-IgE: se une a la IgE libre y baja los receptores FcεRI en mastocitos y basófilos; SC cada 2–4 semanas según IgE y peso | Asma alérgica grave no controlada con IgE elevada, urticaria crónica espontánea | Anafilaxia (0.1–0.2 %, incluso tardía: observar tras la dosis), reacciones en el sitio; costo""", [GG + " (Farmacoterapia del asma)", KZ + " (Fármacos usados en el asma)"]),

"Inhibidores nucleósidos de la transcriptasa inversa (INTI)": ("""
Zidovudina (AZT) | Análogo de timidina: fosforilado por cinasas celulares termina la cadena de ADN viral; el primer antirretroviral | Prevención de la transmisión vertical (IV en el parto, jarabe al neonato), parte de esquemas antiguos | Anemia macrocítica y neutropenia (mielosupresión), miopatía, acidosis láctica y lipoatrofia (toxicidad mitocondrial)
Lamivudina (3TC) / emtricitabina (FTC) | Análogos de citosina; muy bien tolerados; activos también contra hepatitis B | Base de casi todos los esquemas (con tenofovir); hepatitis B | Mínimos; la resistencia por M184V aparece rápido en monoterapia; rebote de hepatitis B al suspender
Tenofovir (TDF / TAF) | Nucleótido (ya lleva un fosfato) análogo de adenina; TAF es profármaco que se concentra en linfocitos con menos exposición plasmática | Primera línea del VIH (con FTC), PrEP, hepatitis B | TDF: nefrotoxicidad tubular proximal (Fanconi) y pérdida de densidad ósea; TAF: menos riñón y hueso pero más peso y lípidos
Abacavir | Análogo de guanosina | Alternativa a tenofovir en ERC | Reacción de hipersensibilidad potencialmente mortal (fiebre, exantema, síntomas gastrointestinales y respiratorios) en portadores de HLA-B*57:01: tamizaje obligatorio y nunca reexponer; posible aumento de riesgo cardiovascular
Didanosina / estavudina (comparación) | Análogos antiguos con alta toxicidad mitocondrial | En desuso | Pancreatitis (didanosina), neuropatía periférica y lipoatrofia (estavudina), acidosis láctica""", [GG + " (Antirretrovirales y tratamiento de la infección por VIH)", KZ + " (Antivirales)"]),

"Protectores de la mucosa gástrica": ("""
Misoprostol | Análogo de la prostaglandina E1: aumenta moco y bicarbonato, baja la secreción ácida y mantiene el flujo mucoso; contrae el útero y madura el cérvix | Prevención de úlcera por AINE en alto riesgo; inducción del parto, aborto médico (con mifepristona) y hemorragia posparto | Diarrea y cólico (el efecto que más lo limita), abortifaciente (contraindicado en embarazo si el fin es gástrico), rotura uterina en cesárea previa a dosis altas
Sucralfato | Sal de aluminio del sacarosa-sulfato que en medio ácido forma un gel viscoso y se pega al cráter de la úlcera; no se absorbe | Úlcera péptica (histórico), profilaxis de úlcera por estrés, mucositis | Estreñimiento; se une a otros fármacos (fluoroquinolonas, digoxina, fenitoína, warfarina: separar 2 h); aluminio en ERC; hay que darlo en ayuno y sin antiácidos
Subsalicilato / subcitrato de bismuto | Cubre la úlcera, se une a toxinas, tiene efecto antimicrobiano directo contra H. pylori | Esquema cuádruple para H. pylori, diarrea del viajero, dispepsia | Heces y lengua negras (inocuo), salicilismo con dosis altas o en ERC (subsalicilato), encefalopatía por bismuto en uso prolongado; no en niños con infecciones virales (Reye)
Antiácidos (comparación) | Neutralizan el ácido ya secretado; alivio rápido y corto | Pirosis ocasional | Aluminio: estreñimiento e hipofosfatemia; magnesio: diarrea; carbonato de calcio: rebote ácido y síndrome de leche y alcalinos; quelan tetraciclinas y fluoroquinolonas""", [GG + " (Farmacoterapia de la acidez gástrica, las úlceras pépticas y la enfermedad por reflujo gastroesofágico)", KZ + " (Fármacos usados en enfermedades gastrointestinales)"]),
}

def tablas_json():
    """Convierte las tablas a un dict serializable: {familia: {columnas, filas, fuentes}}."""
    out = {}
    for fam, (texto, fuentes) in TABLAS.items():
        filas = [[c.strip() for c in l.split("|")] for l in texto.strip().splitlines() if l.strip()]
        # Las notas de clase se quedan como origen en este archivo, pero NO se
        # publican: Sairam pidió que la app no mencione la UANL ni a quien
        # tomó las notas. Al alumno le llegan solo las fuentes citables.
        out[fam] = {"columnas": COLUMNAS, "filas": filas, "fuentes": [f for f in fuentes if not f.startswith(NOTAS)]}
    return out
