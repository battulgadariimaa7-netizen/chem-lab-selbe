import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Language, LessonLabReport, PracticalExperiment } from '../types/chemistry';
import { Bi, LessonSim, SimChoice, SimReading, SimRecord, SimScene, Values, simRecords } from '../data/lessonSims';
import { LabSimScene } from './art/LabSimScene';
import { useStoredState } from '../hooks/useStoredState';
import { ChemText } from './ChemText';
import { AlertTriangle, ArrowRight, CheckCircle2, FileEdit, FlaskConical, Lock, Monitor, RotateCcw, Scale, XCircle } from 'lucide-react';

// A practical lesson is done in three parts: the simulation on screen, the same steps for real in the lab, and
// a comparison of the two results. What the student records is kept in this browser, one record per lesson, so
// the simulation can be done at home and the real experiment in class.

export type LabView = 'lesson' | 'sim' | 'real' | 'compare';

export interface LabState {
  /** The hidden numbers of this run of the simulation. */
  v: Values;
  /** The step the student is on; equal to the number of steps when every step is done. */
  step: number;
  /** Whether the current step's button has been pressed. */
  did: boolean;
  /** What the student recorded in the simulation: the typed reading, or the index of the chosen answer. */
  sim: Record<string, string>;
  /** The steps ticked as done in the lab. */
  realDone: number[];
  /** What the student recorded in the lab. */
  real: Record<string, string>;
  /** Why the two results differ, in the student's words. */
  reason: string;
}

const freshLab = (sim: LessonSim): LabState => ({ v: sim.make(Math.random), step: 0, did: false, sim: {}, realDone: [], real: {}, reason: '' });

export const useLessonLab = (practicalId: string, sim: LessonSim | undefined) => {
  const [all, setAll] = useStoredState<Record<string, LabState>>('chem_lab_lesson_lab', {});
  // A new run is drawn for a lesson the student has not opened before; it is saved with the first change.
  const fresh = useMemo(() => (sim ? freshLab(sim) : null), [sim]);
  // A run saved before the simulation changed may lack some of its numbers: it is started again.
  const usable = useCallback(
    (saved: LabState | undefined) =>
      saved && fresh && saved.v && Object.keys(fresh.v).every((key) => typeof saved.v[key] === 'number') && Array.isArray(saved.realDone)
        ? saved
        : fresh,
    [fresh],
  );
  const state = usable(all[practicalId]);
  const update = useCallback(
    (change: (s: LabState) => LabState) => {
      if (!fresh) return;
      setAll((prev) => ({ ...prev, [practicalId]: change(usable(prev[practicalId]) ?? fresh) }));
    },
    [fresh, practicalId, setAll, usable],
  );
  const restart = useCallback(() => {
    if (sim) setAll((prev) => ({ ...prev, [practicalId]: freshLab(sim) }));
  }, [practicalId, setAll, sim]);
  return { state, update, restart };
};

// ---------- checking and progress ----------

const toNumber = (text: string | undefined) => {
  const t = (text ?? '').trim().replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN;
};
const decimals = (text: string) => (text.trim().replace(',', '.').split('.')[1] ?? '').length;

type ReadingCheck = 'empty' | 'ok' | 'dp' | 'wrong';
const checkReading = (rec: SimReading, typed: string | undefined, v: Values): ReadingCheck => {
  if (!typed?.trim()) return 'empty';
  const n = toNumber(typed);
  if (!Number.isFinite(n) || typeof v[rec.id] !== 'number') return 'wrong';
  const places = decimals(typed);
  // The right number with too few or too many decimal places, such as 16.9 or 16.930 for 16.93.
  const shown = Number(v[rec.id].toFixed(Math.min(places, rec.dp)));
  if (Math.abs(n - shown) > 0.5 * 10 ** -Math.min(places, rec.dp) + 1e-9) return 'wrong';
  return places === rec.dp ? 'ok' : 'dp';
};
const choiceOk = (rec: SimChoice, picked: string | undefined, v: Values) => picked !== undefined && picked !== '' && Number(picked) === rec.answer(v);
const recordOk = (rec: SimRecord, value: string | undefined, v: Values) =>
  rec.kind === 'reading' ? checkReading(rec, value, v) === 'ok' : choiceOk(rec, value, v);
const filled = (rec: SimRecord, value: string | undefined) =>
  rec.kind === 'reading' ? Number.isFinite(toNumber(value)) : value !== undefined && value !== '';

const numbersOf = (sim: LessonSim, values: Record<string, string>) => {
  const out: Record<string, number> = {};
  for (const rec of simRecords(sim)) if (rec.kind === 'reading') out[rec.id] = toNumber(values[rec.id]);
  return out;
};
const resultOf = (sim: LessonSim, values: Record<string, string>) => {
  if (!sim.result) return NaN;
  const numbers = numbersOf(sim, values);
  if (Object.values(numbers).some((n) => !Number.isFinite(n))) return NaN;
  const value = sim.result.calc(numbers);
  return Number.isFinite(value) ? value : NaN;
};

export const labProgress = (sim: LessonSim, state: LabState) => {
  const simDone = state.step >= sim.steps.length && (sim.conclude ?? []).every((c) => choiceOk(c, state.sim[c.id], state.v));
  const realDone =
    sim.steps.every((_, i) => state.realDone.includes(i)) && simRecords(sim).every((rec) => filled(rec, state.real[rec.id]));
  const compareDone = realDone && state.reason.trim().length >= 10;
  return { simDone, realDone, compareDone };
};

/** A question label such as “Bromine water…” without its trailing dots, to put before an answer. */
const plain = (text: string) => text.replace(/…$/, '');
/** The label followed by a colon, unless it already ends as a question. */
const lead = (text: string) => (/[?？]$/.test(text) ? plain(text) : `${plain(text)}:`);
const formatNumber = (n: number, dp: number) => (Number.isFinite(n) ? n.toFixed(dp) : '—');
const signed = (n: number, dp: number) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toFixed(dp)}`;
const answerText = (rec: SimChoice, value: string | undefined, language: Language) =>
  value !== undefined && value !== '' && rec.options[Number(value)] ? rec.options[Number(value)][language] : '—';

/** The simulation, the real readings and the comparison, written for the Lab Notebook in one language. */
export const labNotebookParts = (sim: LessonSim, state: LabState, language: Language): LessonLabReport => {
  const en = language === 'en';
  const records = simRecords(sim);
  const measurements: LessonLabReport['measurements'] = [];
  const observations: string[] = [];
  const comparison: string[] = [en ? 'Simulation and real experiment compared:' : 'Симуляц ба бодит туршилтын харьцуулалт:'];
  for (const rec of records) {
    const simValue = state.sim[rec.id] ?? '';
    const realValue = state.real[rec.id] ?? '';
    if (rec.kind === 'reading') {
      const unit = rec.unit[language];
      if (simValue) measurements.push({ parameter: `${rec.label[language]} · ${en ? 'simulation' : 'симуляц'}`, trial1: simValue, trial2: '', trial3: '', mean: simValue, unit });
      if (realValue) measurements.push({ parameter: `${rec.label[language]} · ${en ? 'real' : 'бодит'}`, trial1: realValue, trial2: '', trial3: '', mean: realValue, unit });
      const s = toNumber(simValue);
      const r = toNumber(realValue);
      const diff = Number.isFinite(s) && Number.isFinite(r) ? ` (${en ? 'difference' : 'зөрүү'} ${signed(r - s, rec.dp)}${s ? `, ${signed(((r - s) / s) * 100, 1)}%` : ''})` : '';
      comparison.push(`- ${rec.label[language]}: ${en ? 'simulation' : 'симуляц'} ${simValue || '—'} ${unit}, ${en ? 'real' : 'бодит'} ${realValue || '—'} ${unit}${diff}`.replace(/\s+,/g, ','));
    } else {
      const line = `${lead(rec.label[language])} ${en ? 'simulation' : 'симуляц'}: ${answerText(rec, simValue, language)}; ${en ? 'real' : 'бодит'}: ${answerText(rec, realValue, language)}`;
      observations.push(line);
      comparison.push(`- ${line}`);
    }
  }
  if (sim.result) {
    const s = resultOf(sim, state.sim);
    const r = resultOf(sim, state.real);
    const unit = sim.result.unit[language];
    const diff = Number.isFinite(s) && Number.isFinite(r) && s ? ` (${signed(((r - s) / Math.abs(s)) * 100, 1)}%)` : '';
    comparison.push(`- ${sim.result.label[language]}: ${en ? 'simulation' : 'симуляц'} ${formatNumber(s, sim.result.dp)} ${unit}, ${en ? 'real' : 'бодит'} ${formatNumber(r, sim.result.dp)} ${unit}${diff}`.replace(/\s+,/g, ','));
  }
  if (state.reason.trim()) comparison.push(`${en ? 'Why they differ' : 'Зөрүүний шалтгаан'}: ${state.reason.trim()}`);
  return {
    measurements,
    observations: observations.length ? observations.join('\n') : undefined,
    comparison: comparison.join('\n'),
  };
};

// ---------- shared parts ----------

const sceneFor = (sim: LessonSim, state: LabState): SimScene => {
  if (state.step >= sim.steps.length) return sim.steps[sim.steps.length - 1].scene(state.v);
  if (state.did) return sim.steps[state.step].scene(state.v);
  return state.step === 0 ? sim.start(state.v) : sim.steps[state.step - 1].scene(state.v);
};

const Stages: React.FC<{ language: Language; view: LabView; done: ReturnType<typeof labProgress> }> = ({ language, view, done }) => {
  const en = language === 'en';
  const items: { key: LabView; en: string; mn: string; ok: boolean }[] = [
    { key: 'sim', en: 'Simulation', mn: 'Симуляц', ok: done.simDone },
    { key: 'real', en: 'Real experiment', mn: 'Бодит туршилт', ok: done.realDone },
    { key: 'compare', en: 'Compare', mn: 'Харьцуулах', ok: done.compareDone },
  ];
  return (
    <ol className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold" aria-label={en ? 'The three parts of the experiment' : 'Туршилтын гурван хэсэг'}>
      {items.map((item, i) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
              view === item.key
                ? 'bg-cyan-700 border-cyan-700 text-white'
                : item.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-500'
            }`}
          >
            {item.ok && view !== item.key ? <CheckCircle2 className="w-3 h-3" /> : <span>{i + 1}.</span>}
            <span>{en ? item.en : item.mn}</span>
          </span>
          {i < items.length - 1 && <ArrowRight className="w-3 h-3 text-slate-400" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
};

const unitText = (unit: Bi, language: Language) => unit[language];
const displayText = (text: string, language: Language) =>
  language === 'en' ? text : text.replace(/ g$/, ' г').replace(/ cm³$/, ' см³').replace(/ s$/, ' с');

// ---------- 1. simulation ----------

const SimStage: React.FC<StageProps> = ({ language, sim, state, update, restart, setView }) => {
  const en = language === 'en';
  const total = sim.steps.length;
  const finished = state.step >= total;
  const current = finished ? null : sim.steps[state.step];
  const [tried, setTried] = useState(false);
  useEffect(() => setTried(false), [state.step]);
  const currentRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [state.step]);

  const scene = sceneFor(sim, state);
  const sceneLabel = scene.meter ? `${scene.meter.label[language]}: ${displayText(scene.meter.text, language)}` : undefined;
  const record = current?.record;
  const value = record ? state.sim[record.id] : undefined;
  const check = record?.kind === 'reading' ? checkReading(record, value, state.v) : null;
  const canGoOn = !!current && state.did && (!record || recordOk(record, value, state.v));
  const setValue = (id: string, text: string) => update((s) => ({ ...s, sim: { ...s.sim, [id]: text } }));
  const next = () => {
    if (!canGoOn) {
      setTried(true);
      return;
    }
    update((s) => ({ ...s, step: s.step + 1, did: false }));
  };
  const simDone = labProgress(sim, state).simDone;
  const result = resultOf(sim, state.sim);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* The picture stays in view while the student scrolls the steps, so the display can be read beside the box to write it in. */}
      <div className="sticky top-16 md:static lg:sticky lg:top-32 z-10 -mx-4 px-4 pt-1 pb-2 bg-slate-50 shadow-[0_6px_8px_-6px_rgba(15,23,42,0.15)] md:shadow-none md:mx-0 md:px-0 md:pt-0 md:pb-0 md:bg-transparent lg:col-span-5 space-y-3">
        <div className="aspect-[4/3] max-w-[300px] sm:max-w-sm lg:max-w-none mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-xs">
          <LabSimScene spec={{ ...scene, meter: scene.meter ? { label: scene.meter.label[language], text: displayText(scene.meter.text, language) } : undefined }} label={sceneLabel} />
        </div>
        {scene.meter && (
          <p className="hidden lg:block text-xs text-slate-600">
            {en ? 'Read the number on the dark display and copy it exactly, with the same decimal places.' : 'Хар дэлгэц дээрх тоог уншаад, аравтын оронг нь яг адилхан хуулж бич.'}
          </p>
        )}
      </div>

      <div className="lg:col-span-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-700">
            {en ? 'Press the green button of each step in turn. ' : 'Алхам бүрийн ногоон товчийг дарааллаар нь дар. '}
            <span className="font-semibold tabular-nums">{en ? `Step ${Math.min(state.step + 1, total)} of ${total}` : `${Math.min(state.step + 1, total)}-р алхам (нийт ${total})`}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(en ? 'Start the simulation again with new numbers?' : 'Симуляцийг шинэ тоогоор дахин эхлүүлэх үү?')) restart();
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{en ? 'Start again' : 'Дахин эхлэх'}</span>
          </button>
        </div>

        <ol className="space-y-2">
          {sim.steps.map((step, i) => {
            if (i < state.step) {
              const rec = step.record;
              return (
                <li key={i} className="flex items-start gap-3 p-3 rounded-lg border border-emerald-200 bg-emerald-50/60 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-slate-700"><ChemText text={step.action[language]} /></div>
                    {rec && (
                      <div className="text-xs font-semibold text-emerald-900">
                        <ChemText text={lead(rec.label[language])} />{' '}
                        {rec.kind === 'reading' ? `${state.sim[rec.id]} ${unitText(rec.unit, language)}` : answerText(rec, state.sim[rec.id], language)}
                      </div>
                    )}
                  </div>
                </li>
              );
            }
            if (i > state.step) {
              return (
                <li key={i} className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-400">
                  <span className="w-5 h-5 rounded-full border border-slate-300 text-[11px] flex items-center justify-center shrink-0">{i + 1}</span>
                  <span><ChemText text={step.action[language]} /></span>
                </li>
              );
            }
            return (
              <li key={i} ref={currentRef} className="p-4 rounded-xl border-2 border-amber-400 bg-amber-50/70 space-y-3 shadow-sm">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-amber-800">
                  <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[11px] flex items-center justify-center">{i + 1}</span>
                  <span>{en ? 'Do this now' : 'Одоо үүнийг хий'}</span>
                </div>
                {!state.did ? (
                  <button
                    type="button"
                    onClick={() => update((s) => ({ ...s, did: true }))}
                    className="w-full text-left inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm"
                  >
                    <span aria-hidden="true">▶</span>
                    <span><ChemText text={step.action[language]} /></span>
                  </button>
                ) : (
                  <>
                    <div className="text-sm font-semibold text-slate-900"><ChemText text={step.action[language]} /></div>
                    <div className="p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-800">
                      <span className="font-semibold text-cyan-800">{en ? 'What happened: ' : 'Юу болов: '}</span>
                      <ChemText text={step.see(state.v)[language]} />
                    </div>
                    {record?.kind === 'reading' && (
                      <div className="space-y-1.5">
                        <label htmlFor={`sim-${record.id}`} className="block text-sm font-semibold text-slate-900">
                          {en ? 'Read the display and write it here: ' : 'Дэлгэцийг уншаад энд бич: '}
                          <ChemText text={record.label[language]} />
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id={`sim-${record.id}`}
                            inputMode="decimal"
                            autoComplete="off"
                            value={value ?? ''}
                            onChange={(e) => setValue(record.id, e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && next()}
                            className="w-36 px-3 py-2 text-base tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                          />
                          <span className="text-sm text-slate-700">{unitText(record.unit, language)}</span>
                          {check === 'ok' && <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-label={en ? 'Correct' : 'Зөв'} />}
                        </div>
                        {tried && check === 'dp' && (
                          <p className="text-xs text-amber-900">
                            {en
                              ? `The number is right, but write it with ${record.dp} decimal places, as the display shows.`
                              : `Тоо зөв, гэхдээ дэлгэц дээрх шиг ${record.dp} аравтын оронтой бич.`}
                          </p>
                        )}
                        {tried && (check === 'wrong' || check === 'empty') && (
                          <p className="text-xs text-amber-900">
                            {en ? 'This does not match the display. Look at the dark display again.' : 'Дэлгэцийн заалттай таарахгүй байна. Хар дэлгэцийг дахин хар.'}
                          </p>
                        )}
                      </div>
                    )}
                    {record?.kind === 'choice' && (
                      <ChoicePicker
                        rec={record}
                        language={language}
                        value={value}
                        onPick={(index) => setValue(record.id, String(index))}
                        verdict={value !== undefined && value !== '' ? choiceOk(record, value, state.v) : null}
                      />
                    )}
                    <button
                      type="button"
                      onClick={next}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold ${
                        canGoOn ? 'bg-cyan-700 hover:bg-cyan-800 text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <span>{i + 1 === total ? (en ? 'Finish the steps' : 'Алхмуудыг дуусгах') : en ? 'Next step' : 'Дараагийн алхам'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ol>

        {finished && (
          <div className="space-y-3">
            {sim.conclude && (
              <div className="p-4 rounded-xl border-2 border-amber-400 bg-amber-50/70 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">{en ? 'Your conclusion' : 'Таны дүгнэлт'}</div>
                {sim.conclude.map((rec) => (
                  <ChoicePicker
                    key={rec.id}
                    rec={rec}
                    language={language}
                    value={state.sim[rec.id]}
                    onPick={(index) => setValue(rec.id, String(index))}
                    verdict={state.sim[rec.id] !== undefined && state.sim[rec.id] !== '' ? choiceOk(rec, state.sim[rec.id], state.v) : null}
                  />
                ))}
              </div>
            )}
            {simDone && (
              <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>{en ? 'Simulation done' : 'Симуляц дууслаа'}</span>
                </div>
                {sim.result && (
                  <div className="text-sm text-emerald-950">
                    <ChemText text={sim.result.label[language]} />:{' '}
                    <b className="tabular-nums">{formatNumber(result, sim.result.dp)} {unitText(sim.result.unit, language)}</b>
                    {sim.result.aim && <div className="text-xs text-emerald-800 mt-0.5"><ChemText text={sim.result.aim[language]} /></div>}
                  </div>
                )}
                <p className="text-sm text-emerald-950">
                  {en
                    ? 'Now do the same steps for real in the lab, with your teacher’s permission.'
                    : 'Одоо багшийн зөвшөөрлөөр лабораторид яг эдгээр алхмыг бодитоор хий.'}
                </p>
                <button
                  type="button"
                  onClick={() => setView('real')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
                >
                  <span>{en ? 'Go to 2. Real experiment' : '2. Бодит туршилт руу'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const ChoicePicker: React.FC<{
  rec: SimChoice;
  language: Language;
  value: string | undefined;
  onPick: (index: number) => void;
  /** Whether the picked answer is right; null when nothing is picked or there is nothing to check against. */
  verdict: boolean | null;
}> = ({ rec, language, value, onPick, verdict }) => {
  const en = language === 'en';
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold text-slate-900 mb-1"><ChemText text={rec.label[language]} /></legend>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {rec.options.map((option, index) => {
          const picked = value === String(index);
          return (
            <label
              key={index}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer ${
                picked ? (verdict === false ? 'border-amber-400 bg-amber-100' : 'border-cyan-600 bg-cyan-50') : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <input type="radio" name={`choice-${rec.id}`} checked={picked} onChange={() => onPick(index)} className="accent-cyan-700" />
              <span><ChemText text={option[language]} /></span>
            </label>
          );
        })}
      </div>
      {verdict === true && (
        <p className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> {en ? 'Correct' : 'Зөв'}
        </p>
      )}
      {verdict === false && (
        <p className="text-xs text-amber-900">{en ? 'Not this one. Look at the picture again and choose another answer.' : 'Энэ биш. Зургийг дахин сайн хараад өөр хариу сонго.'}</p>
      )}
    </fieldset>
  );
};

// ---------- 2. real experiment ----------

const RealStage: React.FC<StageProps> = ({ language, practical, sim, state, update, setView }) => {
  const en = language === 'en';
  const progress = labProgress(sim, state);
  const result = resultOf(sim, state.real);
  const setValue = (id: string, text: string) => update((s) => ({ ...s, real: { ...s.real, [id]: text } }));
  const toggle = (i: number) =>
    update((s) => ({ ...s, realDone: s.realDone.includes(i) ? s.realDone.filter((d) => d !== i) : [...s.realDone, i] }));

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-950 space-y-2">
        <div className="flex items-center gap-2 font-bold">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>{en ? 'Before you start in the lab' : 'Лабораторид эхлэхийн өмнө'}</span>
        </div>
        <p>
          {en
            ? 'Start only with your teacher’s permission and wear your goggles. Do the same steps as in the simulation, tick each one when it is done, and write what you really measured and saw.'
            : 'Зөвхөн багшийн зөвшөөрлөөр эхэлж, нүдний шилээ зүү. Симуляцад хийсэн алхмуудаа яг адилхан хий, алхам бүрийг хийсний дараа тэмдэглэж, бодитоор хэмжсэн, ажигласан зүйлээ бич.'}
        </p>
        <ul className="list-disc pl-5 space-y-0.5 text-xs">
          {(en ? practical.safetyNotesEn : practical.safetyNotesMn).map((note, i) => (
            <li key={i}><ChemText text={note} /></li>
          ))}
        </ul>
      </div>

      <ol className="space-y-2">
        {sim.steps.map((step, i) => {
          const done = state.realDone.includes(i);
          const rec = step.record;
          return (
            <li key={i} className={`p-3 rounded-lg border ${done ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'} space-y-2`}>
              <label className="flex items-start gap-3 text-sm cursor-pointer">
                <input type="checkbox" checked={done} onChange={() => toggle(i)} className="mt-0.5 w-5 h-5 accent-emerald-700 shrink-0" />
                <span className={done ? 'text-slate-700' : 'text-slate-900'}>
                  <b className="tabular-nums">{i + 1}.</b> <ChemText text={step.action[language]} />
                </span>
              </label>
              {rec?.kind === 'reading' && (
                <div className="pl-8 flex flex-wrap items-center gap-2">
                  <label htmlFor={`real-${rec.id}`} className="text-xs font-semibold text-slate-700">
                    <ChemText text={rec.label[language]} />:
                  </label>
                  <input
                    id={`real-${rec.id}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={state.real[rec.id] ?? ''}
                    onChange={(e) => setValue(rec.id, e.target.value)}
                    placeholder={en ? 'my reading' : 'миний заалт'}
                    className="w-32 px-2.5 py-1.5 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />
                  <span className="text-xs text-slate-600">{unitText(rec.unit, language)}</span>
                </div>
              )}
              {rec?.kind === 'choice' && (
                <div className="pl-8">
                  <RealChoice rec={rec} language={language} value={state.real[rec.id]} onPick={(text) => setValue(rec.id, text)} />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {sim.conclude && (
        <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-600">{en ? 'Your conclusion from the real experiment' : 'Бодит туршилтаас гаргасан дүгнэлт'}</div>
          {sim.conclude.map((rec) => (
            <RealChoice key={rec.id} rec={rec} language={language} value={state.real[rec.id]} onPick={(text) => setValue(rec.id, text)} />
          ))}
        </div>
      )}

      {sim.result && Number.isFinite(result) && (
        <div className="p-3 rounded-lg border border-cyan-200 bg-cyan-50 text-sm text-cyan-950">
          <ChemText text={sim.result.label[language]} /> ({en ? 'real' : 'бодит'}): <b className="tabular-nums">{formatNumber(result, sim.result.dp)} {unitText(sim.result.unit, language)}</b>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!progress.realDone}
          onClick={() => setView('compare')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
        >
          <span>{en ? 'Go to 3. Compare' : '3. Харьцуулах руу'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        {!progress.realDone && (
          <span className="text-xs text-slate-600">
            {en ? 'Tick every step and fill in every reading and observation first.' : 'Эхлээд алхам бүрийг тэмдэглэж, бүх заалт, ажиглалтаа бөглө.'}
          </span>
        )}
      </div>
    </div>
  );
};

const RealChoice: React.FC<{ rec: SimChoice; language: Language; value: string | undefined; onPick: (value: string) => void }> = ({ rec, language, value, onPick }) => {
  const en = language === 'en';
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs">
      <span className="font-semibold text-slate-700"><ChemText text={lead(rec.label[language])} /></span>
      <select
        value={value ?? ''}
        onChange={(e) => onPick(e.target.value)}
        className="min-w-0 max-w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
      >
        <option value="">{en ? '— what I saw —' : '— миний ажигласан —'}</option>
        {rec.options.map((option, index) => (
          <option key={index} value={String(index)}>{option[language]}</option>
        ))}
      </select>
    </label>
  );
};

// ---------- 3. comparison ----------

const CompareStage: React.FC<StageProps> = ({ language, practical, sim, state, update, onNotebook }) => {
  const en = language === 'en';
  const progress = labProgress(sim, state);
  const records = simRecords(sim);
  const simResult = resultOf(sim, state.sim);
  const realResult = resultOf(sim, state.real);
  const realAnswers = Object.fromEntries(records.filter((r) => r.kind === 'choice').map((r) => [r.id, Number(state.real[r.id])]));
  const pointsTo = sim.unknown ? sim.unknown(realAnswers) : null;
  const conclusion = sim.conclude?.[0];
  const cell = 'px-3 py-2 text-left align-top';

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className={cell}>{en ? 'Quantity or observation' : 'Хэмжигдэхүүн, ажиглалт'}</th>
              <th className={cell}><span className="inline-flex items-center gap-1"><Monitor className="w-3.5 h-3.5" />{en ? 'Simulation' : 'Симуляц'}</span></th>
              <th className={cell}><span className="inline-flex items-center gap-1"><FlaskConical className="w-3.5 h-3.5" />{en ? 'Real' : 'Бодит'}</span></th>
              <th className={cell}>{en ? 'Difference' : 'Зөрүү'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((rec) => {
              const s = state.sim[rec.id];
              const r = state.real[rec.id];
              if (rec.kind === 'reading') {
                const sn = toNumber(s);
                const rn = toNumber(r);
                const both = Number.isFinite(sn) && Number.isFinite(rn);
                return (
                  <tr key={rec.id}>
                    <td className={cell}><ChemText text={rec.label[language]} /></td>
                    <td className={`${cell} tabular-nums`}>{s || '—'} {unitText(rec.unit, language)}</td>
                    <td className={`${cell} tabular-nums`}>{r || '—'} {unitText(rec.unit, language)}</td>
                    <td className={`${cell} tabular-nums text-slate-700`}>
                      {both ? `${signed(rn - sn, rec.dp)}${sn ? ` (${signed(((rn - sn) / sn) * 100, 1)}%)` : ''}` : '—'}
                    </td>
                  </tr>
                );
              }
              const same = s !== undefined && r !== undefined && s !== '' && r !== '' && s === r;
              return (
                <tr key={rec.id}>
                  <td className={cell}><ChemText text={rec.label[language]} /></td>
                  <td className={cell}><ChemText text={answerText(rec, s, language)} /></td>
                  <td className={cell}><ChemText text={answerText(rec, r, language)} /></td>
                  <td className={cell}>
                    {sim.unknown ? (
                      <span className="text-xs text-slate-500">{en ? 'different sample' : 'өөр сорьц'}</span>
                    ) : same ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-semibold"><CheckCircle2 className="w-3.5 h-3.5" />{en ? 'same' : 'таарсан'}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 text-xs font-semibold"><XCircle className="w-3.5 h-3.5" />{en ? 'different' : 'ялгаатай'}</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {sim.result && (
              <tr className="bg-cyan-50/70 font-semibold">
                <td className={cell}><ChemText text={sim.result.label[language]} /></td>
                <td className={`${cell} tabular-nums`}>{formatNumber(simResult, sim.result.dp)} {unitText(sim.result.unit, language)}</td>
                <td className={`${cell} tabular-nums`}>{formatNumber(realResult, sim.result.dp)} {unitText(sim.result.unit, language)}</td>
                <td className={`${cell} tabular-nums`}>
                  {Number.isFinite(simResult) && Number.isFinite(realResult) && simResult
                    ? `${signed(realResult - simResult, sim.result.dp)} (${signed(((realResult - simResult) / Math.abs(simResult)) * 100, 1)}%)`
                    : '—'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {sim.unknown && conclusion && (
        <div className={`p-3 rounded-lg border text-sm ${pointsTo !== null && String(pointsTo) === state.real[conclusion.id] ? 'border-emerald-300 bg-emerald-50 text-emerald-950' : 'border-amber-300 bg-amber-50 text-amber-950'}`}>
          {en
            ? 'Your real sample can be a different one from the simulation’s. What matters is that your conclusion fits what you saw. '
            : 'Бодит сорьц тань симуляцийнхаас өөр байж болно. Гол нь дүгнэлт тань ажигласан зүйлтэйгээ таарах ёстой. '}
          {pointsTo === null ? (
            en ? 'Your real observations do not match any one answer: check them with your teacher.' : 'Бодит ажиглалт тань аль нэг хариутай бүрэн таарахгүй байна: багштайгаа шалга.'
          ) : (
            <>
              {en ? 'Your real observations point to ' : 'Таны бодит ажиглалт '}
              <b><ChemText text={conclusion.options[pointsTo][language]} /></b>
              {en ? '; your conclusion is ' : '-г заана; таны дүгнэлт '}
              <b><ChemText text={answerText(conclusion, state.real[conclusion.id], language)} /></b>
              {String(pointsTo) === state.real[conclusion.id] ? (en ? ' ✓' : ' ✓ таарч байна.') : en ? ': they do not agree.' : ': таарахгүй байна.'}
            </>
          )}
        </div>
      )}

      <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
        <label htmlFor="lab-reason" className="block text-sm font-bold text-slate-900">
          {en ? 'Why are the simulation and the real result different?' : 'Симуляц ба бодит үр дүн яагаад ялгаатай гарсан бэ?'}
        </label>
        <p className="text-xs text-slate-600">
          {en
            ? 'Think about: how precise your apparatus is, heat or gas lost, overshooting the end-point, reading a scale, the purity and concentration of the reagents. Then say how you would improve the experiment.'
            : 'Бодох санаа: багажийн нарийвчлал, дулаан эсвэл хий алдагдах, төгсгөлийн цэгийг хэтрүүлэх, хуваарь унших, урвалжийн цэвэр байдал ба концентраци. Дараа нь туршилтаа хэрхэн сайжруулахаа бич.'}
        </p>
        <textarea
          id="lab-reason"
          rows={4}
          value={state.reason}
          onChange={(e) => update((s) => ({ ...s, reason: e.target.value }))}
          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
        />
        <details className="text-xs text-slate-600">
          <summary className="cursor-pointer font-semibold text-cyan-800">{en ? 'Common error sources in this practical' : 'Энэ туршилтын түгээмэл алдааны эх үүсвэр'}</summary>
          <ul className="list-disc pl-5 mt-1 space-y-0.5">
            {(en ? practical.evaluationEn : practical.evaluationMn).map((item, i) => (
              <li key={i}><ChemText text={item} /></li>
            ))}
          </ul>
        </details>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!progress.compareDone}
          onClick={onNotebook}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
        >
          <FileEdit className="w-4 h-4" />
          <span>{en ? 'Copy into the Lab Notebook for your teacher' : 'Цахим дэвтэрт хуулж багшид илгээх'}</span>
        </button>
        <span className="text-xs text-slate-600">
          {progress.compareDone
            ? en
              ? 'Your simulation, real readings, comparison and explanation all go into the notebook. Send it to your teacher from there.'
              : 'Симуляц, бодит заалт, харьцуулалт, тайлбар тань бүгд дэвтэрт орно. Тэндээс багшдаа илгээнэ.'
            : en
              ? 'Write at least one sentence about why the results differ.'
              : 'Үр дүн яагаад ялгаатайг дор хаяж нэг өгүүлбэрээр бич.'}
        </span>
      </div>
    </div>
  );
};

// ---------- the three parts together ----------

interface StageProps {
  language: Language;
  practical: PracticalExperiment;
  sim: LessonSim;
  state: LabState;
  update: (change: (s: LabState) => LabState) => void;
  restart: () => void;
  setView: (view: LabView) => void;
  onNotebook: () => void;
}

export const LessonLab: React.FC<StageProps & { view: Exclude<LabView, 'lesson'>; staff: boolean }> = (props) => {
  const { language, sim, state, view, staff } = props;
  const en = language === 'en';
  const done = labProgress(sim, state);
  const locked = !staff && ((view === 'real' && !done.simDone) || (view === 'compare' && !done.realDone));
  const titles = {
    sim: { en: '1. Simulation: do the experiment on screen', mn: '1. Симуляц: туршилтаа дэлгэц дээр хий', icon: Monitor },
    real: { en: '2. Real experiment: do it in the lab', mn: '2. Бодит туршилт: лабораторид хий', icon: FlaskConical },
    compare: { en: '3. Compare the simulation and the real result', mn: '3. Симуляц ба бодит үр дүнг харьцуул', icon: Scale },
  }[view];
  const Icon = titles.icon;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
          <Icon className="w-5 h-5 text-cyan-700" />
          <span>{en ? titles.en : titles.mn}</span>
        </h3>
        <Stages language={language} view={view} done={done} />
      </div>
      {locked ? (
        <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 flex flex-col items-start gap-3">
          <div className="inline-flex items-center gap-2 font-semibold">
            <Lock className="w-4 h-4 text-slate-500" />
            <span>
              {view === 'real'
                ? en ? 'Finish the simulation first.' : 'Эхлээд симуляцаа дуусга.'
                : en ? 'Finish the real experiment first.' : 'Эхлээд бодит туршилтаа дуусга.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => props.setView(view === 'real' ? 'sim' : 'real')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white text-sm font-semibold"
          >
            <span>{view === 'real' ? (en ? 'Go to 1. Simulation' : '1. Симуляц руу') : en ? 'Go to 2. Real experiment' : '2. Бодит туршилт руу'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : view === 'sim' ? (
        <SimStage {...props} />
      ) : view === 'real' ? (
        <RealStage {...props} />
      ) : (
        <CompareStage {...props} />
      )}
    </div>
  );
};
