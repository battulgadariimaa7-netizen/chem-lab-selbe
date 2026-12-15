import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import interFontUrl from 'inter-ui/variable/InterVariable.woff2?url';
import { LabNotebookEntry, Language, UserRole } from '../types/chemistry';
import { examPapers, paperGroups, paperLabel, questionPaper } from '../exams/papers';
import { questionsOn, topics } from '../exams/examTopics';
import { captureExam } from '../exams/examCapture';
import { findPaperPrep } from '../exams/examPrep';
import { ClipboardList, FileText, Send, ShieldCheck, Star, X } from 'lucide-react';
import { SkillProgress, blankProgress, skillReport, skillsFor } from '../exams/examSkills';
import { SkillsIntro, SkillsRating } from './ExamSkills';
import { ExamSubmit } from './ExamSubmit';
import { ExamSafetyGate } from './ExamSafetyGate';
import { TaskChecklist } from './TaskChecklist';
import { ExamPrepState, blankState, prepStorageKey } from './prepParts';
import { useStoredState } from '../hooks/useStoredState';

// The question paper viewer brings in PDF.js, so it is loaded only when a question paper is opened.
const QpViewer = lazy(() => import('./QpViewer'));

// Each paper is a complete page with its own script, so a frame keeps it apart from the rest of the site.
// It fills the screen under the navigation and the paper chooser: its whiteboard and buttons are placed against the screen.
// Text in a paper is written as @@English|||Mongolian@@, and one language is chosen before it opens.
//
// The marking points of the mark scheme and the identities from the Confidential Instructions are for the
// teacher and lab staff. For a student, the teacher's notes are hidden and each Check shows only the marks.
// This only hides them on screen: the page itself still contains them.
const teacherNotes = /<details class="teach">(\s*<summary>(?:(?!<\/summary>)[\s\S])*?(?:Teacher|Багшийн тайлбар|Багшид)(?:(?!<\/summary>)[\s\S])*<\/summary>)/g;
const marksOnly = (language: Language) =>
  `'<div class="small muted">${language === 'en' ? 'The marking points are shown to the teacher and lab staff.' : 'Онооны дэлгэрэнгүйг багш, лаборантад харуулна.'}</div>'`;
// The questions in a paper are shortened. Under each question's heading, a link opens the original Cambridge
// question paper at that question, so students can read it exactly as printed.
const qpStyle =
  '<style>.qp-link{display:inline-flex;align-items:center;gap:6px;margin:10px 0 2px;padding:7px 12px;border:1px solid #a2f4fd;' +
  'border-radius:8px;background:var(--accent-soft,#ecfeff);color:var(--accent,#007595);font-size:14px;font-weight:600;' +
  'line-height:1.35;text-decoration:none}.qp-link:hover{background:#cefafe}.qp-link svg{flex:none}</style>';
const qpIcon =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>';
const addQpLinks = (page: string, paperId: string, language: Language) => {
  if (!questionPaper(paperId)) return page;
  return page
    .replace('</head>', `${qpStyle}</head>`)
    .replace(/<section class="tab" id="tab-q(\d+)">[\s\S]*?<div class="qhead">[\s\S]*?<\/div>/g, (heading: string, q: string) => {
      const qp = questionPaper(paperId, Number(q));
      if (!qp) return heading;
      const text =
        language === 'en'
          ? `Read question ${q} as printed in the Cambridge question paper (QP, page ${qp.page}) ↗`
          : `${q}-р асуултыг Cambridge-ийн эх асуултын хуудаснаас (QP, ${qp.page}-р хуудас) унших ↗`;
      return `${heading}<a class="qp-link" href="${qp.url}" data-page="${qp.page}" target="_blank" rel="noopener">${qpIcon}<span>${text}</span></a>`;
    });
};

const paperIn = (html: string, language: Language, staff: boolean, paperId: string) => {
  let page = addQpLinks(html.replace('__INTER_FONT_URL__', interFontUrl).replace('__LANG__', language), paperId, language);
  if (!staff) {
    page = page
      .replace(teacherNotes, '<details class="teach teacher-only">$1')
      .replace('function fbBlock(lines,got,max){return lines.join("")+', `function fbBlock(lines,got,max){return ${marksOnly(language)}+`)
      .replace('</head>', '<style>.teacher-only{display:none!important}</style></head>');
  }
  return page.replace(/@@([\s\S]*?)\|\|\|([\s\S]*?)@@/g, (_, english: string, mongolian: string) => (language === 'en' ? english : mongolian));
};

/** Cambridge papers only: the practice tasks are not counted as papers. */
const realCount = (list: typeof examPapers) => list.filter((p) => !p.practice).length;


// A student passes the lab safety check once per browser session, so on a shared school computer the next
// student, who opens the browser again, reads the rules too.
const safetyKey = 'chem_lab_exam_safety_passed';
const safetyPassedBefore = () => {
  try {
    return sessionStorage.getItem(safetyKey) === 'yes';
  } catch {
    return false;
  }
};

// What a student has done with each paper's skills checklist, kept for the browser session like the safety pass.
const skillsKey = 'chem_lab_exam_skills';
const skillsBefore = (): Record<string, SkillProgress> => {
  try {
    return JSON.parse(sessionStorage.getItem(skillsKey) || '{}') as Record<string, SkillProgress>;
  } catch {
    return {};
  }
};

interface ExamPracticeProps {
  language: Language;
  role: UserRole;
}

export const ExamPractice: React.FC<ExamPracticeProps> = ({ language, role }) => {
  const en = language === 'en';
  const staff = role !== 'student';
  // A student reads every lab safety slide before any paper opens.
  const [safetyPassed, setSafetyPassed] = useState(safetyPassedBefore);
  const passSafety = () => {
    try {
      sessionStorage.setItem(safetyKey, 'yes');
    } catch {
      // Without storage the pass lasts until the page is reloaded.
    }
    setSafetyPassed(true);
  };
  const gated = !staff && !safetyPassed;
  const [safetyOpen, setSafetyOpen] = useState(false);
  useEffect(() => {
    if (!safetyOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSafetyOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safetyOpen]);
  const [paperId, setPaperId] = useStoredState<string>('chem_lab_exam_paper', examPapers[0].id);
  const [topicKey, setTopicKey] = useStoredState<string>('chem_lab_exam_topic', '');
  const paper = examPapers.find((p) => p.id === paperId) ?? examPapers[0];
  const [loaded, setLoaded] = useState<{ id: string; html: string } | null>(null);

  useEffect(() => {
    let current = true;
    paper.load().then((html) => {
      if (current) setLoaded({ id: paper.id, html });
    });
    return () => {
      current = false;
    };
  }, [paper]);

  // Before each experiment the student reads and ticks the skills it teaches; after it they rate themselves,
  // at the latest when they send the paper to the teacher, and the ratings go with the report.
  const [skillStore, setSkillStore] = useState<Record<string, SkillProgress>>(skillsBefore);
  useEffect(() => {
    try {
      sessionStorage.setItem(skillsKey, JSON.stringify(skillStore));
    } catch {
      // Without storage the checklist lasts until the page is reloaded.
    }
  }, [skillStore]);
  const skillGroups = useMemo(() => skillsFor(paper.id), [paper.id]);
  const skillList = skillGroups.flatMap((g) => g.skills);
  const progress = skillStore[paper.id] ?? blankProgress();
  const updateSkills = (change: (current: SkillProgress) => SkillProgress) =>
    setSkillStore((all) => ({ ...all, [paper.id]: change(all[paper.id] ?? blankProgress()) }));
  const showIntro = !staff && !gated && !progress.started;
  const ratedCount = skillList.filter((s) => progress.ratings[s.id]).length;
  const [rating, setRating] = useState<'view' | 'submit' | null>(null);
  useEffect(() => setRating(null), [paper.id]);
  useEffect(() => {
    if (!rating) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRating(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rating]);

  const page = useMemo(() => (loaded && loaded.id === paper.id ? paperIn(loaded.html, language, staff, paper.id) : null), [loaded, paper.id, language, staff]);
  const wholeQp = questionPaper(paper.id);
  const [qpPage, setQpPage] = useState<number | null>(null);
  const [submitEntry, setSubmitEntry] = useState<LabNotebookEntry | null>(null);
  const sendToTeacher = () => {
    const entry = frame.current && captureExam(frame.current, paper, language);
    if (entry) setSubmitEntry({ ...entry, evaluations: skillReport(paper.id, progress.ratings, language) });
  };
  // A student who has not rated every skill does that first.
  const handleSubmit = () => {
    if (!staff && ratedCount < skillList.length) setRating('submit');
    else sendToTeacher();
  };
  useEffect(() => setQpPage(null), [paper.id]);
  const label = paperLabel(paper, language);

  // With a topic chosen, only the papers that test it are listed, and the paper opens at its first question on it.
  const topic = topics.find((item) => item.key === topicKey) ?? null;
  const listed = topic ? examPapers.filter((p) => questionsOn(p.id, topic.key).length > 0) : examPapers;
  const target = topic ? questionsOn(paper.id, topic.key)[0] : undefined;
  const optionLabel = (p: (typeof examPapers)[number]) => {
    if (!topic) return paperLabel(p, language);
    const qs = questionsOn(p.id, topic.key);
    return `${paperLabel(p, language)} · ${en ? `Q${qs.join(', Q')}` : `${qs.join(', ')}-р асуулт`}`;
  };
  const chooseTopic = (key: string) => {
    setTopicKey(key);
    const chosen = topics.find((item) => item.key === key);
    if (chosen && questionsOn(paper.id, chosen.key).length === 0) {
      const first = examPapers.find((p) => questionsOn(p.id, chosen.key).length > 0);
      if (first) setPaperId(first.id);
    }
  };

  const frame = useRef<HTMLIFrameElement>(null);
  const [frameReady, setFrameReady] = useState<string | null>(null);
  useEffect(() => {
    if (!target || frameReady !== paper.id) return;
    frame.current?.contentDocument?.querySelector<HTMLButtonElement>(`#tabs button[data-tab="q${target}"]`)?.click();
  }, [target, frameReady, paper.id]);

  // The checklist by task opens beside the paper, at the question the paper is showing. It shares its ticks
  // with Exam Preparation. A student sees the FA labels and apparatus but not the confidential identities.
  const prepSpec = findPaperPrep(paper.id);
  const [prepStates, setPrepStates] = useStoredState<Record<string, ExamPrepState>>(prepStorageKey, {});
  const prepState = prepStates[paper.id] ?? blankState();
  const updatePrep = (change: (current: ExamPrepState) => ExamPrepState) =>
    setPrepStates((all) => ({ ...all, [paper.id]: change(all[paper.id] ?? blankState()) }));
  const [checklistTask, setChecklistTask] = useState<number | null>(null);
  useEffect(() => setChecklistTask(null), [paper.id]);
  const closeChecklist = useRef<HTMLButtonElement>(null);
  const checklistOpen = checklistTask !== null;
  useEffect(() => {
    if (!checklistOpen) return;
    closeChecklist.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setChecklistTask(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [checklistOpen]);
  const openChecklist = () => {
    const tab = frame.current?.contentDocument?.querySelector('#tabs button[aria-selected="true"]')?.getAttribute('data-tab') ?? '';
    setChecklistTask(Number(/^q(\d+)$/.exec(tab)?.[1]) || 1);
  };
  // Only the checklist is printed: the site behind it is hidden while the print dialog is open.
  const printChecklist = () => {
    document.body.dataset.printChecklist = 'true';
    const clear = () => {
      delete document.body.dataset.printChecklist;
      window.removeEventListener('afterprint', clear);
    };
    window.addEventListener('afterprint', clear);
    window.print();
  };

  const selectClass = 'min-w-0 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500';

  return (
    <div className="h-[calc(100dvh-4rem)] lg:h-dvh flex flex-col">
      <div className="min-h-12 px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-2 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <label htmlFor="exam-topic" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {en ? 'Topic' : 'Сэдэв'}
          </label>
          <select id="exam-topic" value={topic?.key ?? ''} onChange={(event) => chooseTopic(event.target.value)} className={`${selectClass} max-w-[16rem]`}>
            <option value="">{en ? 'All topics' : 'Бүх сэдэв'}</option>
            {topics.map((item) => {
              const count = examPapers.filter((p) => questionsOn(p.id, item.key).length > 0).length;
              return <option key={item.key} value={item.key}>{`${item[language]} (${count})`}</option>;
            })}
          </select>
        </div>
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <label htmlFor="exam-paper" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {en ? 'Exam paper' : 'Шалгалт'}
          </label>
          <select id="exam-paper" value={paper.id} onChange={(event) => setPaperId(event.target.value)} className={`${selectClass} max-w-xs`}>
            {paperGroups(listed, language).map((group) => (
              <optgroup key={group.key} label={group.label}>
                {group.papers.map((p) => <option key={p.id} value={p.id}>{optionLabel(p)}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <span className="hidden xl:inline text-xs text-slate-500 truncate">
          {topic
            ? (en ? `${realCount(listed)} papers on this topic, newest first` : `Энэ сэдвээр ${realCount(listed)} шалгалт, сүүлийнх нь эхэндээ`)
            : (en ? `${realCount(examPapers)} papers, newest first` : `${realCount(examPapers)} шалгалт, сүүлийнх нь эхэндээ`)}
        </span>
        <div className="sm:ml-auto flex flex-wrap items-center gap-2">
        {!gated && (
          <button
            type="button"
            onClick={() => setSafetyOpen(true)}
            aria-haspopup="dialog"
            title={en ? 'The lab safety rules, to read again.' : 'Лабораторийн аюулгүй ажиллагааны дүрмийг дахин унших.'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{en ? 'Lab safety' : 'Аюулгүй ажиллагаа'}</span>
          </button>
        )}
        {!gated && !showIntro && (
          <button
            type="button"
            onClick={() => setRating('view')}
            aria-haspopup="dialog"
            title={en ? 'After the experiment: rate how well you can do each skill it teaches.' : 'Туршилтын дараа: туршилтын чадвар бүрийг хэр эзэмшсэнээ үнэлнэ.'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-white text-amber-900 hover:bg-amber-50 transition-colors whitespace-nowrap"
          >
            <Star className="w-3.5 h-3.5" />
            <span>{en ? 'Rate my skills' : 'Чадвараа дүгнэх'}</span>
            <span className="tabular-nums text-[11px] font-medium text-amber-700">{ratedCount}/{skillList.length}</span>
          </button>
        )}
        {wholeQp && (
          <button
            type="button"
            onClick={() => setQpPage(1)}
            title={en ? 'The original Cambridge question paper, with every question exactly as printed.' : 'Cambridge-ийн эх асуултын хуудас: асуулт бүр хэвлэгдсэн чигээрээ.'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{en ? 'Question paper (QP)' : 'Эх асуултын хуудас (QP)'}</span>
          </button>
        )}
        {prepSpec && (
          <button
            type="button"
            onClick={openChecklist}
            aria-haspopup="dialog"
            title={en ? 'The solutions, apparatus and glassware the open question needs, to tick off one by one.' : 'Нээлттэй байгаа асуултад хэрэгтэй уусмал, багаж, шил савыг нэг бүрчлэн тэмдэглэж шалгана.'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>{en ? 'Task checklist' : 'Шалгах жагсаалт'}</span>
          </button>
        )}
        <button
          type="button"
          disabled={frameReady !== paper.id}
          onClick={handleSubmit}
          title={en ? 'Send your answers, marks and whiteboard straight to your teacher’s Student Reports.' : 'Хариулт, оноо, самбараа багшийн «Сурагчдын тайлан» руу шууд илгээнэ.'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{en ? 'Submit to teacher' : 'Багшид илгээх'}</span>
        </button>
        </div>
      </div>
      {gated ? (
        <div key="safety" className="flex-1 min-h-0 overflow-y-auto bg-slate-50">
          <ExamSafetyGate language={language} onPassed={passSafety} />
        </div>
      ) : showIntro ? (
        <div key={`skills-${paper.id}`} className="flex-1 min-h-0 overflow-y-auto bg-slate-50">
          <SkillsIntro
            language={language}
            paperLabel={label}
            groups={skillGroups}
            progress={progress}
            onRead={(id, read) => updateSkills((p) => ({ ...p, read: read ? [...new Set([...p.read, id])] : p.read.filter((r) => r !== id) }))}
            onStart={() => updateSkills((p) => ({ ...p, started: true }))}
          />
        </div>
      ) : page ? (
        <iframe
          ref={frame}
          key={paper.id}
          title={en ? `Exam practice: ${label}` : `Шалгалтын дадлага: ${label}`}
          srcDoc={page}
          onLoad={(event) => {
            setFrameReady(paper.id);
            // A question's QP link opens the viewer at its page instead of leaving the site.
            event.currentTarget.contentDocument?.addEventListener('click', (click) => {
              const link = (click.target as Element | null)?.closest?.('a.qp-link');
              if (!link) return;
              click.preventDefault();
              setQpPage(Number(link.getAttribute('data-page')) || 1);
            });
          }}
          className="w-full flex-1 min-h-0 block border-0"
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          {en ? 'Opening the paper…' : 'Шалгалтыг нээж байна…'}
        </div>
      )}
      {wholeQp && qpPage !== null && (
        <Suspense fallback={<div className="fixed inset-0 z-[70] bg-slate-800/80" />}>
          <QpViewer
            url={wholeQp.url}
            page={qpPage}
            title={`${en ? 'Question paper' : 'Эх асуултын хуудас'} · ${label}`}
            language={language}
            onClose={() => setQpPage(null)}
          />
        </Suspense>
      )}
      {safetyOpen &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-900/50 print:hidden" onClick={() => setSafetyOpen(false)}>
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
                <button type="button" autoFocus onClick={() => setSafetyOpen(false)} aria-label={en ? 'Close' : 'Хаах'} className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ExamSafetyGate language={language} review />
            </div>
          </div>,
          document.body,
        )}
      {prepSpec && checklistTask !== null &&
        createPortal(
          <div className="checklist-drawer fixed inset-0 z-[70] flex justify-end bg-slate-900/40" onClick={() => setChecklistTask(null)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${en ? 'Task checklist' : 'Шалгах жагсаалт'} · ${label}`}
              onClick={(event) => event.stopPropagation()}
              className="checklist-panel h-full w-full max-w-2xl overflow-y-auto bg-slate-50 shadow-2xl p-3 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">{en ? 'Exam practice' : 'Шалгалтын дадлага'}</div>
                  <div className="text-sm font-semibold text-slate-900">{label}</div>
                </div>
                <button
                  ref={closeChecklist}
                  type="button"
                  onClick={() => setChecklistTask(null)}
                  aria-label={en ? 'Close' : 'Хаах'}
                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 transition-colors print:hidden"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <TaskChecklist
                spec={prepSpec}
                language={language}
                state={prepState}
                onToggle={(key) => updatePrep((s) => ({ ...s, ticks: { ...s.ticks, [key]: !s.ticks[key] } }))}
                onTickAll={(keys, value) => updatePrep((s) => ({ ...s, ticks: { ...s.ticks, ...Object.fromEntries(keys.map((key) => [key, value])) } }))}
                taskNo={checklistTask}
                onTaskNo={setChecklistTask}
                student={!staff}
                onPrint={printChecklist}
                onCandidates={staff ? (candidates) => updatePrep((s) => ({ ...s, candidates })) : undefined}
              />
            </div>
          </div>,
          document.body,
        )}
      {rating &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-900/50 print:hidden" onClick={() => setRating(null)}>
            <SkillsRating
              language={language}
              paperLabel={label}
              groups={skillGroups}
              ratings={progress.ratings}
              onRate={(id, value) => updateSkills((p) => ({ ...p, ratings: { ...p.ratings, [id]: value } }))}
              onClose={() => setRating(null)}
              onSubmit={rating === 'submit' ? () => { setRating(null); sendToTeacher(); } : undefined}
            />
          </div>,
          document.body,
        )}
      {submitEntry && (
        <ExamSubmit
          entry={submitEntry}
          details={[
            [en ? 'Paper' : 'Шалгалт', label],
            [en ? 'Marks' : 'Оноо', submitEntry.conclusion.split('\n')[0].replace(/^[^:]*:\s*/, '')],
            [en ? 'Whiteboard pages' : 'Самбарын хуудас', String(submitEntry.whiteboardImages?.length ?? 0)],
            [en ? 'Skills rated' : 'Чадварын үнэлгээ', submitEntry.evaluations ? submitEntry.evaluations.split('\n').pop() ?? '' : en ? 'not rated' : 'үнэлээгүй'],
          ]}
          language={language}
          onClose={() => setSubmitEntry(null)}
        />
      )}
    </div>
  );
};
