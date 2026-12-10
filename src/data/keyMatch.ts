import type { LabNotebookEntry } from '../types/chemistry';
import type { KeyAnswer } from './answerKey';

// Checks a student's Enrichment worksheet report against the answer key. Each marking point of the key has a few key
// words (`match`); a point is suggested as met when enough of them are in the student's answer. The suggestion is
// only a start: the teacher ticks or unticks every point before the grade is saved. The ticks are kept with the
// grade, in the report's skill scores as "key:q1:0" = 1 or 0, so a reopened report shows the teacher's own marking.

/** The worksheet a report came from, for reports sent from Enrichment Lessons. */
export const enrichmentLessonOf = (entry: Pick<LabNotebookEntry, 'practicalId'>) =>
  entry.practicalId?.startsWith('enrichment:') ? entry.practicalId.slice('enrichment:'.length) : null;

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// Students often type formulas with Cyrillic letters that look Latin (СО₂, рН, Н⁺). Both the answer and the key words
// go through the same mapping, so the Mongolian words still match each other.
const LOOKALIKE: Record<string, string> = { а: 'a', в: 'b', е: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x' };

/** Text in one comparable form: lower case, plain digits and signs, decimal points, no spaces. */
export const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[₀-₉]/g, (d) => String(SUBSCRIPT.indexOf(d)))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => String(SUPERSCRIPT.indexOf(d)))
    .replace(/⁺/g, '+')
    .replace(/[⁻−–—]/g, '-')
    .replace(/[×·∙⋅]/g, '*')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[авекмнорстух]/g, (c) => LOOKALIKE[c])
    .replace(/\s+/g, '');

const lettersOf = (text: string) => normalize(text).replace(/[^\p{L}]/gu, '');

/**
 * The student's answer to each question, read from the report. Worksheets write the check questions into
 * «Evaluation» as «Шалгах асуултууд», then «1. question» and the answer under it, and «Аюулгүй ажиллагаа» after the last.
 * An unanswered or missing question gives ''.
 */
export const studentAnswers = (evaluations: string, questions: string[]): string[] => {
  const lines = evaluations.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((line) => line.trim() === 'Шалгах асуултууд');
  let end = lines.length;
  for (let i = lines.length - 1; i > start; i -= 1) {
    if (lines[i].trim() === 'Аюулгүй ажиллагаа') {
      end = i;
      break;
    }
  }
  const body = lines.slice(start + 1, end);
  // A question's own line starts with its number and its words, so an answer that is itself a numbered list is not
  // taken for the next question.
  const heads: number[] = [];
  let from = 0;
  questions.forEach((question, i) => {
    const wanted = lettersOf(question).slice(0, 24);
    let at = -1;
    for (let j = from; j < body.length; j += 1) {
      const head = body[j].match(/^\s*(\d+)\.\s*(.*)$/);
      if (head && Number(head[1]) === i + 1 && lettersOf(head[2]).startsWith(wanted)) {
        at = j;
        break;
      }
    }
    heads.push(at);
    if (at >= 0) from = at + 1;
  });
  return heads.map((head, i) => {
    if (head < 0) return '';
    const next = heads.slice(i + 1).find((h) => h >= 0) ?? body.length;
    const text = body.slice(head + 1, next).join('\n').trim();
    return text === '—' ? '' : text;
  });
};

export interface PointCheck {
  /** Enough key words were found to suggest the point is met. */
  met: boolean;
  /** The key words that were found, as written in the key. */
  found: string[];
}

/**
 * Whether an answer seems to contain a marking point: at least 60 % of its key ideas (rounded up) must be found.
 * An idea that the question itself already says is left out, so copying the question earns nothing.
 */
export const checkPoint = (answer: string, ideas: string[] | undefined, question = ''): PointCheck => {
  const asked = normalize(question);
  const words = (idea: string) => idea.split('|').filter(Boolean);
  const own = (ideas ?? []).filter((idea) => !words(idea).some((word) => asked.includes(normalize(word))));
  if (!answer || !own.length) return { met: false, found: [] };
  const text = normalize(answer);
  const found = own
    .map((idea) => words(idea).find((word) => text.includes(normalize(word))))
    .filter((word): word is string => !!word);
  return { met: found.length >= Math.ceil(own.length * 0.6), found };
};

/** The suggested marking of every point of every question. */
export const suggestMarks = (answers: string[], key: KeyAnswer[]): PointCheck[][] =>
  key.map((item, q) => item.points.map((_, p) => checkPoint(answers[q] ?? '', item.match?.[p], item.question)));

export const tickId = (question: number, point: number) => `key:q${question + 1}:${point}`;
export const hasKeyTicks = (scores: Record<string, number> | undefined) => Object.keys(scores ?? {}).some((id) => id.startsWith('key:'));
/** The skill scores without any answer-key ticks. */
export const withoutKeyTicks = (scores: Record<string, number> | undefined) =>
  Object.fromEntries(Object.entries(scores ?? {}).filter(([id]) => !id.startsWith('key:')));

/** Marks per question from the ticks kept in a report, so they can be shown without the answer key itself. */
export const keyMarks = (scores: Record<string, number> | undefined) => {
  const perQuestion: { got: number; max: number }[] = [];
  for (const [id, value] of Object.entries(scores ?? {})) {
    const tick = id.match(/^key:q(\d+):\d+$/);
    if (!tick) continue;
    const q = Number(tick[1]) - 1;
    perQuestion[q] ??= { got: 0, max: 0 };
    perQuestion[q].max += 1;
    if (value > 0) perQuestion[q].got += 1;
  }
  const marks = Array.from(perQuestion, (m) => m ?? { got: 0, max: 0 });
  return { perQuestion: marks, got: marks.reduce((s, m) => s + m.got, 0), max: marks.reduce((s, m) => s + m.max, 0) };
};
