// The five skills of each practical lesson, in the order the experiment goes, as in Exam Practice (exams/examSkills.ts):
// the aim, measuring (or, in a lesson of tests, doing the tests), the observations, working out the results and the
// conclusion. A student ticks them before the lesson and rates them after it.
import { ExamSkill, Phrase, skillHeads, skillLine } from '../exams/examSkills';

interface LessonSkillDetails {
  /** A lesson of tests, where nothing is measured precisely. */
  tests?: boolean;
  measure: Phrase;
  observe: Phrase;
  results: Phrase;
  conclude: Phrase;
}

const details: Record<string, LessonSkillDetails> = {
  p1_1: {
    measure: { en: 'mass to 0.01 g, heating to constant mass', mn: 'масс 0.01 g хүртэл, тогтмол масс хүртэл халаах' },
    observe: { en: 'a table of masses, and the colour change', mn: 'массын хүснэгт, өнгөний өөрчлөлт' },
    results: { en: 'moles of water and of salt, and x', mn: 'ус ба давсны моль, x-ийг олох' },
    conclude: { en: 'compare x with 5 and evaluate the errors', mn: 'x-ийг 5-тай харьцуулж, алдааг үнэлэх' },
  },
  p2_1: {
    tests: true,
    measure: { en: 'melting, dissolving and conducting', mn: 'хайлах, уусах, цахилгаан дамжуулах' },
    observe: { en: 'the results for each substance in a table', mn: 'бодис бүрийн дүнг хүснэгтэд' },
    results: { en: 'compare the three tests', mn: 'гурван сорилын дүнг харьцуулах' },
    conclude: { en: 'name the bonding in each substance', mn: 'бодис бүрийн холбооны төрлийг тогтоох' },
  },
  p3_1: {
    measure: { en: 'volumes, and temperature to 0.5 °C', mn: 'эзлэхүүн, температур 0.5 °C хүртэл' },
    observe: { en: 'a temperature table with headings and units', mn: 'температурын хүснэгт гарчиг, нэгжтэй' },
    results: { en: 'q = mcΔT, moles and ΔH', mn: 'q = mcΔT, моль ба ΔH' },
    conclude: { en: 'evaluate the heat loss and suggest an improvement', mn: 'дулааны алдагдлыг үнэлж, сайжруулах арга санал болгох' },
  },
  p4_1: {
    measure: { en: 'burette to 0.05 cm³, concordant titres', mn: 'бюретк 0.05 cm³ хүртэл, тохирох титр' },
    observe: { en: 'a titration table, and the pale pink end point', mn: 'титрийн хүснэгт, төгсгөлийн цайвар ягаан өнгө' },
    results: { en: 'the 1 : 5 mole ratio and the Fe²⁺ concentration', mn: '1 : 5 моль харьцаа, Fe²⁺-ийн концентраци' },
    conclude: { en: 'evaluate the errors', mn: 'алдааг үнэлэх' },
  },
  p5_1: {
    tests: true,
    measure: { en: 'add equal volumes and keep a tube to compare with', mn: 'тэнцүү хэмжээгээр нэмж, харьцуулах хуруу шил үлдээх' },
    observe: { en: 'how the colour changes', mn: 'өнгө хэрхэн өөрчлөгдсөнийг' },
    results: { en: 'explain each change by Le Chatelier’s principle', mn: 'өөрчлөлт бүрийг Ле Шательегийн зарчмаар тайлбарлах' },
    conclude: { en: 'say which way the equilibrium moved', mn: 'тэнцвэр аль тийш шилжсэнийг тогтоох' },
  },
  p6_1: {
    measure: { en: 'volumes, and time with a stopwatch', mn: 'эзлэхүүн, хугацааг секундомероор' },
    observe: { en: 'a table of times with headings and units', mn: 'хугацааны хүснэгт гарчиг, нэгжтэй' },
    results: { en: '1/t and a graph', mn: '1/t, график' },
    conclude: { en: 'how concentration changes the rate', mn: 'концентраци хурдад хэрхэн нөлөөлөхийг' },
  },
  p7_1: {
    tests: true,
    measure: { en: 'add the reagent drop by drop, then in excess', mn: 'урвалжийг дусаагаар, дараа нь илүүдлээр нэмэх' },
    observe: { en: 'each precipitate’s colour, and whether it dissolves in excess', mn: 'тунадасны өнгө, илүүдэлд уусах эсэх' },
    results: { en: 'compare the observations with the table of ions', mn: 'ажиглалтыг ионы хүснэгттэй харьцуулах' },
    conclude: { en: 'identify the metal ions', mn: 'металлын ионыг тодорхойлох' },
  },
  p8_1: {
    tests: true,
    measure: { en: 'nitric acid, silver nitrate, then ammonia', mn: 'азотын хүчил, мөнгөний нитрат, дараа нь аммиак нэмэх' },
    observe: { en: 'each precipitate’s colour, and whether it dissolves in ammonia', mn: 'тунадасны өнгө, аммиакт уусах эсэх' },
    results: { en: 'the ionic equations of the precipitates', mn: 'тунадасны ионы тэгшитгэл бичих' },
    conclude: { en: 'identify the halide ions', mn: 'галогенид ионыг тодорхойлох' },
  },
  p9_1: {
    measure: { en: 'the water bath temperature and the time for a precipitate', mn: 'усан ванны температур, тунадас гарах хугацаа' },
    observe: { en: 'the times and precipitate colours in a table', mn: 'хугацаа, тунадасны өнгийг хүснэгтэд' },
    results: { en: 'compare the rates', mn: 'урвалын хурдыг харьцуулах' },
    conclude: { en: 'link the rates to the C–X bond enthalpy', mn: 'хурдыг C–X холбооны энтальпитэй холбох' },
  },
  p10_1: {
    tests: true,
    measure: { en: 'Tollens’, Fehling’s and acidified dichromate', mn: 'Толленс, Фелинг, хүчилжүүлсэн дихромат' },
    observe: { en: 'the silver mirror, precipitates and colour changes', mn: 'мөнгөн толь, тунадас, өнгөний өөрчлөлт' },
    results: { en: 'the equations of the reactions', mn: 'урвалын тэгшитгэл бичих' },
    conclude: { en: 'tell the alcohol, aldehyde and ketone apart', mn: 'спирт, альдегид, кетоныг ялгах' },
  },
  p11_1: {
    measure: { en: 'mass to 0.01 g and temperature to 0.5 °C', mn: 'масс 0.01 g, температур 0.5 °C хүртэл' },
    observe: { en: 'a temperature table with headings and units', mn: 'температурын хүснэгт гарчиг, нэгжтэй' },
    results: { en: 'q = mcΔT, ΔH₁, ΔH₂ and the Hess cycle', mn: 'q = mcΔT, ΔH₁, ΔH₂, Гессийн цикл' },
    conclude: { en: 'evaluate the heat loss', mn: 'дулааны алдагдлыг үнэлэх' },
  },
  p12_1: {
    measure: { en: 'the voltage to 0.01 V', mn: 'хүчдэлийг 0.01 V хүртэл' },
    observe: { en: 'a table of concentrations and voltages', mn: 'концентраци ба хүчдэлийн хүснэгт' },
    results: { en: 'E°cell and the Nernst equation', mn: 'E°cell ба Нернстийн тэгшитгэл' },
    conclude: { en: 'how concentration changes the voltage', mn: 'концентраци хүчдэлд хэрхэн нөлөөлөхийг' },
  },
  p13_1: {
    measure: { en: 'pH to 0.01 and burette to 0.05 cm³', mn: 'pH 0.01 хүртэл, бюретк 0.05 cm³ хүртэл' },
    observe: { en: 'a table of volume and pH', mn: 'эзлэхүүн ба pH-ийн хүснэгт' },
    results: { en: 'the pH curve, and pKa at half-neutralisation', mn: 'pH муруй, хагас саармагжилтын цэгээс pKa' },
    conclude: { en: 'find Ka and evaluate the errors', mn: 'Ka-г олж, алдааг үнэлэх' },
  },
  p14_1: {
    measure: { en: 'gas volume to 1 cm³, and time', mn: 'хийн эзлэхүүн 1 cm³ хүртэл, хугацаа' },
    observe: { en: 'a table of time and volume', mn: 'хугацаа ба эзлэхүүний хүснэгт' },
    results: { en: 'a graph, the rate constant k and t½', mn: 'график, хурдны тогтмол k, t½' },
    conclude: { en: 'find the order of reaction', mn: 'урвалын эрэмбийг тогтоох' },
  },
  p15_1: {
    tests: true,
    measure: { en: 'add each ligand a little at a time, then in excess', mn: 'лигандыг бага багаар, дараа нь илүүдлээр нэмэх' },
    observe: { en: 'the colour and precipitate changes', mn: 'өнгө, тунадасны өөрчлөлт' },
    results: { en: 'the ligand exchange equations', mn: 'лиганд солилцох тэгшитгэл бичих' },
    conclude: { en: 'explain why the colour changes', mn: 'өнгө яагаад өөрчлөгдсөнийг тайлбарлах' },
  },
  p16_1: {
    measure: { en: 'volumes, masses and the boiling range', mn: 'эзлэхүүн, масс, буцлах температур' },
    observe: { en: 'the layers, the smell and the distillation temperature', mn: 'давхарга, үнэр, нэрэх температур' },
    results: { en: 'the percentage yield', mn: 'гарцын хувь' },
    conclude: { en: 'evaluate the purity and the losses', mn: 'цэвэршилт, алдагдлыг үнэлэх' },
  },
  p17_1: {
    tests: true,
    measure: { en: 'the test for each functional group', mn: 'функциональ бүлэг бүрийн сорил' },
    observe: { en: 'the gases, colours and precipitates', mn: 'хий, өнгө, тунадасыг тодорхой' },
    results: { en: 'the equations of the reactions', mn: 'урвалын тэгшитгэл бичих' },
    conclude: { en: 'identify the functional groups', mn: 'функциональ бүлгийг тодорхойлох' },
  },
};

/** A practical lesson's five skills, in the order of the experiment. */
export const lessonSkillsFor = (practicalId: string): ExamSkill[] => {
  const d = details[practicalId];
  if (!d)
    return [
      { id: 'aim', ...skillHeads.aim },
      { id: 'measure', en: 'Measure precisely', mn: 'Хэмжилтийг нарийвчлалтай хийх' },
      { id: 'observe', ...skillHeads.observe },
      { id: 'results', en: 'Work out the results', mn: 'Үр дүнг тооцоолж боловсруулах' },
      { id: 'conclude', en: 'Draw a conclusion from the results', mn: 'Үр дүнгээс дүгнэлт гаргах' },
    ];
  return [
    { id: 'aim', ...skillHeads.aim },
    { id: 'measure', ...skillLine(d.tests ? skillHeads.test : skillHeads.measure, d.measure) },
    { id: 'observe', ...skillLine(skillHeads.observe, d.observe) },
    { id: 'results', ...skillLine(skillHeads.results, d.results) },
    { id: 'conclude', ...skillLine(skillHeads.conclude, d.conclude) },
  ];
};
