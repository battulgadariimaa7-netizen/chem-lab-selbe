import React, { useEffect, useState } from 'react';
import { Language, UserRole, NavigationTab, PracticalExperiment, PrepJob, LessonLabReport, NotebookLesson } from './types/chemistry';
import { teacherNotices } from './data/solutionRecipes';
import { useStoredState } from './hooks/useStoredState';
import { getTranslation } from './data/translations';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { ControlCenter } from './components/ControlCenter';
import { SafetyHub } from './components/SafetyHub';
import { PracticalLessons } from './components/PracticalLessons';
import { ExamPractice } from './components/ExamPractice';
import { EnrichmentLessons } from './components/EnrichmentLessons';
import { GlasswareCatalog } from './components/GlasswareCatalog';
import { ChemicalSafetyDb } from './components/ChemicalSafetyDb';
import { ResultsAnalysisStudio } from './components/ResultsAnalysisStudio';
import { DigitalLabNotebook } from './components/DigitalLabNotebook';
import { TeacherLabDashboard } from './components/TeacherLabDashboard';
import { EmergencyModal } from './components/EmergencyModal';
import { SafetyEntry } from './components/SafetyEntry';

const LANGUAGE_KEY = 'chem_lab_language';
const PRE_LAB_CHECKS_KEY = 'chem_lab_pre_lab_checks';
const SAFETY_PASSED_KEY = 'chem_lab_safety_passed';

const defaultPreLabChecks = {
  rulesReviewed: false,
  ppeSelected: false,
  quizCleared: false,
  teacherApproved: false,
};

const loadLanguage = (): Language => {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'mn' ? 'mn' : 'en';
  } catch {
    return 'en';
  }
};

// A student reads the lab safety slides and passes their questions the first time they open the site in a browser;
// the date they passed is kept, so the site opens straight away after that.
const safetyPassedBefore = () => {
  try {
    return !!localStorage.getItem(SAFETY_PASSED_KEY);
  } catch {
    return false;
  }
};

// Sign-offs belong to one lab session, so they survive a reload but not a new session.
const loadPreLabChecks = (): typeof defaultPreLabChecks => {
  try {
    const stored = sessionStorage.getItem(PRE_LAB_CHECKS_KEY);
    return stored ? { ...defaultPreLabChecks, ...JSON.parse(stored) } : defaultPreLabChecks;
  } catch {
    return defaultPreLabChecks;
  }
};

export default function App() {
  const [language, setLanguage] = useState<Language>(loadLanguage);
  const [role, setRole] = useState<UserRole>('student');
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [prepJobs, setPrepJobs] = useStoredState<PrepJob[]>('chem_lab_prep_jobs', []);
  const [examVisited, setExamVisited] = useState(false);
  const [safetyPassed, setSafetyPassed] = useState(safetyPassedBefore);
  // Until then a student sees the safety step on the home page, whichever page they choose; staff never do.
  const safetyFirst = role === 'student' && !safetyPassed;
  const passSafety = () => {
    try {
      localStorage.setItem(SAFETY_PASSED_KEY, new Date().toISOString());
    } catch {
      // Without storage the pass lasts until the page is reloaded.
    }
    setSafetyPassed(true);
    // The home page's safety test is the one test before the practicals, so it ticks the pre-lab check.
    setPreLabChecks((prev) => ({ ...prev, quizCleared: true }));
    setCurrentTab('dashboard');
    window.scrollTo(0, 0);
  };

  // Pre-lab authorization checklist state
  const [preLabChecks, setPreLabChecks] = useState(loadPreLabChecks);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // Storage can be blocked; the choice then lasts only until reload.
    }
  }, [language]);

  useEffect(() => {
    try {
      sessionStorage.setItem(PRE_LAB_CHECKS_KEY, JSON.stringify(preLabChecks));
    } catch {
      // Storage can be blocked; the checklist then lasts only until reload.
    }
  }, [preLabChecks]);

  useEffect(() => {
    if (currentTab === 'exam_practice') setExamVisited(true);
  }, [currentTab]);

  // Emergency Modal state
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [emergencyProtocolId, setEmergencyProtocolId] = useState<string | undefined>(undefined);

  // Experiment to preload into notebook
  const [preloadedExperiment, setPreloadedExperiment] = useState<NotebookLesson | null>(null);

  const t = getTranslation(language);

  const handleToggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'mn' : 'en'));
  };

  const handleTogglePreLabCheck = (key: 'rulesReviewed' | 'ppeSelected' | 'quizCleared' | 'teacherApproved') => {
    setPreLabChecks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleOpenEmergency = (protocolId?: string) => {
    setEmergencyProtocolId(protocolId);
    setEmergencyModalOpen(true);
  };

  const handleSendToNotebook = (experiment: PracticalExperiment, skillRating?: { en: string; mn: string }, lab?: LessonLabReport) => {
    // The student's rating of the lesson's skills goes under the evaluation, for the teacher to see with the report.
    // The simulation, the real readings and their comparison go into the measurements, observations and evaluation.
    const rated = skillRating
      ? { ...experiment, evaluationEn: [...experiment.evaluationEn, '', skillRating.en], evaluationMn: [...experiment.evaluationMn, '', skillRating.mn] }
      : experiment;
    setPreloadedExperiment(lab ? { ...rated, lab } : rated);
    setCurrentTab('notebook');
  };

  // The exam paper, the practical lessons and the enrichment worksheet fill the screen under the navigation, so they have
  // no page margins or footer.
  const isFullScreenTab = !safetyFirst && (currentTab === 'exam_practice' || currentTab === 'lessons' || currentTab === 'enrichment');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans lg:pl-60 print:pl-0">
      {/* Navigation Top Bar strictly adhering to Top Bar Contract */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        role={role}
        onSelectRole={setRole}
        noticeCount={role === 'teacher' ? teacherNotices(prepJobs).length : 0}
      />

      {/* Hero Banner only shown on Dashboard view */}
      {currentTab === 'dashboard' && !safetyFirst && (
        <HeroBanner language={language} onNavigate={setCurrentTab} />
      )}

      {/* Main Workspace Stage */}
      <main className={isFullScreenTab ? 'flex-1' : safetyFirst ? 'flex-1 w-full py-4 sm:py-6' : 'flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8'}>
        {safetyFirst ? (
          <SafetyEntry language={language} onPassed={passSafety} />
        ) : (
          <>
            {currentTab === 'dashboard' && (
              <ControlCenter
                language={language}
                onNavigate={setCurrentTab}
                preLabChecks={preLabChecks}
                onTogglePreLabCheck={handleTogglePreLabCheck}
                onOpenEmergencyModal={handleOpenEmergency}
              />
            )}

            {currentTab === 'safety_hub' && (
              <SafetyHub language={language} />
            )}

            {currentTab === 'lessons' && (
              <PracticalLessons
                language={language}
                role={role}
                onSendToNotebook={handleSendToNotebook}
              />
            )}

            {/* Stays open once visited, so a titration in progress survives a look at another page. */}
            {examVisited && (
              <div hidden={currentTab !== 'exam_practice'}>
                <ExamPractice language={language} role={role} />
              </div>
            )}

            {currentTab === 'enrichment' && <EnrichmentLessons language={language} />}

            {currentTab === 'apparatus' && (
              <GlasswareCatalog language={language} />
            )}

            {currentTab === 'chemicals' && (
              <ChemicalSafetyDb language={language} />
            )}

            {currentTab === 'results' && (
              <ResultsAnalysisStudio language={language} />
            )}

            {currentTab === 'notebook' && (
              <DigitalLabNotebook
                language={language}
                preloadedExperiment={preloadedExperiment}
                onPreloadUsed={() => setPreloadedExperiment(null)}
              />
            )}

            {currentTab === 'management' && (
              <TeacherLabDashboard
                language={language}
                role={role}
                prepJobs={prepJobs}
                onChangePrepJobs={setPrepJobs}
              />
            )}
          </>
        )}
      </main>

      {/* Emergency Modal */}
      <EmergencyModal
        language={language}
        isOpen={emergencyModalOpen}
        onClose={() => setEmergencyModalOpen(false)}
        initialProtocolId={emergencyProtocolId}
      />

      {/* Footer */}
      {!isFullScreenTab && <footer className="bg-white border-t border-slate-200 mt-16 py-8 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 text-xs text-slate-500 font-mono">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="font-bold text-slate-800">Chemistry Practical & LSM</span> — Cambridge International AS & A Level Chemistry (9701)
            </div>
            <div>{language === 'en' ? 'EN / MN Bilingual Edition' : 'Англи / монгол хоёр хэлтэй хувилбар'}</div>
          </div>
          <p className="text-center sm:text-left">
            {language === 'en'
              ? 'Independent study tool, not an official Cambridge or publisher product. Always follow your teacher and your school’s laboratory rules. After your first visit, this site also opens without internet.'
              : 'Бие даасан сургалтын хэрэгсэл, Cambridge эсвэл хэвлэлийн газрын албан ёсны бүтээгдэхүүн биш. Багшийнхаа заавар, сургуулийнхаа лабораторийн дүрмийг үргэлж мөрдөнө үү. Анх нээсний дараа энэ сайт интернэтгүй ч нээгдэнэ.'}
          </p>
        </div>
      </footer>}
    </div>
  );
}
