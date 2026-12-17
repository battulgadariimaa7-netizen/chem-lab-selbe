import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Chapter, Language, LessonLabReport, PracticalExperiment, UserRole } from '../types/chemistry';
import { chaptersData } from '../data/chapters';
import { getAmountLabel, getEquipmentName, getGhsName, getHazardLabel, getHazardPictograms, needsSdsCheck } from '../data/labLabels';
import { practicalVisuals } from '../data/practicalVisuals';
import { useStoredState } from '../hooks/useStoredState';
import { ChemText } from './ChemText';
import { GhsPictogram } from './art/GhsPictogram';
import { SetupArt } from './art/SetupArt';
import { SafetySlidesDialog } from './SafetySlides';
import { SkillsIntro, SkillsRating } from './ExamSkills';
import { lessonSkillsFor } from '../data/lessonSkills';
import { skillReport } from '../exams/examSkills';
import { useSkillProgress } from '../hooks/useSkillProgress';
import { pagePhotos, PagePhoto } from '../data/pagePhotos';
import { PhotoCredit } from './PhotoCredit';
import { lessonSims } from '../data/lessonSims';
import { LabView, LessonLab, labNotebookParts, labProgress, useLessonLab } from './LessonLab';
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Beaker,
  FileEdit,
  ArrowRight,
  Flame,
  Calculator,
  ChevronRight,
  SlidersHorizontal,
  Download,
  Printer,
  ShieldCheck,
  Star,
  Monitor,
  FlaskConical,
  Scale,
  Lock
} from 'lucide-react';

// Practicals with a real photo; the rest use a drawn setup.
// 1.1 shows the salt that is heated, since no free photo of the crucible set-up was found; its note says so.
const setupPhotos: Record<string, PagePhoto> = {
  p1_1: pagePhotos.copperSulfate,
  p4_1: pagePhotos.titrationSetup,
};

const HazardPictograms: React.FC<{ hazard: string; language: Language; size?: string }> = ({ hazard, language, size = 'w-9 h-9' }) => {
  const codes = getHazardPictograms(hazard);
  if (codes.length === 0) {
    return (
      <span className="text-[11px] font-medium text-slate-500">
        {needsSdsCheck(hazard)
          ? (language === 'en' ? 'Check the SDS ·' : 'SDS-ийг шалгана уу ·')
          : (language === 'en' ? 'No GHS symbol ·' : 'GHS тэмдэггүй ·')}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {codes.map((code) => (
        <span key={code} title={`${code}: ${getGhsName(code, language)}`}>
          <GhsPictogram code={code} label={`${code}: ${getGhsName(code, language)}`} className={size} />
        </span>
      ))}
    </span>
  );
};

interface PracticalLessonsProps {
  language: Language;
  role: UserRole;
  /** Copies the lesson into the notebook, with the student's rating of its skills and their lab work when there are any. */
  onSendToNotebook: (experiment: PracticalExperiment, skillRating?: { en: string; mn: string }, lab?: LessonLabReport) => void;
}

type LevelKey = '' | Chapter['level'];

const selectClass = 'min-w-0 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500';

// The 17 practical lessons, laid out like Exam Practice: a bar at the top to choose the level and the lesson, with the
// safety slides, the skills rating, printing and the notebook beside them. Before each lesson a student ticks the five
// skills it teaches, and after it rates them; the rating goes into the notebook with the lesson.
export const PracticalLessons: React.FC<PracticalLessonsProps> = ({
  language,
  role,
  onSendToNotebook,
}) => {
  const en = language === 'en';
  const isStudent = role === 'student';
  const [levelKey, setLevelKey] = useStoredState<LevelKey>('chem_lab_lesson_level', '');
  const [practicalId, setPracticalId] = useStoredState<string>('chem_lab_lesson_practical', 'p1_1');
  const [safetyOpen, setSafetyOpen] = useState(false);
  const closeSafety = useCallback(() => setSafetyOpen(false), []);

  const currentChapter = chaptersData.find((c) => c.practicals.some((p) => p.id === practicalId)) || chaptersData[0];
  const currentExperiment = currentChapter.practicals.find((p) => p.id === practicalId) || currentChapter.practicals[0];
  const setupVisual = practicalVisuals[currentExperiment.id];
  const setupPhoto = setupPhotos[currentExperiment.id];
  const lessonLabel = en ? currentExperiment.titleEn : currentExperiment.titleMn;

  const levels: { key: Chapter['level']; en: string; mn: string }[] = [
    { key: 'AS Level', en: 'AS Level', mn: 'AS Level' },
    { key: 'A Level', en: 'A Level', mn: 'A Level' },
  ];
  const listedChapters = chaptersData.filter((c) => !levelKey || c.level === levelKey);
  const chooseLevel = (key: LevelKey) => {
    setLevelKey(key);
    if (key && currentChapter.level !== key) {
      const first = chaptersData.find((c) => c.level === key)?.practicals[0];
      if (first) setPracticalId(first.id);
    }
  };

  const [progress, updateSkills] = useSkillProgress('chem_lab_lesson_skills', currentExperiment.id);
  const skillList = useMemo(() => lessonSkillsFor(currentExperiment.id), [currentExperiment.id]);
  const showIntro = isStudent && !progress.started;
  const ratedCount = skillList.filter((s) => progress.ratings[s.id]).length;
  const [rating, setRating] = useState<'view' | 'notebook' | null>(null);
  useEffect(() => setRating(null), [currentExperiment.id]);

  // Each lesson is done as a simulation, then for real in the lab, then the two are compared.
  const sim = lessonSims[currentExperiment.id];
  const lab = useLessonLab(currentExperiment.id, sim);
  const [view, setView] = useState<LabView>('lesson');
  useEffect(() => setView('lesson'), [currentExperiment.id]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);
  const labDone = sim && lab.state ? labProgress(sim, lab.state) : null;
  useEffect(() => {
    if (!rating) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRating(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rating]);

  const copyToNotebook = () => {
    const report = isStudent && ratedCount > 0
      ? { en: skillReport(skillList, progress.ratings, 'en'), mn: skillReport(skillList, progress.ratings, 'mn') }
      : undefined;
    const labWork = sim && lab.state && (lab.state.step > 0 || Object.keys(lab.state.real).length > 0)
      ? labNotebookParts(sim, lab.state, language)
      : undefined;
    onSendToNotebook(currentExperiment, report, labWork);
  };
  // A student rates the skills first, so the rating goes into the notebook with the lesson.
  const handleNotebook = () => {
    if (isStudent && ratedCount < skillList.length) setRating('notebook');
    else copyToNotebook();
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] lg:min-h-dvh flex flex-col">
      <div className="md:sticky md:top-16 lg:top-0 z-30 print:hidden">
      <div className="min-h-12 px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-2 bg-white border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <label htmlFor="lesson-level" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {en ? 'Level' : 'Түвшин'}
          </label>
          <select id="lesson-level" value={levelKey} onChange={(event) => chooseLevel(event.target.value as LevelKey)} className={`${selectClass} max-w-[16rem]`}>
            <option value="">{`${en ? 'All levels' : 'Бүх түвшин'} (${chaptersData.length})`}</option>
            {levels.map((level) => (
              <option key={level.key} value={level.key}>{`${level[language]} (${chaptersData.filter((c) => c.level === level.key).length})`}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <label htmlFor="lesson-practical" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {en ? 'Practical' : 'Туршилт'}
          </label>
          <select id="lesson-practical" value={currentExperiment.id} onChange={(event) => setPracticalId(event.target.value)} className={`${selectClass} max-w-xs`}>
            {levels.filter((level) => listedChapters.some((c) => c.level === level.key)).map((level) => (
              <optgroup key={level.key} label={level[language]}>
                {listedChapters.filter((c) => c.level === level.key).flatMap((c) =>
                  c.practicals.map((p) => <option key={p.id} value={p.id}>{en ? p.titleEn : p.titleMn}</option>),
                )}
              </optgroup>
            ))}
          </select>
        </div>
        <span className="hidden xl:inline text-xs text-slate-500 truncate">
          {en ? `${listedChapters.length} practicals, each in the same 11 steps` : `${listedChapters.length} туршилт, бүгд ижил 11 алхамтай`}
        </span>
        <div className="sm:ml-auto flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSafetyOpen(true)}
          aria-haspopup="dialog"
          title={en ? 'The lab safety rules.' : 'Лабораторийн аюулгүй ажиллагааны дүрэм.'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{en ? 'Lab safety' : 'Аюулгүй ажиллагаа'}</span>
        </button>
        {!showIntro && (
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
        <button
          type="button"
          disabled={showIntro}
          onClick={() => window.print()}
          title={en ? 'Print the worksheet of this lesson, or save it as a PDF.' : 'Энэ хичээлийн ажлын хуудсыг хэвлэх эсвэл PDF болгож хадгална.'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{en ? 'Print worksheet / PDF' : 'Ажлын хуудас хэвлэх / PDF'}</span>
        </button>
        <button
          type="button"
          disabled={showIntro}
          onClick={handleNotebook}
          title={en ? 'Copy this lesson, with your skills rating, into the Digital Lab Notebook to write your report.' : 'Энэ хичээлийг чадварын үнэлгээтэй нь Цахим дэвтэрт хуулж, тайлангаа бичнэ.'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <FileEdit className="w-3.5 h-3.5" />
          <span>{en ? 'Copy into Lab Notebook' : 'Цахим дэвтэрт хуулах'}</span>
        </button>
        </div>
      </div>
      {!showIntro && sim && labDone && (
        <div role="tablist" aria-label={en ? 'Parts of the lesson' : 'Хичээлийн хэсгүүд'} className="px-4 sm:px-6 flex items-stretch gap-1 overflow-x-auto bg-white border-b border-slate-200">
          {([
            { key: 'lesson', en: 'Lesson', mn: 'Хичээл', icon: BookOpen, ok: false, locked: false },
            { key: 'sim', en: '1. Simulation', mn: '1. Симуляц', icon: Monitor, ok: labDone.simDone, locked: false },
            { key: 'real', en: '2. Real experiment', mn: '2. Бодит туршилт', icon: FlaskConical, ok: labDone.realDone, locked: isStudent && !labDone.simDone },
            { key: 'compare', en: '3. Compare', mn: '3. Харьцуулах', icon: Scale, ok: labDone.compareDone, locked: isStudent && !labDone.realDone },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = view === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active ? 'border-cyan-700 text-cyan-800' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab[language]}</span>
                {tab.ok && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-label={en ? 'done' : 'дууссан'} />}
                {!tab.ok && tab.locked && <Lock className="w-3 h-3 text-slate-400" aria-label={en ? 'locked' : 'түгжээтэй'} />}
              </button>
            );
          })}
          <span className="hidden md:inline-flex ml-auto items-center text-[11px] text-slate-500 whitespace-nowrap">
            {en ? 'Simulation → Real experiment → Compare' : 'Симуляц → Бодит туршилт → Харьцуулах'}
          </span>
        </div>
      )}
      </div>
      {showIntro ? (
        <div key={`skills-${currentExperiment.id}`} className="flex-1 bg-slate-50">
          <SkillsIntro
            language={language}
            paperLabel={lessonLabel}
            skills={skillList}
            progress={progress}
            onRead={(id, read) => updateSkills((p) => ({ ...p, read: read ? [...new Set([...p.read, id])] : p.read.filter((r) => r !== id) }))}
            onStart={() => updateSkills((p) => ({ ...p, started: true }))}
          />
        </div>
      ) : (
      <>
      {view !== 'lesson' && sim && lab.state && (
        <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print:hidden">
          <LessonLab
            language={language}
            practical={currentExperiment}
            sim={sim}
            state={lab.state}
            update={lab.update}
            restart={lab.restart}
            view={view}
            setView={setView}
            staff={!isStudent}
            onNotebook={handleNotebook}
          />
        </div>
      )}
      <div className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print:p-0 print:max-w-none ${view !== 'lesson' && sim ? 'hidden print:block' : ''}`}>
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-6 print:border-0 print:shadow-none print:p-0">
          {/* Name line that only appears on the printed worksheet */}
          <div className="hidden print:flex items-center justify-between gap-6 text-xs text-slate-800">
            <span>{language === 'en' ? 'Student name' : 'Сурагчийн нэр'}: ______________________________</span>
            <span>{language === 'en' ? 'Date' : 'Огноо'}: ________________</span>
          </div>

          {/* Practical Title Header */}
          <div className="border-b border-slate-200 pb-5">
            <div className="flex items-center gap-2 mb-2 text-xs text-cyan-700 uppercase">
              <span>{language === 'en' ? 'Chapter' : 'Бүлэг'} {currentChapter.code}</span>
              <span aria-hidden="true">·</span>
              <span>{currentExperiment.level} Level</span>
              <span aria-hidden="true">·</span>
              <span>{currentExperiment.paper}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {language === 'en' ? currentExperiment.titleEn : currentExperiment.titleMn}
            </h2>
          </div>

          {sim && (
            <div className="p-4 rounded-xl border border-cyan-200 bg-cyan-50 flex flex-col sm:flex-row sm:items-center gap-3 print:hidden">
              <div className="flex-1 text-sm text-cyan-950 space-y-1">
                <div className="font-bold">{en ? 'Do this practical in three parts' : 'Энэ туршилтыг гурван хэсгээр хийнэ'}</div>
                <div className="text-xs leading-relaxed">
                  {en
                    ? '1. Practise it step by step in the simulation. 2. Do it for real in the lab and record your readings. 3. Compare the two results and explain the difference.'
                    : '1. Симуляцаар алхам алхмаар дадлага хий. 2. Лабораторид бодитоор хийж, заалтаа бич. 3. Хоёр үр дүнгээ харьцуулж, зөрүүг тайлбарла.'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setView(labDone?.simDone ? (labDone.realDone ? 'compare' : 'real') : 'sim')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold whitespace-nowrap"
              >
                <span>
                  {labDone?.simDone
                    ? labDone.realDone
                      ? en ? 'Go on: 3. Compare' : 'Үргэлжлүүлэх: 3. Харьцуулах'
                      : en ? 'Go on: 2. Real experiment' : 'Үргэлжлүүлэх: 2. Бодит туршилт'
                    : en ? 'Start: 1. Simulation' : 'Эхлэх: 1. Симуляц'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

            {/* Practical Visual Showcase Banner */}
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 text-white p-4 sm:p-6 flex flex-col md:flex-row print:flex-row items-center gap-5">
              <div className="w-full md:w-3/5 print:w-3/5 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">
                  {language === 'en' ? 'Standard Apparatus Setup' : 'Стандарт туршилтын угсралт'}
                </span>
                <h4 className="text-base font-bold text-white">
                  {language === 'en' ? setupVisual.titleEn : setupVisual.titleMn}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {language === 'en' ? setupVisual.captionEn : setupVisual.captionMn}
                </p>
              </div>
              <figure className="w-full md:w-2/5 print:w-2/5 space-y-1">
                <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-700 shadow-md">
                  {setupPhoto ? (
                    <img
                      src={setupPhoto.src}
                      alt={language === 'en' ? setupPhoto.altEn : setupPhoto.altMn}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SetupArt id={currentExperiment.id} label={language === 'en' ? setupVisual.titleEn : setupVisual.titleMn} />
                  )}
                </div>
                {setupPhoto?.noteEn && (
                  <p className="text-[11px] leading-snug text-slate-200">{language === 'en' ? setupPhoto.noteEn : setupPhoto.noteMn}</p>
                )}
                {setupPhoto && <PhotoCredit photo={setupPhoto} language={language} cropped={setupPhoto.cropped} className="text-slate-400" />}
              </figure>
            </div>

            {/* 1. Aim */}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {language === 'en' ? '1. Aim & Scientific Objective' : '1. Туршилтын зорилго'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                <ChemText text={language === 'en' ? currentExperiment.aimEn : currentExperiment.aimMn} />
              </p>
            </div>

            {/* 2. Theory */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {language === 'en' ? '2. Chemical Theory & Principles' : '2. Химийн онол, зарчим'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                <ChemText text={language === 'en' ? currentExperiment.theoryEn : currentExperiment.theoryMn} />
              </p>
            </div>

            {/* 3 & 4. Reagents and Apparatus */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <Beaker className="w-3.5 h-3.5 text-cyan-600" />
                  <span>{language === 'en' ? '3. Apparatus & Glassware' : '3. Багаж, шил сав'}</span>
                </h4>
                <ul className="space-y-1 text-xs text-slate-600">
                  {currentExperiment.equipmentIds.map((id) => (
                    <li key={id} className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-600 shrink-0" />
                      <span className="text-[11px] text-slate-800">
                        {getEquipmentName(id, language)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-600" />
                  <span>{language === 'en' ? '4. Chemical Reagents' : '4. Химийн бодис, урвалж'}</span>
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-600">
                  {currentExperiment.chemicals.map((chem, idx) => (
                    <li key={idx} className="border-b border-slate-200/70 pb-2.5 last:border-b-0 last:pb-0 break-inside-avoid">
                      <div className="font-medium text-slate-900">
                        {language === 'en' ? chem.name : chem.nameMn} ({getAmountLabel(chem.amount, language)})
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-cyan-800">
                        {chem.formula
                          ? <ChemText text={chem.formula} />
                          : <span className="text-xs font-medium text-slate-500">{language === 'en' ? 'No fixed formula' : 'Тогтмол томьёогүй'}</span>}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <HazardPictograms hazard={chem.hazard} language={language} />
                        <span className="text-[11px] text-slate-700">
                          {getHazardLabel(chem.hazard, language)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 5. Safety Considerations */}
            <div className="p-4 rounded-lg bg-rose-50/70 border border-rose-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>{language === 'en' ? '5. Safety Considerations & Hazards' : '5. Аюулгүй ажиллагаа ба аюулын мэдээлэл'}</span>
              </h4>
              <ul className="space-y-1 text-xs text-rose-950">
                {(language === 'en' ? currentExperiment.safetyNotesEn : currentExperiment.safetyNotesMn).map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-bold">·</span>
                    <span><ChemText text={note} /></span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 6. Step-by-Step Procedure */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                {language === 'en' ? '6. Method & Experimental Procedure' : '6. Туршилтын арга, дараалал'}
              </h3>
              <ol className="space-y-2 text-xs sm:text-sm text-slate-800">
                {(language === 'en' ? currentExperiment.procedureEn : currentExperiment.procedureMn).map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed"><ChemText text={step} /></span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 7. Expected Observations */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {language === 'en' ? '7. Expected Qualitative Observations' : '7. Хүлээгдэж буй чанарын ажиглалт'}
              </h3>
              <div className="space-y-1 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                {(language === 'en' ? currentExperiment.observationsEn : currentExperiment.observationsMn).map((obs, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                    <span><ChemText text={obs} /></span>
                  </div>
                ))}
              </div>
            </div>

            {/* 8 & 9. Calculations & Formulas */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-cyan-600" />
                  <span>{language === 'en' ? '8 & 9. Quantitative Calculations & Formula' : '8 ба 9. Тоон тооцоолол ба томьёо'}</span>
                </h4>
                <span className="text-[11px] text-slate-500">
                  {language === 'en' ? 'Cambridge Paper 3 / 5 Specimen' : 'Cambridge Paper 3 / 5 загвар'}
                </span>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1 text-xs sm:text-sm font-medium text-slate-900 leading-relaxed">
                {(language === 'en' ? currentExperiment.calculationsTemplate.formulaEn : currentExperiment.calculationsTemplate.formulaMn)
                  .split(';')
                  .map((part) => part.trim())
                  .filter(Boolean)
                  .map((part) => (
                    <div key={part}><ChemText text={part} /></div>
                  ))}
              </div>

              <ol className="space-y-2 text-xs sm:text-sm text-slate-800">
                {currentExperiment.calculationsTemplate.steps.map((st, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-cyan-700 text-white text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed"><ChemText text={language === 'en' ? st.en : st.mn} /></span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 10. Scientific Conclusion */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                {language === 'en' ? '10. Scientific Conclusion' : '10. Шинжлэх ухааны дүгнэлт'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-800 bg-emerald-50/50 border border-emerald-200 p-3 rounded-lg">
                <ChemText text={language === 'en' ? currentExperiment.conclusionEn : currentExperiment.conclusionMn} />
              </p>
            </div>

            {/* 11. Evaluation and Error Analysis */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                {language === 'en'
                  ? '11. Evaluation, Error Sources & Improvements (AO3 Skills)'
                  : '11. Үнэлгээ, алдааны эх үүсвэр ба сайжруулалт (AO3 чадвар)'}
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {(language === 'en' ? currentExperiment.evaluationEn : currentExperiment.evaluationMn).map((ev, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-semibold text-cyan-700">[{idx + 1}]</span>
                    <span><ChemText text={ev} /></span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Risk assessment table for the student to complete on paper */}
            <div className="hidden print:block space-y-2 break-inside-avoid">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {language === 'en' ? 'My Risk Assessment' : 'Миний эрсдэлийн үнэлгээ'}
              </h4>
              <table className="w-full text-xs border border-slate-400 border-collapse">
                <thead>
                  <tr>
                    <th className="border border-slate-400 p-1.5 text-left">{language === 'en' ? 'Substance' : 'Бодис'}</th>
                    <th className="border border-slate-400 p-1.5 text-left">{language === 'en' ? 'Hazard' : 'Аюул'}</th>
                    <th className="border border-slate-400 p-1.5 text-left w-1/2">{language === 'en' ? 'How I will control the risk' : 'Эрсдэлийг хэрхэн бууруулах вэ'}</th>
                  </tr>
                </thead>
                <tbody>
                  {currentExperiment.chemicals.map((chem, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-400 p-1.5">
                        <div>{language === 'en' ? chem.name : chem.nameMn}</div>
                        {chem.formula && <div className="font-semibold"><ChemText text={chem.formula} /></div>}
                      </td>
                      <td className="border border-slate-400 p-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <HazardPictograms hazard={chem.hazard} language={language} size="w-6 h-6" />
                          <span>{getHazardLabel(chem.hazard, language)}</span>
                        </div>
                      </td>
                      <td className="border border-slate-400 p-1.5 h-9"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-slate-800 pt-2">
                {language === 'en' ? 'Teacher approval (signature)' : 'Багшийн зөвшөөрөл (гарын үсэг)'}: ______________________________
              </p>
            </div>
        </div>
      </div>
      </>
      )}
      {safetyOpen && <SafetySlidesDialog language={language} onClose={closeSafety} />}
      {rating &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-900/50 print:hidden" onClick={() => setRating(null)}>
            <SkillsRating
              language={language}
              paperLabel={lessonLabel}
              skills={skillList}
              ratings={progress.ratings}
              onRate={(id, value) => updateSkills((p) => ({ ...p, ratings: { ...p.ratings, [id]: value } }))}
              onClose={() => setRating(null)}
              onSubmit={rating === 'notebook' ? () => { setRating(null); copyToNotebook(); } : undefined}
              submitLabel={{ en: 'Go on to the Lab Notebook', mn: 'Үргэлжлүүлж дэвтэрт хуулах' }}
            />
          </div>,
          document.body,
        )}
    </div>
  );
};
