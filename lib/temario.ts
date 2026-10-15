/**
 * El temario de cada materia. Las dos de Farmacología vienen portadas tal cual
 * desde la constante TEMARIO de `public/app.html`. Aquí solo cambia la forma,
 * no el contenido:
 *
 * - el prefijo "1P · " del nombre pasa a ser el campo `parcial`;
 * - `st` e `icon` desaparecen: en v3.6 el estado lo dice el menisco, que se
 *   calcula con datos reales, y no hay iconos de Phosphor;
 * - `temas` apunta a los temas del banco de `/api/contenido` que cubre cada
 *   tópico. En teoría el título ya coincide con el tema del banco; en lab un
 *   tópico agrupa varios.
 *
 * Esto es índice, no contenido: son los rótulos que el alumno ya ve en el
 * menú. Las preguntas siguen viniendo de `/api/contenido`, detrás del muro.
 */

/**
 * Las materias entre las que conmuta el alumno.
 *
 * Los dos primeros ids se quedan con el nombre que tenían —`teoria` y `lab`,
 * sin decir de qué— porque están GUARDADOS: `arranque.tsx` persiste la materia
 * elegida en el alta, y renombrarlos mandaría a Farmacología Teoría a todo el
 * que ya hubiera elegido Lab. El nombre que se lee está en `nombre`.
 *
 * MATERIA NO ES LO QUE SE VENDE: Teoría y Lab son dos materias y un solo
 * acceso. La unidad de venta vive en `lib/materias.ts`, y cada sección dice
 * cuál le toca en `acceso`.
 */
import type { Acceso } from "./materias";

export type Materia = "teoria" | "lab" | "patologia" | "semiologia";

/** Banco de `/api/contenido` del que come cada materia al practicar. */
export type Banco = "DR_CASOS" | "CASOS" | "PATO_CASOS" | "SEMIO_CASOS";

export type Topico = {
  parcial: 1 | 2 | 3;
  titulo: string;
  sub: string;
  /** Temas del banco que cubre este tópico. */
  temas: string[];
};

export type Seccion = {
  nombre: string;
  sub: string;
  desc: string;
  banco: Banco;
  /**
   * Qué hay que haber comprado para practicarla. Teoría y Lab comparten el
   * de Farmacología: son dos materias y una sola venta.
   */
  acceso: Acceso;
  /**
   * Los tópicos del temario. **Vacío quiere decir que la materia todavía no
   * se puede practicar**, y eso es lo único que lo dice: no hay una bandera
   * `activa` aparte porque una bandera y una lista pueden contradecirse, y la
   * que mintiera ofrecería una materia sin nada dentro. Ver `materiasActivas`.
   */
  topicos: Topico[];
};

export const TEMARIO: Record<Materia, Seccion> = {
  teoria: {
    nombre: "Teoría · Farmacología",
    sub: "materia · cronograma ago–dic 2026",
    desc: "Temario por parcial. Toca un tema para practicar sus preguntas de concepto.",
    banco: "DR_CASOS",
    acceso: "farmacologia",
    topicos: [
      { parcial: 1, titulo: "Generalidades y farmacocinética", sub: "Concepto, absorción, distribución, metabolismo, vías, RAM, farmacodinamia", temas: ["Generalidades y farmacocinética"] },
      { parcial: 1, titulo: "Sistema autónomo", sub: "Simpático/parasimpático, miméticos y líticos", temas: ["Sistema autónomo"] },
      { parcial: 1, titulo: "Sistema nervioso central", sub: "Anticonvulsivantes, anestésicos, antidepresivos, ansiolíticos", temas: ["Sistema nervioso central"] },
      { parcial: 1, titulo: "Dolor e inflamación", sub: "AINEs y gota, opioides, antihistamínicos", temas: ["Dolor e inflamación"] },
      { parcial: 1, titulo: "Diuréticos", sub: "Anhidrasa carbónica, osmóticos, tiazidas, de asa, ahorradores, gliflozinas", temas: ["Diuréticos"] },
      { parcial: 2, titulo: "Cardiovascular", sub: "Antihipertensivos, antiarrítmicos, coronarios, insuf. cardiaca", temas: ["Cardiovascular"] },
      { parcial: 2, titulo: "Sangre y hemostasia", sub: "Anticoagulantes, fibrinolíticos, antiplaquetarios, antianémicos", temas: ["Sangre y hemostasia"] },
      { parcial: 2, titulo: "Endocrino y metabolismo", sub: "Diabetes, tiroides, glucocorticoides, dislipidemias, trabajo de parto", temas: ["Endocrino y metabolismo"] },
      { parcial: 2, titulo: "Respiratorio y digestivo", sub: "Asma, mucolíticos, antiácidos, laxantes/antidiarreicos, antieméticos", temas: ["Respiratorio y digestivo"] },
      { parcial: 2, titulo: "Antibióticos", sub: "Penicilinas, cefalosporinas, quinolonas, aminoglucósidos, macrólidos", temas: ["Antibióticos"] },
      { parcial: 2, titulo: "Antivirales", sub: "Herpes, influenza, COVID, hepatitis B/C, VIH", temas: ["Antivirales"] },
      { parcial: 3, titulo: "Antifúngicos y antiparasitarios", sub: "Antimicóticos, tuberculosis y lepra, antihelmínticos", temas: ["Antifúngicos y antiparasitarios"] },
      { parcial: 3, titulo: "Toxicología general", sub: "Paciente intoxicado y toxíndromes", temas: ["Toxicología general"] },
      { parcial: 3, titulo: "Metales y gases", sub: "Plomo, mercurio, arsénico, gases asfixiantes", temas: ["Metales y gases"] },
      { parcial: 3, titulo: "Tóxicos químicos", sub: "Cáusticos/corrosivos, solventes, insecticidas y raticidas", temas: ["Tóxicos químicos"] },
      { parcial: 3, titulo: "Alcoholes y fármacos", sub: "Etanol/metanol/etilenglicol, salicilatos, paracetamol, tricíclicos, drogas de abuso", temas: ["Alcoholes y fármacos"] },
      { parcial: 3, titulo: "Tóxicos biológicos", sub: "Plantas tóxicas, toxinas de origen animal", temas: ["Tóxicos biológicos"] },
      { parcial: 3, titulo: "Medicamentos en el embarazo", sub: "Categoría X, opciones seguras", temas: ["Medicamentos en el embarazo"] },
    ],
  },
  lab: {
    nombre: "Lab · Farmacología",
    sub: "materia · cálculos",
    desc: "Toca un tema para resolver casos clínicos de cálculo.",
    banco: "CASOS",
    acceso: "farmacologia",
    topicos: [
      { parcial: 1, titulo: "Dosificación y soluciones", sub: "mg/kg, mg/m², %, goteo", temas: ["Dosificación", "Superficie corporal", "Goteo", "Aforar o diluir", "Soluciones %"] },
      { parcial: 1, titulo: "Curvas farmacocinéticas", sub: "Identificar regímenes IV/oral", temas: ["Curva farmacocinética"] },
      { parcial: 2, titulo: "Molaridad y normalidad", sub: "Preparación, M ↔ N, diluciones", temas: ["Molaridad y normalidad", "Diluciones"] },
      { parcial: 2, titulo: "Reposición de electrolitos", sub: "De mEq a mL, las 4 rutas", temas: ["Reposición de electrolitos"] },
      { parcial: 3, titulo: "Volumen de distribución", sub: "VD e interpretación clínica", temas: ["Interpretar el volumen de distribución"] },
      { parcial: 3, titulo: "Etanol (orden cero)", sub: "Concentración, tiempo, retroproyección", temas: ["Etanol (orden cero)", "Retroproyección (etanol)"] },
      { parcial: 3, titulo: "Etanol como antídoto", sub: "Carga y mantenimiento integrados", temas: ["Etanol como antídoto"] },
    ],
  },

  /* ── LAS DOS QUE VIENEN ────────────────────────────────────────────────
     Declaradas y VACÍAS a propósito. La app ya sabe conmutar de materia,
     recortar su banco por separado y cobrarla aparte —esa es toda la
     plomería, y está puesta—; lo que no hay todavía es contenido.

     `topicos: []` es lo que las mantiene fuera de la vista: `materiasActivas`
     no las devuelve, así que el conmutador no las ofrece y nadie llega a una
     materia sin nada dentro. Se encienden solas el día que se les escriba el
     temario aquí y se llene su archivo en `data/` — no hay que tocar ninguna
     ruta ni ninguna bandera.

     Los `temas` de sus tópicos tendrán que coincidir con el campo `tema` del
     archivo del banco, igual que en Farmacología: es la llave por la que se
     cruzan el índice y el contenido, y también por la que el dominio suma. */
  patologia: {
    nombre: "Patología Clínica",
    sub: "materia · sin contenido todavía",
    desc: "Toca un tema para practicar sus casos.",
    banco: "PATO_CASOS",
    acceso: "patologia",
    topicos: [],
  },
  semiologia: {
    nombre: "Semiología",
    sub: "propedéutica médica · sin contenido todavía",
    desc: "Toca un tema para practicar sus casos.",
    banco: "SEMIO_CASOS",
    acceso: "semiologia",
    topicos: [],
  },
};

/**
 * Las materias que se le pueden ofrecer al alumno HOY: las que tienen temario.
 *
 * Todo lo que recorra las materias —el conmutador del riel, el del menú móvil,
 * la pregunta del alta— tiene que recorrer esto y no `Object.keys(TEMARIO)`,
 * que incluye las que están declaradas sin contenido.
 */
export function materiasActivas(): Materia[] {
  return (Object.keys(TEMARIO) as Materia[]).filter((m) => TEMARIO[m].topicos.length > 0);
}

/**
 * De qué ACCESO es un tema del banco, sacado del temario.
 *
 * Es lo que sube con cada intento a `/api/progreso` para que el dominio no
 * mezcle materias. Se deriva del tema y no se pasa desde cada pantalla porque
 * son cinco las que registran intentos, y la primera que se olvidara de
 * decirlo mandaría Patología a Farmacología sin que nada fallara.
 *
 * Un tema que no esté en ningún temario —los del Farmadle, las flashcards—
 * es de Farmacología: hoy no existe otra cosa fuera del temario.
 */
let ACCESO_DE_TEMA: Map<string, Acceso> | null = null;
export function accesoDeTema(tema: string): Acceso {
  if (!ACCESO_DE_TEMA) {
    ACCESO_DE_TEMA = new Map();
    for (const m of Object.keys(TEMARIO) as Materia[])
      for (const t of TEMARIO[m].topicos)
        for (const x of t.temas) if (!ACCESO_DE_TEMA.has(x)) ACCESO_DE_TEMA.set(x, TEMARIO[m].acceso);
  }
  return ACCESO_DE_TEMA.get(tema) ?? "farmacologia";
}

/** Rótulo de cada parcial, partido para poder volar el ordinal. */
export const PARCIALES: Record<1 | 2 | 3, { numero: string; ordinal: string }> = {
  1: { numero: "1", ordinal: "er" },
  2: { numero: "2", ordinal: "o" },
  3: { numero: "3", ordinal: "er" },
};

/** Agrupa los tópicos por parcial conservando el orden del temario. */
export function porParcial(topicos: Topico[]): { parcial: 1 | 2 | 3; topicos: Topico[] }[] {
  const grupos: { parcial: 1 | 2 | 3; topicos: Topico[] }[] = [];
  for (const t of topicos) {
    const ultimo = grupos.find((g) => g.parcial === t.parcial);
    if (ultimo) ultimo.topicos.push(t);
    else grupos.push({ parcial: t.parcial, topicos: [t] });
  }
  return grupos;
}

/* ═══════════════════════════════════════════════════════════════════════════
   EL CRONOGRAMA: TRES PARCIALES Y EL FINAL
   ───────────────────────────────────────────────────────────────────────────
   Sairam, 11 de septiembre de 2026: «sepárame la app por parciales y por
   final, según el temario; los temas que aún no estén, ponlos en
   Próximamente». El temario es el cronograma oficial del semestre agosto
   2026 – enero 2027 (`~/Downloads/temariooo.pdf`), sesión por sesión.

   Cada SESIÓN del cronograma se ata a un tema del banco y a los `concepto`
   de `CASOS_TEORIA` que la cubren. Las sesiones que comparten concepto se
   funden en una —«AINE y gota» son dos clases y un solo concepto— para que
   la rueda no ofrezca dos entradas con las mismas preguntas. Una sesión con
   `conceptos: null` no tiene contenido todavía: se lista como «Próximamente»
   y no se puede practicar.

   El cronograma reparte algunos temas del banco entre dos parciales:
   Antihipertensivos cae en el primero aunque el banco los tenga en
   «Cardiovascular» (2P), y Macrólidos y los Antivirales caen en el tercero
   aunque el banco los ponga en 2P. Por eso el filtro es por CONCEPTO y no
   solo por tema: ver `filtroDeBloque`.

   Lab no tiene sesiones en el cronograma —es la otra materia— y se reparte
   con el `parcial` que ya traían sus tópicos.
   ═══════════════════════════════════════════════════════════════════════════ */

export type BloqueId = "1P" | "2P" | "3P" | "final";

export type Sesion = {
  /** El título que ve el alumno, como en el cronograma. */
  titulo: string;
  /** El tema del banco del que come: es el que suma al dominio. */
  tema: string;
  /** Los `concepto` de `CASOS_TEORIA` que la cubren. `null` = próximamente. */
  conceptos: string[] | null;
};

export type Bloque = {
  id: BloqueId;
  nombre: string;
  /** Para el riel, donde no cabe el nombre. */
  corto: string;
  /** La fecha del examen, `YYYY-MM-DD`. */
  examen: string;
  sesiones: Sesion[];
};

const G = "Generalidades y farmacocinética";
const SA = "Sistema autónomo";
const SNC = "Sistema nervioso central";
const DI = "Dolor e inflamación";
const DIU = "Diuréticos";
const CV = "Cardiovascular";
const SH = "Sangre y hemostasia";
const EM = "Endocrino y metabolismo";
const RD = "Respiratorio y digestivo";
const AB = "Antibióticos";
const AV = "Antivirales";
const AF = "Antifúngicos y antiparasitarios";
const TG = "Toxicología general";
const MG = "Metales y gases";
const TQ = "Tóxicos químicos";
const AL = "Alcoholes y fármacos";
const TB = "Tóxicos biológicos";
const EMB = "Medicamentos en el embarazo";

const SESIONES_1P: Sesion[] = [
  { titulo: "Medicamento, veneno y dosis. Absorción", tema: G, conceptos: ["farmacocinetica_absorcion"] },
  { titulo: "Distribución de fármacos", tema: G, conceptos: ["farmacocinetica_distribucion"] },
  { titulo: "Metabolismo y eliminación", tema: G, conceptos: ["farmacocinetica_metabolismo", "farmacocinetica_eliminacion"] },
  { titulo: "Farmacodinamia", tema: G, conceptos: ["farmacodinamia"] },
  { titulo: "Vías de administración y presentaciones farmacéuticas", tema: G, conceptos: null },
  { titulo: "Interacciones, reacciones adversas y factores que modifican la respuesta", tema: G, conceptos: null },
  { titulo: "Simpaticomiméticos: catecolaminas y agonistas α y β", tema: SA, conceptos: ["simpaticomimeticos"] },
  { titulo: "Simpaticolíticos", tema: SA, conceptos: ["simpaticoliticos"] },
  { titulo: "Parasimpaticomiméticos", tema: SA, conceptos: ["parasimpaticomimeticos"] },
  { titulo: "Parasimpaticolíticos", tema: SA, conceptos: ["antimuscarinicos"] },
  { titulo: "Anticonvulsivantes: hidantoínas, benzodiacepinas, barbitúricos, iminostilbenos, valproato y succinimidas", tema: SNC, conceptos: ["anticonvulsivantes"] },
  { titulo: "Anestésicos locales e intravenosos", tema: SNC, conceptos: ["anestesicos"] },
  { titulo: "Antidepresivos", tema: SNC, conceptos: ["antidepresivos"] },
  { titulo: "Ansiolíticos, hipnóticos y sedantes. Insomnio", tema: SNC, conceptos: ["ansioliticos"] },
  { titulo: "AINE y gota", tema: DI, conceptos: ["aines_gota"] },
  { titulo: "Analgésicos opioides y sus antagonistas", tema: DI, conceptos: ["opioides"] },
  { titulo: "Antihistamínicos", tema: DI, conceptos: ["antihistaminicos"] },
  { titulo: "Diuréticos: de la anhidrasa carbónica a los vaptanos", tema: DIU, conceptos: ["diureticos"] },
  { titulo: "Antihipertensivos", tema: CV, conceptos: ["antihipertensivos"] },
];

const SESIONES_2P: Sesion[] = [
  { titulo: "Antiarrítmicos", tema: CV, conceptos: ["antiarritmicos"] },
  { titulo: "Dilatadores coronarios", tema: CV, conceptos: ["dilatadores_coronarios"] },
  { titulo: "Insuficiencia cardiaca", tema: CV, conceptos: ["insuf_cardiaca"] },
  { titulo: "Anticoagulantes parenterales y orales, y fibrinolíticos", tema: SH, conceptos: ["anticoagulantes"] },
  { titulo: "Antiplaquetarios y expansores de volumen", tema: SH, conceptos: ["antiplaquetarios"] },
  { titulo: "Dislipidemias", tema: CV, conceptos: ["dislipidemias"] },
  { titulo: "Glucocorticoides", tema: EM, conceptos: ["glucocorticoides"] },
  { titulo: "Diabetes: insulina y sus análogos", tema: EM, conceptos: ["insulina"] },
  { titulo: "Diabetes: biguanidas, sulfonilureas y otros", tema: EM, conceptos: ["antidiabeticos_orales"] },
  { titulo: "Hormonas tiroideas y antitiroideos", tema: EM, conceptos: ["tiroides"] },
  { titulo: "Inductores e inhibidores del trabajo de parto", tema: EM, conceptos: ["utero"] },
  { titulo: "Antianémicos", tema: SH, conceptos: ["antianemicos"] },
  { titulo: "Antitusígenos, mucolíticos y expectorantes", tema: RD, conceptos: ["tos_expectorantes"] },
  { titulo: "Asma", tema: RD, conceptos: ["asma"] },
  { titulo: "Antiácidos", tema: RD, conceptos: ["antiacidos"] },
  { titulo: "Catárticos, laxantes, antidiarreicos y procinéticos", tema: RD, conceptos: ["laxantes_procineticos", "antiemeticos"] },
  { titulo: "Antieméticos y antiespasmódicos", tema: RD, conceptos: ["antiemeticos"] },
  { titulo: "Generalidades de quimioterapia y penicilinas", tema: AB, conceptos: ["penicilinas"] },
  { titulo: "Cefalosporinas y otros betalactámicos", tema: AB, conceptos: ["cefalosporinas"] },
  { titulo: "Sulfonamidas, quinolonas, nitrofurantoína, fosfomicina y metenamina", tema: AB, conceptos: ["sulfas_quinolonas"] },
  { titulo: "Tetraciclinas, aminoglucósidos y cloranfenicol", tema: AB, conceptos: ["tetraciclinas_aminoglucosidos"] },
];

const SESIONES_3P: Sesion[] = [
  { titulo: "Macrólidos, lincosánidos y otros antibióticos", tema: AB, conceptos: ["macrolidos"] },
  { titulo: "Antivirales: herpes, influenza y COVID", tema: AV, conceptos: ["antivirales_resp"] },
  { titulo: "Antivirales: hepatitis B, hepatitis C y VIH", tema: AV, conceptos: ["antivirales_hep_vih"] },
  { titulo: "Antimicóticos", tema: AF, conceptos: ["antimicoticos"] },
  { titulo: "Tuberculosis y lepra", tema: AF, conceptos: ["antifimicos"] },
  { titulo: "Antihelmínticos y antiprotozoarios", tema: AF, conceptos: ["antiparasitarios"] },
  { titulo: "El paciente intoxicado y los toxíndromes", tema: TG, conceptos: ["toxindromes"] },
  { titulo: "Metales: plomo, mercurio y arsénico", tema: MG, conceptos: ["tox_metales"] },
  { titulo: "Gases asfixiantes y solventes orgánicos", tema: MG, conceptos: ["tox_gases_solventes"] },
  { titulo: "Cáusticos y corrosivos", tema: TQ, conceptos: null },
  { titulo: "Insecticidas y raticidas", tema: TQ, conceptos: ["tox_agricolas"] },
  { titulo: "Alcohol etílico, metílico, isopropílico y etilenglicol", tema: AL, conceptos: ["tox_alcoholes"] },
  { titulo: "Salicilatos, paracetamol, tricíclicos y drogas de abuso", tema: AL, conceptos: ["tox_farmacos"] },
  { titulo: "Plantas tóxicas y toxinas de origen animal", tema: TB, conceptos: ["tox_biologicos"] },
  { titulo: "Medicamentos en el embarazo", tema: EMB, conceptos: ["embarazo"] },
];

export const BLOQUES: Bloque[] = [
  { id: "1P", nombre: "Primer parcial", corto: "1P", examen: "2026-09-11", sesiones: SESIONES_1P },
  { id: "2P", nombre: "Segundo parcial", corto: "2P", examen: "2026-10-16", sesiones: SESIONES_2P },
  { id: "3P", nombre: "Tercer parcial", corto: "3P", examen: "2026-11-20", sesiones: SESIONES_3P },
  /* El final es el semestre entero: las tres listas seguidas. */
  { id: "final", nombre: "Examen final", corto: "Final", examen: "2026-11-27", sesiones: [...SESIONES_1P, ...SESIONES_2P, ...SESIONES_3P] },
];

export function bloque(id: BloqueId): Bloque {
  return BLOQUES.find((b) => b.id === id) ?? BLOQUES[BLOQUES.length - 1];
}

/** El bloque que toca según la fecha: el primer examen que aún no pasó. */
export function bloquePorFecha(hoy = new Date()): BloqueId {
  const clave = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  return (BLOQUES.find((b) => b.examen >= clave) ?? BLOQUES[BLOQUES.length - 1]).id;
}

const CLAVE_BLOQUE = "sai-bloque";

/** El bloque que el alumno eligió en este navegador, o el que toca por fecha. */
export function leerBloque(): BloqueId {
  if (typeof window !== "undefined") {
    try {
      const v = localStorage.getItem(CLAVE_BLOQUE);
      if (v && BLOQUES.some((b) => b.id === v)) return v as BloqueId;
    } catch {}
  }
  return bloquePorFecha();
}

export function guardarBloque(id: BloqueId) {
  try { localStorage.setItem(CLAVE_BLOQUE, id); } catch {}
}

/** ¿Ya contestó «¿qué examen preparas?» en este navegador? Si no, se le pregunta. */
export function hayBloqueGuardado(): boolean {
  if (typeof window === "undefined") return true;
  try { return !!localStorage.getItem(CLAVE_BLOQUE); } catch { return true; }
}

/**
 * Lo que un bloque deja pasar del banco, por materia.
 *
 * `temas` son los temas del banco que aparecen en el bloque; `conceptos`
 * dice, para cada tema, qué conceptos entran —o `null` cuando entran todos,
 * que es el caso de Lab (sin conceptos) y del final—. `enBloque` es el
 * predicado que usan las pantallas para filtrar un reactivo.
 */
export type FiltroBloque = {
  temas: Set<string>;
  conceptos: Map<string, Set<string> | null>;
  enBloque: (x: { tema: string; concepto?: string }) => boolean;
};

export function filtroDeBloque(id: BloqueId, materia: Materia): FiltroBloque {
  const temas = new Set<string>();
  const conceptos = new Map<string, Set<string> | null>();

  /* EL CRONOGRAMA ES DE TEORÍA DE FARMACOLOGÍA Y DE NADIE MÁS. Esta rama
     decía `if (materia === "lab") … else <cronograma>`, y mientras solo
     existían esas dos el `else` era exacto. Con Patología y Semiología
     declaradas dejó de serlo: caerían en el `else` y se filtrarían contra las
     sesiones de Farmacología, o sea contra temas que no son suyos, y el
     bloque les saldría vacío sin que nada avisara. Se pregunta por lo que sí
     es, no por lo que no es. */
  if (materia !== "teoria") {
    for (const t of TEMARIO[materia].topicos) {
      if (id !== "final" && `${t.parcial}P` !== id) continue;
      for (const tema of t.temas) { temas.add(tema); conceptos.set(tema, null); }
    }
  } else {
    for (const s of bloque(id).sesiones) {
      if (!s.conceptos) continue;
      temas.add(s.tema);
      if (id === "final") { conceptos.set(s.tema, null); continue; }
      const c = conceptos.get(s.tema) ?? new Set<string>();
      if (c) for (const k of s.conceptos) c.add(k);
      conceptos.set(s.tema, c);
    }
  }

  const enBloque = (x: { tema: string; concepto?: string }) => {
    if (!temas.has(x.tema)) return false;
    const c = conceptos.get(x.tema);
    /* Sin concepto en el reactivo —DR_CASOS, flashcards, lab— manda el tema. */
    if (!c || !x.concepto) return true;
    return c.has(x.concepto);
  };

  return { temas, conceptos, enBloque };
}

/** Los tópicos del temario que caen en el bloque, para las pantallas que
 *  eligen por tópico (Repaso, Contrarreloj, el plan). */
export function topicosDeBloque(id: BloqueId, materia: Materia): Topico[] {
  const { temas } = filtroDeBloque(id, materia);
  return TEMARIO[materia].topicos.filter((t) => t.temas.some((x) => temas.has(x)));
}

/**
 * Las sesiones del bloque como tópicos elegibles —una entrada por sesión con
 * contenido— y aparte las que faltan. Para la rueda de «¿De qué tema?».
 */
export function sesionesDeBloque(id: BloqueId): { listas: (Topico & { conceptos: string[]; parcialId: BloqueId })[]; proximamente: Sesion[] } {
  const listas: (Topico & { conceptos: string[]; parcialId: BloqueId })[] = [];
  const proximamente: Sesion[] = [];
  const ids: BloqueId[] = id === "final" ? ["1P", "2P", "3P"] : [id];
  for (const bid of ids) {
    const b = bloque(bid);
    for (const s of b.sesiones) {
      if (!s.conceptos) { proximamente.push(s); continue; }
      listas.push({
        parcial: Number(bid[0]) as 1 | 2 | 3,
        parcialId: bid,
        titulo: s.titulo,
        sub: s.tema,
        temas: [s.tema],
        conceptos: s.conceptos,
      });
    }
  }
  return { listas, proximamente };
}


/**
 * Los temas que se pueden practicar en un bloque, para una materia.
 *
 * Teoría los saca de las SESIONES del cronograma —cada una con sus
 * `conceptos`—; Lab, de sus tópicos que caen en el bloque. Vivía dentro de
 * `ElegirTema`; salió aquí cuando la portada de Practicar empezó a pintar los
 * mismos temas como tarjetas, para que las dos pantallas no discrepen.
 */
export function temasDelBloque(
  materia: Materia,
  id: BloqueId,
): { listas: (Topico & { conceptos?: string[] })[]; proximamente: Sesion[] } {
  if (materia === "lab") {
    const { temas } = filtroDeBloque(id, materia);
    return { listas: TEMARIO.lab.topicos.filter((t) => t.temas.some((x) => temas.has(x))), proximamente: [] };
  }
  return sesionesDeBloque(id);
}
