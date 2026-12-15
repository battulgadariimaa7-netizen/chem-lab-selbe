import React, { useState } from 'react';
import { Language } from '../types/chemistry';
import { safetySlides } from '../exams/examSafety';
import { SlideViewer } from './SlideViewer';
import { BookOpen, FlaskConical, ListChecks, LockOpen, ShieldCheck, Star } from 'lucide-react';

// Exam Practice opens on the school's lab safety slides. A student reads them one by one, and the task opens
// once every slide has been seen. With `review`, only the slides are shown, to read again.

interface ExamSafetyGateProps {
  language: Language;
  /** Called when the student goes on to the task after reading every slide. */
  onPassed?: () => void;
  /** Only the slides, without the steps. */
  review?: boolean;
}

export const ExamSafetyGate: React.FC<ExamSafetyGateProps> = ({ language, onPassed, review = false }) => {
  const en = language === 'en';
  const total = safetySlides.length;
  const [slide, setSlide] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));

  const goTo = (index: number) => {
    setSlide(index);
    setSeen((prev) => new Set(prev).add(index));
  };
  const allSeen = seen.size === total;

  const stepClass = (active: boolean, done: boolean) =>
    `flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-semibold border ${
      done ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : active ? 'bg-cyan-50 border-cyan-300 text-cyan-900' : 'bg-white border-slate-200 text-slate-500'
    }`;

  return (
    <div className="max-w-4xl mx-auto w-full p-3 sm:p-6 space-y-4">
      {!review && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-start gap-3">
            <span className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0"><ShieldCheck className="w-5 h-5" /></span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">{en ? 'Lab Safety Before the Task' : 'Даалгаврын өмнөх аюулгүй ажиллагаа'}</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {en
                  ? 'Read every slide of the lab safety rules. The task opens once all of them have been read.'
                  : 'Лабораторийн аюулгүй ажиллагааны дүрмийн слайд бүрийг уншина. Бүгдийг уншсаны дараа даалгавар нээгдэнэ.'}
              </p>
            </div>
          </div>
          <ol className="flex flex-wrap gap-2" aria-label={en ? 'Steps' : 'Алхам'}>
            <li className={stepClass(true, allSeen)}><BookOpen className="w-3.5 h-3.5" />{en ? `1. Read the rules (${seen.size}/${total})` : `1. Дүрэм унших (${seen.size}/${total})`}</li>
            <li className={stepClass(false, false)}><ListChecks className="w-3.5 h-3.5" />{en ? '2. The skills you will learn' : '2. Сурах чадвартай танилцах'}</li>
            <li className={stepClass(false, false)}><FlaskConical className="w-3.5 h-3.5" />{en ? '3. The experiment' : '3. Туршилт хийх'}</li>
            <li className={stepClass(false, false)}><Star className="w-3.5 h-3.5" />{en ? '4. Rate your skills' : '4. Чадвараа дүгнэх'}</li>
          </ol>
        </div>
      )}

      <SlideViewer
        slides={safetySlides}
        language={language}
        slide={slide}
        onSlide={goTo}
        seen={seen}
        note={en ? 'The safety slides are in Mongolian, as the school wrote them.' : undefined}
      >
        {!review && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600">
              {allSeen
                ? (en ? 'You have read every slide.' : 'Бүх слайдыг уншлаа.')
                : (en ? `The task opens after every slide is read (${seen.size}/${total}).` : `Бүх слайдыг уншсаны дараа даалгавар нээгдэнэ (${seen.size}/${total}).`)}
            </span>
            <button
              type="button"
              onClick={onPassed}
              disabled={!allSeen}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>{en ? 'Go to the task' : 'Даалгавар руу орох'}</span>
            </button>
          </div>
        )}
      </SlideViewer>
    </div>
  );
};
