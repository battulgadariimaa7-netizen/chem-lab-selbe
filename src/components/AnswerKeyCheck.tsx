import React from 'react';
import { ClipboardCheck, RotateCcw } from 'lucide-react';
import type { Language } from '../types/chemistry';
import type { LessonKey } from '../data/answerKey';
import type { PointCheck } from '../data/keyMatch';

// A student's Enrichment worksheet report beside the answer key: each check question with the student's answer,
// the marking points to tick, and the model answer. Shown in Student Reports to signed-in staff only.

interface AnswerKeyCheckProps {
  language: Language;
  lessonKey: LessonKey;
  /** The student's answer to each question, '' when unanswered. */
  answers: string[];
  /** The marking suggested from the key words. */
  suggestions: PointCheck[][];
  isTicked: (question: number, point: number) => boolean;
  onToggle: (question: number, point: number) => void;
  /** The teacher's ticks differ from the suggestion. */
  edited: boolean;
  onReset: () => void;
}

export const AnswerKeyCheck: React.FC<AnswerKeyCheckProps> = ({ language, lessonKey, answers, suggestions, isTicked, onToggle, edited, onReset }) => {
  const en = language === 'en';
  const marks = lessonKey.answers.map((item, q) => ({ got: item.points.filter((_, p) => isTicked(q, p)).length, max: item.points.length }));
  const got = marks.reduce((sum, m) => sum + m.got, 0);
  const max = marks.reduce((sum, m) => sum + m.max, 0);

  return (
    <section aria-labelledby="key-check-title" className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/40 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h5 id="key-check-title" className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-emerald-700" />
            {en ? 'Check against the answer key' : 'Хариултын түлхүүртэй тулгах'}
          </h5>
          <p className="text-[11px] text-slate-600 mt-0.5 max-w-xl leading-relaxed">
            {en
              ? 'A marking point is ticked when its key words are found in the student’s answer. This is only a suggestion: read each answer, then tick or untick the points yourself.'
              : 'Сурагчийн хариултаас түлхүүр үг нь олдсон санааг автоматаар чагталсан. Энэ бол зөвхөн санал: хариулт бүрийг уншаад санааг өөрөө чагтлах эсвэл болиулна уу.'}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-white border border-emerald-300 text-sm font-bold text-emerald-800 tabular-nums">
          {got} / {max}
        </span>
      </div>

      <ol className="space-y-3">
        {lessonKey.answers.map((item, q) => (
          <li key={q} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                {q + 1}. {item.question}
              </p>
              <span className={`shrink-0 text-xs font-bold tabular-nums ${marks[q].got === marks[q].max ? 'text-emerald-700' : 'text-slate-700'}`}>
                {marks[q].got} / {marks[q].max}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <h6 className="text-[10px] font-bold uppercase text-slate-500 mb-1">{en ? 'Student’s answer' : 'Сурагчийн хариулт'}</h6>
                {answers[q] ? (
                  <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 border border-slate-100 rounded p-2">{answers[q]}</p>
                ) : (
                  <p className="text-xs italic text-slate-400">{en ? 'Not answered' : 'Хариулаагүй'}</p>
                )}
              </div>
              <div>
                <h6 className="text-[10px] font-bold uppercase text-slate-500 mb-1">{en ? 'Marking points (1 mark each)' : 'Үнэлгээний санаа (тус бүр 1 оноо)'}</h6>
                <ul className="space-y-1.5">
                  {item.points.map((point, p) => {
                    const suggestion = suggestions[q]?.[p];
                    return (
                      <li key={p}>
                        <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
                          <input type="checkbox" className="mt-0.5 accent-emerald-700" checked={isTicked(q, p)} onChange={() => onToggle(q, p)} />
                          <span className="leading-relaxed">
                            {point}
                            <span className={`block text-[10px] ${suggestion?.met ? 'text-emerald-700' : 'text-slate-400'}`}>
                              {suggestion?.found.length
                                ? `${en ? 'Key words found' : 'Олдсон түлхүүр үг'}: ${suggestion.found.join(', ')}`
                                : en ? 'No key words found' : 'Түлхүүр үг олдсонгүй'}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <details className="mt-2">
                  <summary className="cursor-pointer select-none text-[11px] font-semibold text-emerald-800">{en ? 'Model answer' : 'Жишиг хариулт'}</summary>
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed">{item.answer}</p>
                  {!!item.working?.length && (
                    <pre className="mt-1 text-[11px] font-mono whitespace-pre-wrap bg-slate-50 border border-slate-100 rounded p-2 text-slate-800">{item.working.join('\n')}</pre>
                  )}
                </details>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {edited && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{en ? 'Back to the suggested ticks' : 'Автомат санал руу буцаах'}</span>
        </button>
      )}
    </section>
  );
};
