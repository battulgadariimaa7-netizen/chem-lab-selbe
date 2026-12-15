import React from 'react';
import { Language } from '../types/chemistry';
import { ExamSkill, SkillProgress, SkillRating, ratingLabels } from '../exams/examSkills';
import { FlaskConical, ListChecks, Send, Star, X } from 'lucide-react';

// The five skills of an Exam Practice task or a practical lesson, numbered in the order of the experiment: a checklist the student reads
// and ticks before the experiment, and the same list rated by the student after it.

const Step: React.FC<{ n: number }> = ({ n }) => (
  <span aria-hidden="true" className="w-6 h-6 shrink-0 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">{n}</span>
);

interface SkillsIntroProps {
  language: Language;
  paperLabel: string;
  skills: ExamSkill[];
  progress: SkillProgress;
  onRead: (id: string, read: boolean) => void;
  onStart: () => void;
}

/** Before the experiment: the skills it teaches, each ticked once read. */
export const SkillsIntro: React.FC<SkillsIntroProps> = ({ language, paperLabel, skills, progress, onRead, onStart }) => {
  const en = language === 'en';
  const all = skills;
  const read = all.filter((s) => progress.read.includes(s.id)).length;
  const done = read === all.length;
  return (
    <div className="max-w-3xl mx-auto w-full p-3 sm:p-6">
      <section aria-labelledby="skills-intro-title" className="p-4 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <span className="p-2 rounded-xl bg-cyan-100 text-cyan-800 shrink-0"><ListChecks className="w-5 h-5" /></span>
          <div className="min-w-0">
            <h2 id="skills-intro-title" className="text-base sm:text-lg font-bold text-slate-900">
              {en ? 'In this experiment I will learn to…' : 'Энэ туршилтаар би дараах чадварыг эзэмшинэ'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{paperLabel}</p>
            <p className="text-xs text-slate-600 mt-1.5">
              {en
                ? 'Read each skill and tick it before you start. When the experiment is over, you rate yourself on the same list, and your rating goes to the teacher with your report.'
                : 'Эхлэхийн өмнө чадвар бүрийг уншаад тэмдэглэнэ үү. Туршилт дууссаны дараа энэ жагсаалтаар өөрийгөө дүгнэх ба таны үнэлгээ тайлантай чинь хамт багшид очно.'}
            </p>
          </div>
        </div>

        <ol className="space-y-1.5">
          {skills.map((s, i) => {
            const checked = progress.read.includes(s.id);
            return (
              <li key={s.id}>
                <label
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                    checked ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <input type="checkbox" checked={checked} onChange={(e) => onRead(s.id, e.target.checked)} className="w-4 h-4 accent-emerald-700 shrink-0" />
                  <Step n={i + 1} />
                  <span>{s[language]}</span>
                </label>
              </li>
            );
          })}
        </ol>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-600">
            {done
              ? (en ? 'You have read every skill.' : 'Бүх чадварыг уншлаа.')
              : (en ? `Tick every skill to start (${read}/${all.length}).` : `Эхлэхийн тулд бүх чадварыг тэмдэглэнэ (${read}/${all.length}).`)}
          </span>
          <button
            type="button"
            onClick={onStart}
            disabled={!done}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>{en ? 'Start the experiment' : 'Туршилтаа эхлэх'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};

interface SkillsRatingProps {
  language: Language;
  paperLabel: string;
  skills: ExamSkill[];
  ratings: Record<string, SkillRating>;
  onRate: (id: string, rating: SkillRating) => void;
  onClose: () => void;
  /** When the rating was opened on the way to sending the report: going on sends it. */
  onSubmit?: () => void;
  /** The words of the button that goes on, when they are not «Go on to send it to the teacher». */
  submitLabel?: { en: string; mn: string };
}

const ratingTone: Record<SkillRating, string> = {
  yes: 'bg-emerald-600 border-emerald-600 text-white',
  partly: 'bg-amber-500 border-amber-500 text-white',
  no: 'bg-rose-600 border-rose-600 text-white',
};

/** After the experiment: the student rates each skill. Shown in a dialog. */
export const SkillsRating: React.FC<SkillsRatingProps> = ({ language, paperLabel, skills, ratings, onRate, onClose, onSubmit, submitLabel }) => {
  const en = language === 'en';
  const all = skills;
  const rated = all.filter((s) => ratings[s.id]).length;
  const done = rated === all.length;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skills-rating-title"
      onClick={(event) => event.stopPropagation()}
      className="relative w-full max-w-2xl my-4 sm:my-8 mx-2 rounded-2xl bg-white shadow-2xl p-4 sm:p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0"><Star className="w-5 h-5" /></span>
          <div className="min-w-0">
            <h2 id="skills-rating-title" className="text-base sm:text-lg font-bold text-slate-900">{en ? 'Rate your skills' : 'Чадвараа дүгнэх'}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{paperLabel}</p>
            <p className="text-xs text-slate-600 mt-1.5">
              {en
                ? 'Now that the experiment is over, say honestly how well you can do each skill. Your teacher sees this rating with your report.'
                : 'Туршилт дууссан тул чадвар бүрийг хэр эзэмшсэнээ үнэнээр нь үнэлнэ үү. Энэ үнэлгээг багш таны тайлантай хамт харна.'}
            </p>
          </div>
        </div>
        <button type="button" autoFocus onClick={onClose} aria-label={en ? 'Close' : 'Хаах'} className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors shrink-0">
          <X className="w-5 h-5" />
        </button>
      </div>

      <ol className="space-y-2">
        {skills.map((s, i) => (
          <li key={s.id}>
            <fieldset className="p-2.5 rounded-lg border border-slate-200 space-y-2">
              <legend className="sr-only">{`${i + 1}. ${s[language]}`}</legend>
              <p className="flex items-center gap-2.5 text-sm text-slate-800" aria-hidden="true"><Step n={i + 1} /><span>{s[language]}</span></p>
              <div className="flex flex-wrap gap-1.5 pl-8">
                {(Object.keys(ratingLabels) as SkillRating[]).map((r) => {
                  const chosen = ratings[s.id] === r;
                  return (
                    <label
                      key={r}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-cyan-500 ${
                        chosen ? ratingTone[r] : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input type="radio" name={`skill-${s.id}`} checked={chosen} onChange={() => onRate(s.id, r)} className="sr-only" />
                      <span aria-hidden="true">{ratingLabels[r].mark}</span>
                      <span>{ratingLabels[r][language]}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-600">
          {done ? (en ? 'Every skill is rated.' : 'Бүх чадварыг үнэллээ.') : en ? `${rated} of ${all.length} rated.` : `${all.length}-аас ${rated}-ийг үнэлсэн.`}
        </span>
        {onSubmit ? (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!done}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitLabel ? submitLabel[language] : en ? 'Go on to send it to the teacher' : 'Үргэлжлүүлж багшид илгээх'}</span>
          </button>
        ) : (
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors">
            {en ? 'Done' : 'Болсон'}
          </button>
        )}
      </div>
    </div>
  );
};
