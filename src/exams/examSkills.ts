// The five skills a student learns in an Exam Practice task, in the order the experiment goes: the aim, measuring,
// the observations, working out the results and the conclusion. The practical lessons use the same five
// (data/lessonSkills.ts). They are shown as a checklist before the
// experiment and rated by the student after it; the ratings go to the teacher with the report. Each paper's
// wording comes from the topics of its questions (examTopics.ts), so a new paper gets its list once its topics are set.
import { Language } from '../types/chemistry';
import { TopicKey, topicsOf } from './examTopics';

export interface ExamSkill {
  id: 'aim' | 'measure' | 'observe' | 'results' | 'conclude';
  en: string;
  mn: string;
}

export type Phrase = { en: string; mn: string };

/** The first words of each of the five skills; a skill adds its details after a colon. */
export const skillHeads = {
  aim: { en: 'Understand the aim and do the experiment to it', mn: 'Зорилгоо ойлгож, туршилтыг зорилгын дагуу хийх' },
  measure: { en: 'Measure precisely', mn: 'Нарийвчлалтай хэмжих' },
  test: { en: 'Do the tests correctly', mn: 'Сорилыг зөв хийх' },
  observe: { en: 'Write the observations fully and clearly', mn: 'Ажиглалтын хэсгийг бүрэн, тодорхой бичих' },
  results: { en: 'Work out the results', mn: 'Үр дүнг боловсруулах' },
  conclude: { en: 'Conclude', mn: 'Дүгнэлт гаргах' },
};

/** A skill line: its head, then its details after a colon. */
export const skillLine = (head: Phrase, detail: Phrase): Phrase => ({ en: `${head.en}: ${detail.en}`, mn: `${head.mn}: ${detail.mn}` });

/** What is measured, and how precisely, in each kind of experiment. */
const measuring: Partial<Record<TopicKey, Phrase>> = {
  acidbase: { en: 'burette to 0.05 cm³', mn: 'бюретк 0.05 cm³ хүртэл' },
  redox: { en: 'burette to 0.05 cm³', mn: 'бюретк 0.05 cm³ хүртэл' },
  thermometric: { en: 'temperature to 0.5 °C', mn: 'температур 0.5 °C хүртэл' },
  enthalpy: { en: 'temperature to 0.5 °C', mn: 'температур 0.5 °C хүртэл' },
  mass: { en: 'mass to 0.01 g', mn: 'масс 0.01 g хүртэл' },
  water: { en: 'mass to 0.01 g', mn: 'масс 0.01 g хүртэл' },
  gas: { en: 'gas volume to 1 cm³', mn: 'хийн эзлэхүүн 1 cm³ хүртэл' },
  rate: { en: 'time with a stopwatch', mn: 'хугацаа секундомероор' },
};

/** What is worked out from the results. */
const working: Partial<Record<TopicKey, Phrase>> = {
  acidbase: { en: 'concentration from the titre', mn: 'титрээс концентраци' },
  redox: { en: 'moles from the mole ratio', mn: 'моль харьцаагаар тооцоо' },
  thermometric: { en: 'the end point from a graph', mn: 'графикаас эквивалент цэг' },
  enthalpy: { en: 'q = mcΔT and ΔH', mn: 'q = mcΔT ба ΔH' },
  rate: { en: 'the rate (1/t)', mn: 'хурд (1/t)' },
  gas: { en: 'moles of gas', mn: 'хийн моль' },
  mass: { en: 'moles from the change in mass', mn: 'массын өөрчлөлтөөс моль' },
  water: { en: 'x in the hydrated salt', mn: 'талстын усны x' },
  standard: { en: 'dilution (c₁V₁ = c₂V₂)', mn: 'шингэлэлт (c₁V₁ = c₂V₂)' },
  graph: { en: 'a graph', mn: 'график' },
};

/** What is concluded at the end. */
const concluding: Partial<Record<TopicKey, Phrase>> = {
  qa: { en: 'identify the ions', mn: 'ионыг тодорхойлох' },
  organic: { en: 'name the functional group', mn: 'функциональ бүлгийг таних' },
  planning: { en: 'plan the tests', mn: 'сорил төлөвлөх' },
};

const QUANTITATIVE: TopicKey[] = ['acidbase', 'redox', 'thermometric', 'enthalpy', 'rate', 'gas', 'mass', 'water', 'standard'];
const TESTS: TopicKey[] = ['qa', 'organic'];
/** At most this many details after a skill's colon, so each line stays short. */
const MOST = 3;

/** The phrases of a paper's topics, in question order, each said once. */
const phrasesOf = (keys: TopicKey[], table: Partial<Record<TopicKey, Phrase>>) => {
  const out: Phrase[] = [];
  for (const key of keys) {
    const phrase = table[key];
    if (phrase && !out.some((p) => p.en === phrase.en)) out.push(phrase);
  }
  return out;
};

const withDetails = (head: Phrase, details: Phrase[], fallback: Phrase): Phrase => {
  const shown = details.slice(0, MOST);
  return shown.length
    ? { en: `${head.en}: ${shown.map((d) => d.en).join(', ')}`, mn: `${head.mn}: ${shown.map((d) => d.mn).join(', ')}` }
    : fallback;
};

/** A paper's five skills, in the order of the experiment. */
export const skillsFor = (paperId: string): ExamSkill[] => {
  let keys = topicsOf(paperId).flat();
  // The end point of a thermometric titration is read from its graph, so the graph is not said twice.
  if (keys.includes('thermometric')) keys = keys.filter((k) => k !== 'graph');
  const quantitative = keys.some((k) => QUANTITATIVE.includes(k));
  const tests = keys.some((k) => TESTS.includes(k));

  const conclusions: Phrase[] = [];
  if (quantitative)
    conclusions.push(keys.includes('enthalpy') ? { en: 'evaluate the heat loss', mn: 'дулааны алдагдлыг үнэлэх' } : { en: 'evaluate the errors', mn: 'алдааг үнэлэх' });
  conclusions.push(...phrasesOf(keys, concluding));

  return [
    { id: 'aim', ...skillHeads.aim },
    { id: 'measure', ...withDetails(skillHeads.measure, phrasesOf(keys, measuring), { en: 'Measure precisely', mn: 'Хэмжилтийг нарийвчлалтай хийх' }) },
    {
      id: 'observe',
      ...skillLine(
        skillHeads.observe,
        tests
          ? { en: 'a table with units, and the colours, precipitates and gases', mn: 'хүснэгтэд нэгжтэй, сорилын өнгө, тунадас, хий' }
          : { en: 'a table with headings and units', mn: 'хүснэгтэд гарчиг, нэгжтэй' },
      ),
    },
    { id: 'results', ...withDetails(skillHeads.results, phrasesOf(keys, working), { en: 'Work out the results', mn: 'Үр дүнг тооцоолж боловсруулах' }) },
    { id: 'conclude', ...withDetails(skillHeads.conclude, conclusions, { en: 'Draw a conclusion from the results', mn: 'Үр дүнгээс дүгнэлт гаргах' }) },
  ];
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
export const skillReport = (skills: ExamSkill[], ratings: Record<string, SkillRating>, language: Language) => {
  const en = language === 'en';
  const rated = skills.filter((s) => ratings[s.id]);
  if (!rated.length) return '';
  const count = (r: SkillRating) => rated.filter((s) => ratings[s.id] === r).length;
  const lines = skills.map((s, i) => {
    const r = ratings[s.id];
    return `${i + 1}. ${r ? `${ratingLabels[r].mark} ${ratingLabels[r][language]}` : `– ${en ? 'Not rated' : 'Үнэлээгүй'}`}: ${s[language]}`;
  });
  const summary = en
    ? `${count('yes')} can do, ${count('partly')} not fully yet, ${count('no')} not yet (of ${skills.length})`
    : `${skills.length}-аас ${count('yes')} чадсан, ${count('partly')} дутуу, ${count('no')} чадаагүй`;
  return [en ? 'The student’s own rating of the skills, after the experiment' : 'Туршилтын дараах чадварын өөрийн үнэлгээ', ...lines, summary].join('\n');
};
