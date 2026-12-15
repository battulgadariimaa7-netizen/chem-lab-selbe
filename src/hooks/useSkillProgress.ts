import { useEffect, useState } from 'react';
import { SkillProgress, blankProgress } from '../exams/examSkills';

// What a student has done with the skills checklist of each Exam Practice paper or practical lesson, kept for the
// browser session, so on a shared school computer the next student, who opens the browser again, starts afresh.
export const useSkillProgress = (storageKey: string, id: string) => {
  const [store, setStore] = useState<Record<string, SkillProgress>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) || '{}') as Record<string, SkillProgress>;
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(store));
    } catch {
      // Without storage the checklist lasts until the page is reloaded.
    }
  }, [storageKey, store]);

  const progress = store[id] ?? blankProgress();
  const update = (change: (current: SkillProgress) => SkillProgress) =>
    setStore((all) => ({ ...all, [id]: change(all[id] ?? blankProgress()) }));
  return [progress, update] as const;
};
