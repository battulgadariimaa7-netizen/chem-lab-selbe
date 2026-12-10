import React from 'react';
import { Award, Trash2 } from 'lucide-react';
import type { Language, LabNotebookEntry } from '../types/chemistry';
import { keyMarks } from '../data/keyMatch';

// The teacher's grade for an Enrichment worksheet, shown to the student above the worksheet once they open the file
// the teacher returned. A worksheet checked against the answer key also shows its marks per question; the marking
// points themselves are never in the file, only the teacher's remarks.

interface EnrichmentGradeProps {
  language: Language;
  report: LabNotebookEntry;
  open: boolean;
  onToggle: (open: boolean) => void;
  onRemove: () => void;
}

export const EnrichmentGrade: React.FC<EnrichmentGradeProps> = ({ language, report, open, onToggle, onRemove }) => {
  const en = language === 'en';
  const marks = keyMarks(report.skillScores);

  return (
    <details
      open={open}
      onToggle={(event) => onToggle((event.currentTarget as HTMLDetailsElement).open)}
      className="shrink-0 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-950"
    >
      <summary className="cursor-pointer select-none px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <Award className="w-4 h-4 text-emerald-700 shrink-0" />
        <span className="font-bold">
          {en ? 'Teacher’s grade' : 'Багшийн дүн'}: <span className="tabular-nums">{report.gradeScore}</span>
        </span>
        <span className="text-emerald-800">
          · {report.date}
          {report.studentName ? ` · ${report.studentName}` : ''}
        </span>
        <span className="ml-auto text-emerald-800 underline underline-offset-2">{open ? (en ? 'Hide' : 'Хураах') : en ? 'Details' : 'Дэлгэрэнгүй'}</span>
      </summary>
      <div className="px-4 sm:px-6 pb-3 space-y-3 max-h-[40dvh] overflow-y-auto">
        {marks.max > 0 && (
          <div>
            <h3 className="font-semibold mb-1">{en ? 'Check questions' : 'Шалгах асуултууд'}</h3>
            <ul className="flex flex-wrap gap-1.5">
              {marks.perQuestion.map((m, i) =>
                m.max ? (
                  <li
                    key={i}
                    className={`px-2.5 py-1 rounded-full border bg-white tabular-nums ${m.got === m.max ? 'border-emerald-300 text-emerald-800' : 'border-amber-300 text-amber-900'}`}
                  >
                    {en ? `Question ${i + 1}` : `${i + 1}-р асуулт`}: {m.got} / {m.max}
                  </li>
                ) : null
              )}
            </ul>
          </div>
        )}
        {report.teacherRemarks && (
          <div>
            <h3 className="font-semibold mb-1">{en ? 'Teacher remarks' : 'Багшийн тэмдэглэл'}</h3>
            <p className="whitespace-pre-wrap leading-relaxed text-slate-800 bg-white border border-emerald-100 rounded-lg p-2.5">{report.teacherRemarks}</p>
          </div>
        )}
        <button
          type="button"
          onClick={onRemove}
          title={en ? 'Removes this grade from this browser only.' : 'Энэ дүнг зөвхөн энэ хөтчөөс хасна.'}
          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600"
        >
          <Trash2 className="w-3 h-3" />
          <span>{en ? 'Remove this grade' : 'Энэ дүнг хасах'}</span>
        </button>
      </div>
    </details>
  );
};
