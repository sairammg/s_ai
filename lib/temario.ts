/**
 * El temario de las dos materias, portado tal cual desde la constante TEMARIO
 * de `public/app.html`. Aquí solo cambia la forma, no el contenido:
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

export type Materia = "teoria" | "lab";

/** Banco de `/api/contenido` del que come cada materia al practicar. */
export type Banco = "DR_CASOS" | "CASOS";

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
  topicos: Topico[];
};

export const TEMARIO: Record<Materia, Seccion> = {
  teoria: {
    nombre: "Teoría · Farmacología",
    sub: "materia · cronograma ago–dic 2026",
    desc: "Temario por parcial. Toca un tema para practicar sus preguntas de concepto.",
    banco: "DR_CASOS",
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
    sub: "materia · cálculos uanl",
    desc: "Toca un tema para resolver casos clínicos de cálculo.",
    banco: "CASOS",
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
};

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
