import { useSyncExternalStore } from 'react';
import type { PublishedId } from '../content/catalog';
import type { GuideId } from '../content/quick-start';
import type { ExerciseId } from './pick';
import { emptyLessonRecord, emptyProgress, mergeProgress, parseProgress, progressKey, type Progress } from './progress';

function readStorage() {
  try {
    const raw = localStorage.getItem(progressKey);
    return { raw, available: true };
  } catch {
    return { raw: null, available: false };
  }
}

function tryParse(raw: string | null): Progress | null {
  try {
    return raw ? parseProgress(raw) : null;
  } catch {
    return null;
  }
}

const initial = readStorage();
let snapshot = { progress: tryParse(initial.raw) ?? emptyProgress, saved: initial.available };
const listeners = new Set<() => void>();

function publish(progress: Progress, saved: boolean) {
  snapshot = { progress, saved };
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key !== progressKey) return;
  const incoming = tryParse(event.newValue);
  if (incoming) publish(mergeProgress(snapshot.progress, incoming), true);
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}

function update(change: (progress: Progress) => Progress) {
  const incoming = tryParse(readStorage().raw);
  const current = incoming ? mergeProgress(snapshot.progress, incoming) : snapshot.progress;
  const next = change(current);
  let saved = true;
  try {
    localStorage.setItem(progressKey, JSON.stringify(next));
  } catch {
    saved = false;
  }
  publish(next, saved);
}

export const useProgress = () => useSyncExternalStore(subscribe, () => snapshot);

export function visitLesson(id: PublishedId) {
  if (snapshot.progress.lastLesson?.id === id) return;
  update((progress) => ({ ...progress, lastLesson: { id, at: new Date().toISOString() } }));
}

export function completeLesson(id: PublishedId) {
  update((progress) => {
    const previous = progress.lessons[id] ?? emptyLessonRecord;
    return {
      ...progress,
      lessons: { ...progress.lessons, [id]: { ...previous, completedAt: previous.completedAt ?? new Date().toISOString() } },
    };
  });
}

export function recordQuiz(id: PublishedId, correct: number, total: number) {
  update((progress) => ({
    ...progress,
    lessons: {
      ...progress.lessons,
      [id]: { ...emptyLessonRecord, ...progress.lessons[id], quiz: { correct, total, at: new Date().toISOString() } },
    },
  }));
}

export function recordExercise(id: ExerciseId) {
  update((progress) => ({ ...progress, labChecks: [...new Set([...progress.labChecks, id])] }));
}

export function recordTraining(key: string, passed: boolean) {
  const field = passed ? 'trainingChecks' : 'trainingMistakes';
  if (snapshot.progress[field].includes(key)) return;
  update(progress => ({ ...progress, [field]: [...new Set([key, ...progress[field]])] }));
}

export function recordCaseCheck(key: string) {
  if (!snapshot.progress.caseChecks.includes(key)) {
    update(progress => ({ ...progress, caseChecks: [...new Set([...progress.caseChecks, key])] }));
  }
}

export function recordGuideCheck(id: GuideId) {
  if (snapshot.progress.guideChecks.includes(id)) return;
  update((progress) => ({ ...progress, guideChecks: [...new Set([...progress.guideChecks, id])] }));
}

export function importProgress(imported: Progress) {
  update((progress) => mergeProgress(progress, imported));
  return snapshot.saved;
}
