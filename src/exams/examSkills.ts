// The skills a student learns in an Exam Practice task. They are shown as a checklist before the experiment
// and rated by the student after it; the ratings go to the teacher with the report. Each paper's list is made
// from the topics of its questions (examTopics.ts), so a new paper gets its list as soon as its topics are set.
import { Language } from '../types/chemistry';
import { TopicKey, topicsOf } from './examTopics';

export interface ExamSkill {
  id: string;
  en: string;
  mn: string;
}

const skill = (id: string, en: string, mn: string): ExamSkill => ({ id, en, mn });

const SAFETY = skill('safety', 'Work safely: lab coat and goggles on, following the lab safety rules', 'Халаад, нүдний шилтэй, аюулгүй ажиллагааны дүрмийг мөрдөж ажиллах');
const RECORD = skill('record', 'Record results in a table with headings and units (e.g. temperature / °C), to the right precision', 'Үр дүнг хүснэгтэд гарчиг, нэгжтэй (жишээ нь temperature / °C), зөв нарийвчлалтай бичих');
const ERROR = skill('error', 'Work out a percentage error and say how the method could be improved', 'Хувийн алдааг тооцож, аргачлалыг хэрхэн сайжруулахыг санал болгох');

const BURETTE = skill('burette', 'Fill and read a burette to 0.05 cm³ and use a pipette correctly', 'Бюреткийг дүүргэж 0.05 cm³ хүртэл унших, пипеткийг зөв хэрэглэх');
const CONCORDANT = skill('concordant', 'Repeat the titration until two titres agree within 0.10 cm³, and average them', 'Хоёр титр 0.10 cm³ дотор тохиртол давтаж, дунджийг авах');
const THERMOMETER = skill('thermometer', 'Read a thermometer to 0.5 °C', 'Термометрийг 0.5 °C хүртэл унших');
const WEIGH = skill('weigh', 'Weigh to 0.01 g and work out a change in mass', 'Жинлүүрээр 0.01 g хүртэл жинлэж, массын өөрчлөлтийг тооцох');

const byTopic: Record<TopicKey, ExamSkill[]> = {
  acidbase: [
    BURETTE,
    CONCORDANT,
    skill('indicator', 'See the colour change of the indicator at the end point', 'Төгсгөлийн цэгт индикаторын өнгөний өөрчлөлтийг таних'),
    skill('titrecalc', 'Work out moles and concentration from a titre', 'Титрээс моль, концентрацийг тооцоолох'),
  ],
  redox: [
    BURETTE,
    CONCORDANT,
    skill('redoxend', 'See the end point of a KMnO₄ or iodine–thiosulfate titration by its colour', 'KMnO₄ эсвэл иод–тиосульфатын титрлэлтийн төгсгөлийн цэгийг өнгөөр нь таних'),
    skill('redoxcalc', 'Use the mole ratio of a redox equation in a calculation', 'Исэлдэн ангижрах урвалын моль харьцааг тооцоонд ашиглах'),
  ],
  thermometric: [
    THERMOMETER,
    skill('thermotitr', 'Record the highest temperature after each addition and find the end point where two lines cross', 'Нэмэлт бүрийн дараах хамгийн их температурыг бичиж, хоёр шулууны огтлолцлоос эквивалент цэгийг олох'),
  ],
  enthalpy: [
    THERMOMETER,
    skill('deltat', 'Find the temperature change ΔT from the readings', 'Заалтаас температурын өөрчлөлт ΔT-г олох'),
    skill('enthalpycalc', 'Calculate q = m × c × ΔT and ΔH with its sign', 'q = m × c × ΔT ба ΔH-ийг тэмдэгтэй нь тооцоолох'),
    skill('heatloss', 'Explain heat loss as a source of error and suggest how to reduce it', 'Дулааны алдагдлыг алдааны эх үүсвэр гэж тайлбарлаж, багасгах арга санал болгох'),
  ],
  rate: [
    skill('timing', 'Time a reaction with a stopwatch and express the rate as 1/t', 'Урвалын хугацааг секундомероор хэмжиж, хурдыг 1/t-ээр илэрхийлэх'),
    skill('ratefactor', 'Conclude from the results how concentration or temperature changes the rate', 'Концентраци эсвэл температур хурдад хэрхэн нөлөөлөхийг үр дүнгээс дүгнэх'),
  ],
  gas: [
    skill('gascollect', 'Collect a gas over water in a measuring cylinder and read its volume to 1 cm³', 'Хийг усан дор хэмжээст цилиндрт цуглуулж, эзлэхүүнийг 1 cm³ хүртэл унших'),
    skill('gascalc', 'Work out the moles of a gas from its volume (24.0 dm³ mol⁻¹)', 'Хийн эзлэхүүнээс моль тооцоолох (24.0 dm³ mol⁻¹)'),
  ],
  mass: [
    WEIGH,
    skill('constantmass', 'Heat to constant mass to make sure the reaction is complete', 'Тогтмол масс хүртэл халааж, урвал бүрэн явагдсаныг шалгах'),
  ],
  water: [
    WEIGH,
    skill('findx', 'Find x in a hydrated salt from the mole ratio of salt to water', 'Давс ба усны моль харьцаагаар талстын усны x-ийг олох'),
  ],
  standard: [
    skill('standard', 'Make up a standard solution in a volumetric flask and dilute it (c₁V₁ = c₂V₂)', 'Хэмжээст колбонд стандарт уусмал бэлтгэж, шингэлэх (c₁V₁ = c₂V₂)'),
  ],
  graph: [
    skill('axes', 'Draw a graph with labelled axes, units and a good scale', 'Тэнхлэгийг нэр, нэгжтэй, хуваарийг зөв сонгож график зурах'),
    skill('bestfit', 'Draw a line of best fit and read a value or gradient from it', 'Хамгийн тохирох шугам татаж, түүнээс утга эсвэл налууг унших'),
  ],
  qa: [
    skill('qatests', 'Carry out tests for ions and record precipitates, colours and gases in the right words', 'Ионы сорилыг хийж, тунадас, өнгө, хийг зөв нэр томьёогоор бичих'),
    skill('qaconclude', 'Identify the cations and anions from the observations', 'Ажиглалтаас катион, анионыг тодорхойлох'),
  ],
  organic: [
    skill('organic', 'Identify a functional group from tests in a test tube', 'Хуруу шилэнд хийсэн сорилоор функциональ бүлгийг таних'),
  ],
  planning: [
    skill('planning', 'Plan a sequence of tests that tells unknown substances apart', 'Үл мэдэгдэх бодисуудыг ялгах сорилын дарааллыг төлөвлөх'),
  ],
};

/** Topics with measurements, where a percentage error belongs. */
const measured: TopicKey[] = ['acidbase', 'redox', 'thermometric', 'enthalpy', 'rate', 'gas', 'mass', 'water', 'standard'];

export interface SkillGroup {
  /** The question the skills belong to, or null for the skills of the whole task. */
  question: number | null;
  skills: ExamSkill[];
}

/** A paper's skills: those of the whole task first, then each question's new ones. A skill is listed once. */
export const skillsFor = (paperId: string): SkillGroup[] => {
  const questions = topicsOf(paperId);
  const common = [SAFETY, RECORD, ...(questions.flat().some((t) => measured.includes(t)) ? [ERROR] : [])];
  const listed = new Set(common.map((s) => s.id));
  const groups: SkillGroup[] = [{ question: null, skills: common }];
  questions.forEach((keys, i) => {
    const fresh = keys.flatMap((key) => byTopic[key]).filter((s) => !listed.has(s.id) && listed.add(s.id));
    if (fresh.length) groups.push({ question: i + 1, skills: fresh });
  });
  return groups;
};

export type SkillRating = 'yes' | 'partly' | 'no';

export const ratingLabels: Record<SkillRating, { en: string; mn: string; mark: string }> = {
  yes: { en: 'I can do it', mn: 'Чадсан', mark: '✓' },
  partly: { en: 'Not fully yet', mn: 'Дутуу', mark: '△' },
  no: { en: 'Not yet', mn: 'Чадаагүй', mark: '✗' },
};

/** What a student has done with a paper's skills in this browser session. */
export interface SkillProgress {
  /** The skills ticked as read before the experiment. */
  read: string[];
  /** The experiment was started after reading them. */
  started: boolean;
  ratings: Record<string, SkillRating>;
}

export const blankProgress = (): SkillProgress => ({ read: [], started: false, ratings: {} });

/** The student's own ratings as text for the report, or an empty string when nothing was rated. */
export const skillReport = (paperId: string, ratings: Record<string, SkillRating>, language: Language) => {
  const en = language === 'en';
  const skills = skillsFor(paperId).flatMap((g) => g.skills);
  const rated = skills.filter((s) => ratings[s.id]);
  if (!rated.length) return '';
  const count = (r: SkillRating) => rated.filter((s) => ratings[s.id] === r).length;
  const lines = skills.map((s) => {
    const r = ratings[s.id];
    return r ? `${ratingLabels[r].mark} ${ratingLabels[r][language]}: ${s[language]}` : `– ${en ? 'Not rated' : 'Үнэлээгүй'}: ${s[language]}`;
  });
  const summary = en
    ? `${count('yes')} can do, ${count('partly')} not fully yet, ${count('no')} not yet (of ${skills.length})`
    : `${skills.length}-аас ${count('yes')} чадсан, ${count('partly')} дутуу, ${count('no')} чадаагүй`;
  return [en ? 'The student’s own rating of the skills, after the experiment' : 'Туршилтын дараах чадварын өөрийн үнэлгээ', ...lines, summary].join('\n');
};
