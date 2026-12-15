import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Clock, Copy, KeyRound, X } from 'lucide-react';
import { Language } from '../types/chemistry';
import { ReportGrade, formatReportCode, lookupGrade } from '../data/reportServer';

// A student gets a code with each report they send, and looks up their teacher's grade with it here. No account is
// needed: a code shows only its own report's grade and the teacher's remarks, never the work itself.

/** A date as the student's own calendar has it: «2026-12-15». */
const localDate = (iso: string) => new Date(iso).toLocaleDateString('sv-SE');

/** The code shown once a report is sent, with what to do with it. */
export const ReportCodeNotice: React.FC<{ language: Language; code: string; onDismiss?: () => void }> = ({ language, code, onDismiss }) => {
  const en = language === 'en';
  const shown = formatReportCode(code);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown);
      setCopied(true);
    } catch {
      // Copying can be blocked; the code is still on screen to write down.
    }
  };

  return (
    <div className="p-3 rounded-lg border border-cyan-300 bg-cyan-50 text-cyan-950 space-y-2" role="status">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5 text-cyan-700" />
          {en ? 'Your report code' : 'Таны тайлангийн код'}
        </div>
        {onDismiss && (
          <button type="button" onClick={onDismiss} aria-label={en ? 'Close' : 'Хаах'} className="p-0.5 -m-0.5 rounded text-cyan-800 hover:bg-cyan-100">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xl font-bold tracking-[0.2em] select-all">{shown}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md border border-cyan-300 bg-white text-cyan-800 hover:bg-cyan-100"
        >
          {copied ? <CheckCircle2 className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? (en ? 'Copied' : 'Хуулагдлаа') : en ? 'Copy' : 'Хуулах'}</span>
        </button>
      </div>
      <p className="text-xs leading-relaxed">
        {en
          ? 'Write it down or take a photo of it. When your teacher has graded the report, enter the code under «Check my grade» in the Lab Notebook to see your grade and your teacher’s remarks. Keep it to yourself.'
          : 'Кодоо бичиж аваарай эсвэл зургийг нь дараарай. Багш дүгнэсний дараа «Цахим дэвтэр» хэсгийн «Дүнгээ харах» дээр энэ кодыг оруулж дүн, багшийн тэмдэглэлээ харна. Кодоо бусдад бүү өгөөрэй.'}
      </p>
    </div>
  );
};

interface GradeLookupProps {
  language: Language;
  /** A code to look up straight away, from a report sent from this notebook. */
  initialCode?: string;
  onClose: () => void;
  /** Hears each report found, so the notebook can show the grade on the report it belongs to. */
  onFound?: (code: string, grade: ReportGrade) => void;
}

type LookupState = { kind: 'idle' | 'busy' | 'missing' | 'error' } | { kind: 'found'; grade: ReportGrade };

/** The «Check my grade» dialog. */
export const GradeLookup: React.FC<GradeLookupProps> = ({ language, initialCode = '', onClose, onFound }) => {
  const en = language === 'en';
  const [code, setCode] = useState(() => formatReportCode(initialCode));
  const [state, setState] = useState<LookupState>({ kind: 'idle' });
  const input = useRef<HTMLInputElement>(null);
  const plain = code.replace(/-/g, '');

  const look = async (value: string) => {
    const wanted = value.replace(/-/g, '');
    setState({ kind: 'busy' });
    try {
      const grade = await lookupGrade(wanted);
      if (!grade) {
        setState({ kind: 'missing' });
        return;
      }
      setState({ kind: 'found', grade });
      onFound?.(wanted, grade);
    } catch {
      setState({ kind: 'error' });
    }
  };

  useEffect(() => {
    if (initialCode) look(initialCode);
    else input.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // Looks the first code up once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-start sm:items-center justify-center overflow-y-auto p-4 bg-slate-900/50 print:hidden" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="grade-lookup-title" className="w-full max-w-md bg-white rounded-xl shadow-xl border border-slate-200">
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <h2 id="grade-lookup-title" className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-700" />
            {en ? 'Check my grade' : 'Дүнгээ харах'}
          </h2>
          <button type="button" onClick={onClose} className="p-1 -mr-1 rounded-lg text-slate-500 hover:bg-slate-100" aria-label={en ? 'Close' : 'Хаах'}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (plain.length === 8) look(plain);
          }}
          className="px-5 pb-5 pt-3 space-y-4"
        >
          <p className="text-xs text-slate-600">
            {en
              ? 'Enter the code you got when you sent your report. It shows only that report’s grade and your teacher’s remarks.'
              : 'Тайлангаа илгээхэд авсан кодоо оруулна уу. Код зөвхөн тэр тайлангийн дүн, багшийн тэмдэглэлийг харуулна.'}
          </p>
          <div className="flex gap-2">
            <label className="flex-1">
              <span className="sr-only">{en ? 'Report code' : 'Тайлангийн код'}</span>
              <input
                ref={input}
                value={code}
                onChange={(e) => {
                  setCode(formatReportCode(e.target.value));
                  if (state.kind !== 'busy') setState({ kind: 'idle' });
                }}
                placeholder="ABCD-EFGH"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={9}
                className="w-full px-3 py-2 font-mono text-lg tracking-[0.2em] uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500"
              />
            </label>
            <button
              type="submit"
              disabled={plain.length !== 8 || state.kind === 'busy'}
              className="px-4 py-2 text-sm font-semibold text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {state.kind === 'busy' ? (en ? 'Looking…' : 'Хайж байна…') : en ? 'Check' : 'Харах'}
            </button>
          </div>

          {state.kind === 'missing' && (
            <div role="status" className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-xs text-amber-950">
              {en
                ? 'No report has this code. Check each letter: codes never have 0, O, 1 or I. If it still is not found, ask your teacher.'
                : 'Ийм кодтой тайлан олдсонгүй. Үсэг бүрийг шалгаарай: кодонд 0, O, 1, I байдаггүй. Олдохгүй хэвээр бол багшаасаа асуугаарай.'}
            </div>
          )}
          {state.kind === 'error' && (
            <div role="status" className="p-3 rounded-lg border border-amber-300 bg-amber-50 text-xs text-amber-950">
              {en ? 'The grades could not be reached. Check the internet and try again.' : 'Дүнгийн мэдээлэлд холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.'}
            </div>
          )}
          {state.kind === 'found' && (
            <div role="status" className={`p-4 rounded-lg border space-y-2 ${state.grade.status === 'graded' ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-slate-50 border-slate-300 text-slate-800'}`}>
              <div className="text-xs text-slate-600">
                <div className="font-semibold text-slate-900">{state.grade.title || (en ? 'Report' : 'Тайлан')}</div>
                <div>
                  {state.grade.student_name} · {en ? 'sent' : 'илгээсэн'} {localDate(state.grade.received_at)}
                  {state.grade.status === 'graded' && state.grade.graded_at
                    ? ` · ${en ? 'graded' : 'дүгнэсэн'} ${localDate(state.grade.graded_at)}`
                    : ''}
                </div>
              </div>
              {state.grade.status === 'graded' ? (
                <>
                  <div className="flex items-center gap-2 text-base font-bold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>{en ? 'Teacher grade' : 'Багшийн дүн'}: {state.grade.grade_score}</span>
                  </div>
                  {state.grade.teacher_remarks?.trim() && (
                    <div className="text-xs">
                      <div className="font-semibold mb-0.5">{en ? 'Teacher’s remarks' : 'Багшийн тэмдэглэл'}</div>
                      <p className="whitespace-pre-wrap">{state.grade.teacher_remarks}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span>{en ? 'Your teacher has not graded it yet. Check again later.' : 'Багш хараахан дүгнээгүй байна. Дараа дахин шалгаарай.'}</span>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>,
    document.body,
  );
};
