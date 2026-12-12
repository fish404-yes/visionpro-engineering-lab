import { isCredit } from './training-track.ts';
import { isCaseCheck } from '../content/cases.ts';
import { isPublished, type PublishedId } from '../content/catalog.ts';
import { isGuideId, type GuideId } from '../content/quick-start.ts';
import { exercises, type ExerciseId } from './pick.ts';

export const progressKey = 'visionpro-engineering-lab:progress:v1';
export const progressFormat = 'visionpro-engineering-lab';

interface QuizRecord {
  correct: number;
  total: number;
  at: string;
}

interface LessonRecord {
  completedAt: string | null;
  quiz: QuizRecord | null;
}

export interface Progress {
  format: typeof progressFormat;
  version: 1;
  lastLesson: { id: PublishedId; at: string } | null;
  lessons: Partial<Record<PublishedId, LessonRecord>>;
  labChecks: ExerciseId[];
  guideChecks: GuideId[];
  caseChecks: string[];
  trainingChecks: string[];
  trainingMistakes: string[];
}

export const emptyProgress: Progress = {
  caseChecks: [],
  trainingChecks: [], trainingMistakes: [],
  format: progressFormat, version: 1, lastLesson: null, lessons: {}, labChecks: [], guideChecks: [],
};

export const emptyLessonRecord: LessonRecord = { completedAt: null, quiz: null };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

function parseQuiz(input: unknown): QuizRecord | null {
  if (input === null) return null;
  if (!record(input) || typeof input.correct !== 'number' || typeof input.total !== 'number'
    || !Number.isInteger(input.correct) || !Number.isInteger(input.total)
    || input.total <= 0 || input.correct < 0 || input.correct > input.total || !isTimestamp(input.at)) {
    throw new Error('测验记录格式有误。');
  }
  return { correct: input.correct, total: input.total, at: input.at };
}

export function parseProgress(text: string): Progress {
  const input: unknown = JSON.parse(text);
  if (!record(input) || input.format !== progressFormat || input.version !== 1
    || !record(input.lessons) || !Array.isArray(input.labChecks)) {
    throw new Error('请导入本站导出的第 1 版学习记录。');
  }

  const last = input.lastLesson;
  let lastLesson: Progress['lastLesson'] = null;
  if (last !== null) {
    if (!record(last) || typeof last.id !== 'string' || !isPublished(last.id) || !isTimestamp(last.at)) {
      throw new Error('上次学习位置格式有误。');
    }
    lastLesson = { id: last.id, at: last.at };
  }

  const lessons: Progress['lessons'] = {};
  for (const [id, lesson] of Object.entries(input.lessons)) {
    if (!isPublished(id) || !record(lesson)
      || (lesson.completedAt !== null && !isTimestamp(lesson.completedAt))) {
      throw new Error('课程记录格式有误。');
    }
    lessons[id] = { completedAt: lesson.completedAt, quiz: parseQuiz(lesson.quiz) };
  }

  const recordedChecks = input.labChecks;
  const labChecks = exercises.map(({ id }) => id).filter((id) => recordedChecks.includes(id));
  if (recordedChecks.some((item) => !labChecks.some((id) => id === item))) {
    throw new Error('实验记录格式有误。');
  }
  // Backups from before the guided exercises have no guideChecks field.
  const checks = input.guideChecks === undefined ? [] : input.guideChecks;
  if (!Array.isArray(checks) || !checks.every(isGuideId)) throw new Error('跟练记录格式有误。');
  const cases = input.caseChecks === undefined ? [] : input.caseChecks;
  if (!Array.isArray(cases) || !cases.every(isCaseCheck)) throw new Error('2D 案例记录格式有误。');
  function credits(field: unknown) {
    if (field === undefined) return [];
    if (!Array.isArray(field) || !field.every(isCredit)) throw new Error('脚本和工程训练记录格式有误。');
    return [...new Set(field)];
  }
  return { ...emptyProgress, lastLesson, lessons, labChecks, guideChecks: [...new Set(checks)], caseChecks: [...new Set(cases)],
    trainingChecks: credits(input.trainingChecks), trainingMistakes: credits(input.trainingMistakes) };
}

function latest<T extends { at: string }>(left: T | null, right: T | null): T | null {
  if (!left) return right;
  return right && right.at > left.at ? right : left;
}

export function mergeProgress(local: Progress, incoming: Progress): Progress {
  const lessons = { ...local.lessons };
  for (const [id, next] of Object.entries(incoming.lessons)) {
    if (!isPublished(id)) continue;
    const previous = lessons[id] ?? emptyLessonRecord;
    lessons[id] = {
      completedAt: previous.completedAt && next.completedAt
        ? (previous.completedAt < next.completedAt ? previous.completedAt : next.completedAt)
        : previous.completedAt ?? next.completedAt,
      quiz: latest(previous.quiz, next.quiz),
    };
  }
  return {
    ...emptyProgress,
    lessons,
    lastLesson: latest(local.lastLesson, incoming.lastLesson),
    labChecks: [...new Set([...local.labChecks, ...incoming.labChecks])],
    guideChecks: [...new Set([...local.guideChecks, ...incoming.guideChecks])],
    caseChecks: [...new Set([...local.caseChecks, ...incoming.caseChecks])],
    trainingChecks: [...new Set([...local.trainingChecks, ...incoming.trainingChecks])],
    trainingMistakes: [...new Set([...incoming.trainingMistakes, ...local.trainingMistakes])],
  };
}
