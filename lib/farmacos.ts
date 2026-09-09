/**
 * Los 27 fármacos del Memorama, extraídos de la constante FARMACOS de
 * `public/app.html` — no transcritos a mano: se sacaron con un script para
 * que no se cuele una errata en un mecanismo o una reacción adversa.
 *
 * Nacieron para el Farmadle viejo, el de seis pistas generadas desde esta
 * ficha. Ese juego se fue en septiembre de 2026 —lo sustituyeron los 200
 * casos de `data/casos-farmadle.json`— y esta lista se queda solo porque el
 * Memorama empareja fármaco con mecanismo a partir de ella.
 *
 * Este banco no está detrás del muro: ya viajaba en el HTML público, y el
 * juego es la carnada, no el producto.
 */

export type Farmaco = {
  nombre: string;
  alias: string[];
  clase: string;
  familia: string;
  sistema: string;
  mecanismo: string;
  indicacion: string;
  via: string;
  efectoAdverso: string;
  parcial: number;
  asesino: boolean;
};

export const FARMACOS: Farmaco[] = [
  {
    nombre: "Atropina",
    alias: [
      "sulfato de atropina"
    ],
    clase: "Antimuscarínico",
    familia: "Autónomo",
    sistema: "Autónomo",
    mecanismo: "Antagonista muscarínico",
    indicacion: "Bradicardia / antídoto colinérgico",
    via: "IV",
    efectoAdverso: "Sequedad, midriasis, taquicardia",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Adrenalina",
    alias: [
      "epinefrina"
    ],
    clase: "Simpaticomimético",
    familia: "Autónomo",
    sistema: "Autónomo",
    mecanismo: "Agonista adrenérgico α/β",
    indicacion: "Anafilaxia / paro",
    via: "IM",
    efectoAdverso: "Taquicardia, hipertensión",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Propranolol",
    alias: [],
    clase: "Betabloqueador",
    familia: "Autónomo",
    sistema: "Autónomo",
    mecanismo: "Antagonista β no selectivo",
    indicacion: "HTA / arritmia / temblor",
    via: "VO",
    efectoAdverso: "Broncoespasmo, bradicardia",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Neostigmina",
    alias: [],
    clase: "Parasimpaticomimético",
    familia: "Autónomo",
    sistema: "Autónomo",
    mecanismo: "Inhibidor de acetilcolinesterasa",
    indicacion: "Miastenia gravis",
    via: "IV",
    efectoAdverso: "Sialorrea, bradicardia",
    parcial: 1,
    asesino: false
  },
  {
    nombre: "Salbutamol",
    alias: [
      "albuterol"
    ],
    clase: "Simpaticomimético",
    familia: "Autónomo",
    sistema: "Respiratorio",
    mecanismo: "Agonista β2",
    indicacion: "Asma (rescate)",
    via: "Inhalada",
    efectoAdverso: "Temblor, taquicardia",
    parcial: 2,
    asesino: false
  },
  {
    nombre: "Fenitoína",
    alias: [],
    clase: "Anticonvulsivante",
    familia: "SNC",
    sistema: "SNC",
    mecanismo: "Bloqueo de canales de Na",
    indicacion: "Epilepsia",
    via: "VO",
    efectoAdverso: "Hiperplasia gingival, ataxia",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Diazepam",
    alias: [],
    clase: "Benzodiacepina",
    familia: "SNC",
    sistema: "SNC",
    mecanismo: "Potencia GABA-A (frecuencia)",
    indicacion: "Crisis convulsiva / ansiedad",
    via: "IV",
    efectoAdverso: "Sedación, depresión respiratoria",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Morfina",
    alias: [],
    clase: "Opioide",
    familia: "SNC",
    sistema: "Dolor/Inflamación",
    mecanismo: "Agonista μ",
    indicacion: "Dolor intenso",
    via: "IV",
    efectoAdverso: "Depresión respiratoria, miosis",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Naloxona",
    alias: [],
    clase: "Antídoto",
    familia: "Toxicología",
    sistema: "Toxicología",
    mecanismo: "Antagonista opioide μ",
    indicacion: "Sobredosis de opioides",
    via: "IV",
    efectoAdverso: "Síndrome de abstinencia",
    parcial: 3,
    asesino: true
  },
  {
    nombre: "Aspirina",
    alias: [
      "ácido acetilsalicílico",
      "AAS"
    ],
    clase: "AINE",
    familia: "Dolor/Inflamación",
    sistema: "Dolor/Inflamación",
    mecanismo: "Inhibe COX irreversible",
    indicacion: "Antiagregante / dolor",
    via: "VO",
    efectoAdverso: "Gastritis, Reye en niños",
    parcial: 1,
    asesino: true
  },
  {
    nombre: "Paracetamol",
    alias: [
      "acetaminofén"
    ],
    clase: "Analgésico-antipirético",
    familia: "Dolor/Inflamación",
    sistema: "Dolor/Inflamación",
    mecanismo: "Inhibe COX central",
    indicacion: "Dolor / fiebre",
    via: "VO",
    efectoAdverso: "Hepatotoxicidad (sobredosis)",
    parcial: 1,
    asesino: false
  },
  {
    nombre: "Furosemida",
    alias: [],
    clase: "Diurético de asa",
    familia: "Diurético",
    sistema: "Cardiovascular",
    mecanismo: "Inhibe NKCC2 (asa de Henle)",
    indicacion: "Edema / ICC",
    via: "IV",
    efectoAdverso: "Hipopotasemia, ototoxicidad",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Espironolactona",
    alias: [],
    clase: "Diurético ahorrador de K",
    familia: "Diurético",
    sistema: "Cardiovascular",
    mecanismo: "Antagonista de aldosterona",
    indicacion: "ICC / hiperaldosteronismo",
    via: "VO",
    efectoAdverso: "Hiperpotasemia, ginecomastia",
    parcial: 2,
    asesino: false
  },
  {
    nombre: "Enalapril",
    alias: [],
    clase: "IECA",
    familia: "Antihipertensivo",
    sistema: "Cardiovascular",
    mecanismo: "Inhibe la ECA",
    indicacion: "HTA / ICC",
    via: "VO",
    efectoAdverso: "Tos seca, hiperpotasemia",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Losartán",
    alias: [],
    clase: "ARA-II",
    familia: "Antihipertensivo",
    sistema: "Cardiovascular",
    mecanismo: "Antagonista del receptor AT1",
    indicacion: "HTA (intolerancia a IECA)",
    via: "VO",
    efectoAdverso: "Hiperpotasemia",
    parcial: 2,
    asesino: false
  },
  {
    nombre: "Digoxina",
    alias: [],
    clase: "Glucósido cardiaco",
    familia: "Cardiovascular",
    sistema: "Cardiovascular",
    mecanismo: "Inhibe la Na/K-ATPasa",
    indicacion: "ICC / fibrilación auricular",
    via: "VO",
    efectoAdverso: "Xantopsia, arritmia",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Heparina",
    alias: [],
    clase: "Anticoagulante",
    familia: "Hemostasia",
    sistema: "Sangre",
    mecanismo: "Potencia la antitrombina III",
    indicacion: "Trombosis (agudo)",
    via: "IV",
    efectoAdverso: "Hemorragia, trombocitopenia",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Warfarina",
    alias: [],
    clase: "Anticoagulante",
    familia: "Hemostasia",
    sistema: "Sangre",
    mecanismo: "Antagonista de vitamina K",
    indicacion: "Anticoagulación crónica",
    via: "VO",
    efectoAdverso: "Hemorragia, teratogenia",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Insulina",
    alias: [],
    clase: "Antidiabético",
    familia: "Endocrino",
    sistema: "Endocrino",
    mecanismo: "Agonista del receptor de insulina",
    indicacion: "Diabetes",
    via: "SC",
    efectoAdverso: "Hipoglucemia",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Metformina",
    alias: [],
    clase: "Antidiabético",
    familia: "Endocrino",
    sistema: "Endocrino",
    mecanismo: "Reduce la gluconeogénesis hepática",
    indicacion: "DM2 (primera línea)",
    via: "VO",
    efectoAdverso: "Acidosis láctica",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Dicloxacilina",
    alias: [],
    clase: "Betalactámico",
    familia: "Antibiótico",
    sistema: "Antimicrobiano",
    mecanismo: "Inhibe síntesis de pared",
    indicacion: "MSSA (S. aureus sensible)",
    via: "VO",
    efectoAdverso: "Hipersensibilidad",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Vancomicina",
    alias: [],
    clase: "Glucopéptido",
    familia: "Antibiótico",
    sistema: "Antimicrobiano",
    mecanismo: "Inhibe síntesis de pared (no betalactámico)",
    indicacion: "MRSA",
    via: "IV",
    efectoAdverso: "Síndrome del hombre rojo, nefrotoxicidad",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Gentamicina",
    alias: [],
    clase: "Aminoglucósido",
    familia: "Antibiótico",
    sistema: "Antimicrobiano",
    mecanismo: "Inhibe la subunidad 30S",
    indicacion: "Gramnegativos",
    via: "IV",
    efectoAdverso: "Nefrotoxicidad, ototoxicidad",
    parcial: 2,
    asesino: true
  },
  {
    nombre: "Isoniazida",
    alias: [],
    clase: "Antifímico",
    familia: "Antibiótico",
    sistema: "Antimicrobiano",
    mecanismo: "Inhibe síntesis de ácidos micólicos",
    indicacion: "Tuberculosis",
    via: "VO",
    efectoAdverso: "Neuropatía (dar B6), hepatotoxicidad",
    parcial: 3,
    asesino: true
  },
  {
    nombre: "Oseltamivir",
    alias: [],
    clase: "Antiviral",
    familia: "Antiviral",
    sistema: "Antimicrobiano",
    mecanismo: "Inhibe la neuraminidasa",
    indicacion: "Influenza",
    via: "VO",
    efectoAdverso: "Náusea",
    parcial: 3,
    asesino: false
  },
  {
    nombre: "Aciclovir",
    alias: [],
    clase: "Antiviral",
    familia: "Antiviral",
    sistema: "Antimicrobiano",
    mecanismo: "Inhibe la ADN polimerasa viral",
    indicacion: "Herpes",
    via: "VO",
    efectoAdverso: "Nefrotoxicidad cristaluria",
    parcial: 3,
    asesino: false
  },
  {
    nombre: "Fomepizol",
    alias: [],
    clase: "Antídoto",
    familia: "Toxicología",
    sistema: "Toxicología",
    mecanismo: "Inhibe la alcohol-deshidrogenasa",
    indicacion: "Intoxicación por metanol/etilenglicol",
    via: "IV",
    efectoAdverso: "Cefalea",
    parcial: 3,
    asesino: true
  }
];
