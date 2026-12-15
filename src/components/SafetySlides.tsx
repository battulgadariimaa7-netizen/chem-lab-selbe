import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X } from 'lucide-react';
import { Language } from '../types/chemistry';
import { safetySlides } from '../exams/examSafety';
import { SlideViewer } from './SlideViewer';

// The school's lab safety slides, to read again from the «Lab safety» button in Exam Practice and in the practical
// lessons. A student first reads them, and answers questions on them, on the home page the first time they open the
// site (SafetyEntry.tsx).

export const SafetySlides: React.FC<{ language: Language }> = ({ language }) => {
  const [slide, setSlide] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));

  const goTo = (index: number) => {
    setSlide(index);
    setSeen((prev) => new Set(prev).add(index));
  };

  return (
    <div className="max-w-4xl mx-auto w-full p-3 sm:p-6">
      <SlideViewer
        slides={safetySlides}
        language={language}
        slide={slide}
        onSlide={goTo}
        seen={seen}
        note={language === 'en' ? 'The safety slides are in Mongolian, as the school wrote them.' : undefined}
      />
    </div>
  );
};

/** The slides in a dialog over the page; Escape, the close button or a click outside closes it. */
export const SafetySlidesDialog: React.FC<{ language: Language; onClose: () => void }> = ({ language, onClose }) => {
  const en = language === 'en';
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-900/50 print:hidden" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Lab safety rules' : 'Аюулгүй ажиллагааны дүрэм'}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-4xl my-4 sm:my-8 mx-2 rounded-2xl bg-slate-50 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4">
          <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-700" />
            {en ? 'Lab safety rules' : 'Лабораторийн аюулгүй ажиллагааны дүрэм'}
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label={en ? 'Close' : 'Хаах'} className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <SafetySlides language={language} />
      </div>
    </div>,
    document.body,
  );
};
