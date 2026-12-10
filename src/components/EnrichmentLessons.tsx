import React, { useEffect, useRef, useState } from 'react';
import { FileCheck2, Send } from 'lucide-react';
import { Language, LabNotebookEntry } from '../types/chemistry';
import { LessonSlide, enrichmentLessons } from '../lessons/lessons';
import { readReportFile } from '../data/reportFiles';
import { enrichmentLessonOf } from '../data/keyMatch';
import { useStoredState } from '../hooks/useStoredState';
import { EnrichmentGrade } from './EnrichmentGrade';
import { ExamSubmit } from './ExamSubmit';
import { SlideViewer } from './SlideViewer';

// Enrichment lessons («Хөгжүүлэх хичээл»). A worksheet is a complete page with its own script, so a frame keeps it
// apart from the site, and the student's work can be sent straight to the teacher's Student Reports. A theory
// lesson is a deck of slides, read in the slide viewer. Like Exam Practice, both fill the screen under the navigation.
// Students have no account, so a grade comes back as the file the teacher downloads from Student Reports: opened
// here, it is kept in this browser and shown above its worksheet.

/** How many graded worksheets a browser keeps. */
const MAX_GRADES = 30;

interface EnrichmentLessonsProps {
  language: Language;
}

type Loaded = { id: string; html: string } | { id: string; slides: LessonSlide[] };

export const EnrichmentLessons: React.FC<EnrichmentLessonsProps> = ({ language }) => {
  const en = language === 'en';
  const [lessonId, setLessonId] = useStoredState<string>('chem_lab_enrichment_lesson', enrichmentLessons[0].id);
  const lesson = enrichmentLessons.find((l) => l.id === lessonId) ?? enrichmentLessons[0];
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [frameReady, setFrameReady] = useState<string | null>(null);
  const [submit, setSubmit] = useState<{ entry: LabNotebookEntry; summary: [string, string][] } | null>(null);
  const [slide, setSlide] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const frame = useRef<HTMLIFrameElement>(null);

  // ---- The teacher's grades, from the files the teacher returned; the newest for each worksheet is shown ----
  const [grades, setGrades] = useStoredState<LabNotebookEntry[]>('chem_lab_enrichment_grades', []);
  const [gradeOpen, setGradeOpen] = useState(false);
  const [gradeMessage, setGradeMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const gradeInput = useRef<HTMLInputElement>(null);
  const lessonGrade = grades.find((g) => enrichmentLessonOf(g) === lesson.id);

  useEffect(() => {
    if (!gradeMessage) return;
    const timer = window.setTimeout(() => setGradeMessage(null), 8000);
    return () => window.clearTimeout(timer);
  }, [gradeMessage]);

  const handleOpenGrade = async (files: FileList | null) => {
    const file = files?.[0];
    if (gradeInput.current) gradeInput.current.value = '';
    if (!file) return;
    let report: LabNotebookEntry;
    try {
      report = await readReportFile(file);
    } catch {
      setGradeMessage({ ok: false, text: en ? 'This file could not be read. Use the file your teacher returned.' : 'Энэ файлыг уншиж чадсангүй. Багшийн буцаасан файлыг ашиглана уу.' });
      return;
    }
    const target = enrichmentLessons.find((l) => l.id === enrichmentLessonOf(report));
    if (!target) {
      setGradeMessage({
        ok: false,
        text: en ? 'This file is not from an Enrichment worksheet. Open it in the Lab Notebook.' : 'Энэ файл хөгжүүлэх хичээлийн ажлын хуудасных биш. Цахим дэвтрээр нээнэ үү.',
      });
      return;
    }
    if (report.status !== 'graded' || !report.gradeScore) {
      setGradeMessage({ ok: false, text: en ? 'Your teacher has not graded this file yet.' : 'Багш энэ файлыг хараахан дүгнээгүй байна.' });
      return;
    }
    const { whiteboardImages: _pictures, ...plain } = report;
    setGrades((prev) => [plain, ...prev.filter((g) => g.id !== plain.id)].slice(0, MAX_GRADES));
    setLessonId(target.id);
    setGradeOpen(true);
    setGradeMessage({ ok: true, text: en ? `Grade opened: ${target.title.en}.` : `Дүн нээгдлээ: ${target.title.mn}.` });
  };

  useEffect(() => {
    let current = true;
    setSlide(0);
    setSeen(new Set([0]));
    if (lesson.kind === 'theory') lesson.loadSlides().then((slides) => current && setLoaded({ id: lesson.id, slides }));
    else lesson.load().then((html) => current && setLoaded({ id: lesson.id, html }));
    return () => {
      current = false;
    };
  }, [lesson]);

  const ready = loaded && loaded.id === lesson.id ? loaded : null;
  const goTo = (index: number) => {
    setSlide(index);
    setSeen((prev) => new Set(prev).add(index));
  };

  return (
    <div className="h-[calc(100dvh-4rem)] lg:h-dvh flex flex-col">
      <div className="min-h-12 px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-2 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <label htmlFor="enrichment-lesson" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {en ? 'Enrichment lesson' : 'Хөгжүүлэх хичээл'}
          </label>
          <select
            id="enrichment-lesson"
            value={lesson.id}
            onChange={(event) => setLessonId(event.target.value)}
            className="min-w-0 max-w-md px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500"
          >
            {enrichmentLessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title[language]}
              </option>
            ))}
          </select>
        </div>
        {en && lesson.language === 'mn' && (
          <span className="text-xs text-slate-500">{lesson.kind === 'theory' ? 'These slides are in Mongolian.' : 'This worksheet is in Mongolian.'}</span>
        )}
        <div className="sm:ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => gradeInput.current?.click()}
            title={en ? 'Open the file your teacher returned to see your grade here.' : 'Багшийн буцаасан файлыг нээж дүнгээ энд харна.'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>{en ? 'Open graded file' : 'Дүгнэсэн файл нээх'}</span>
          </button>
          <input
            ref={gradeInput}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label={en ? 'Open the graded file from your teacher' : 'Багшийн дүгнэсэн файлыг нээх'}
            onChange={(event) => handleOpenGrade(event.target.files)}
          />
          {lesson.kind === 'worksheet' && (
            <button
              type="button"
              disabled={frameReady !== lesson.id}
              onClick={() => {
                const doc = frame.current?.contentDocument;
                if (doc) setSubmit(lesson.capture(doc));
              }}
              title={en ? 'Send what you filled in on the worksheet straight to your teacher’s Student Reports.' : 'Ажлын хуудсанд бөглөснөө багшийн «Сурагчдын тайлан» руу шууд илгээнэ.'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{en ? 'Submit to teacher' : 'Багшид илгээх'}</span>
            </button>
          )}
        </div>
      </div>
      {gradeMessage && (
        <div
          role="status"
          className={`shrink-0 px-4 sm:px-6 py-1.5 text-xs border-b ${gradeMessage.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}
        >
          {gradeMessage.text}
        </div>
      )}
      {lessonGrade && (
        <EnrichmentGrade
          language={language}
          report={lessonGrade}
          open={gradeOpen}
          onToggle={setGradeOpen}
          onRemove={() => {
            setGrades((prev) => prev.filter((g) => g.id !== lessonGrade.id));
            setGradeOpen(false);
          }}
        />
      )}
      {ready && 'slides' in ready ? (
        <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50">
          <div className="max-w-4xl mx-auto w-full p-3 sm:p-6">
            <SlideViewer slides={ready.slides} language={language} slide={slide} onSlide={goTo} seen={seen} />
          </div>
        </div>
      ) : ready ? (
        <iframe
          ref={frame}
          key={lesson.id}
          title={lesson.title[language]}
          srcDoc={ready.html}
          onLoad={() => setFrameReady(lesson.id)}
          className="w-full flex-1 min-h-0 block border-0 bg-slate-100"
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          {lesson.kind === 'theory' ? (en ? 'Opening the lesson…' : 'Хичээлийг нээж байна…') : en ? 'Opening the worksheet…' : 'Ажлын хуудсыг нээж байна…'}
        </div>
      )}
      {submit && <ExamSubmit entry={submit.entry} details={submit.summary} language={language} onClose={() => setSubmit(null)} />}
    </div>
  );
};
