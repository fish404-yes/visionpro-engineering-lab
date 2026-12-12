import assert from 'node:assert/strict';
import test from 'node:test';
import { allLessons, publishedIds } from '../src/content/catalog.ts';
import { emptyProgress, mergeProgress, parseProgress, type Progress } from '../src/domain/progress.ts';

const oldDate = '2026-12-10T10:00:00.000Z';
const newDate = '2026-12-10T11:00:00.000Z';
const first: Progress = {
  ...emptyProgress,
  lastLesson: { id: '01', at: oldDate },
  lessons: { '01': { completedAt: oldDate, quiz: { correct: 2, total: 3, at: oldDate } } },
  labChecks: ['nominal'],
};
const second: Progress = {
  ...emptyProgress,
  lastLesson: { id: '03', at: newDate },
  lessons: { '01': { completedAt: null, quiz: { correct: 3, total: 3, at: newDate } } },
  labChecks: ['stale', 'nominal'],
};

test('exposes all 22 lessons with 01–17 available', () => {
  assert.deepEqual(allLessons.map(({ id }) => id), Array.from({ length: 22 }, (_, index) => String(index + 1).padStart(2, '0')));
  assert.deepEqual(publishedIds, ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17']);
});

test('merges lesson 04 into first-release learning records', () => {
  const firstRelease = parseProgress(JSON.stringify(first));
  const newLesson = parseProgress(JSON.stringify({
    ...emptyProgress,
    lastLesson: { id: '04', at: newDate },
    lessons: { '04': { completedAt: newDate, quiz: { correct: 4, total: 4, at: newDate } } },
  }));
  const combined = mergeProgress(firstRelease, newLesson);
  assert.deepEqual(combined.lessons['01'], first.lessons['01']);
  assert.equal(combined.lessons['04']?.quiz?.correct, 4);
  assert.equal(combined.lastLesson?.id, '04');
  assert.deepEqual(combined.labChecks, first.labChecks);
});

test('exports learning progress that parses back into the same values', () => {
  assert.deepEqual(parseProgress(JSON.stringify(first)), first);
  assert.deepEqual(parseProgress(JSON.stringify(emptyProgress)), emptyProgress);
});

test('merges completion, latest quiz, latest lesson and experiment checks', () => {
  const combined = mergeProgress(first, second);
  assert.equal(combined.lessons['01']?.completedAt, oldDate);
  assert.deepEqual(combined.lessons['01']?.quiz, second.lessons['01']?.quiz);
  assert.deepEqual(combined.lastLesson, second.lastLesson);
  assert.deepEqual(combined.labChecks, ['nominal', 'stale']);
  assert.equal(mergeProgress(combined, first).lessons['01']?.quiz?.correct, 3);
});

test('rejects invalid JSON and unrelated or future-version data', () => {
  assert.throws(() => parseProgress('{'));
  assert.throws(() => parseProgress(JSON.stringify({ ...first, version: 2 })));
  assert.throws(() => parseProgress(JSON.stringify({ ...first, format: 'unknown' })));
});

test('rejects unlisted lessons, impossible quiz scores and invalid dates', () => {
  assert.throws(() => parseProgress(JSON.stringify({ ...first, lastLesson: { id: '22', at: oldDate } })));
  assert.throws(() => parseProgress(JSON.stringify({ ...first, lessons: { '01': { completedAt: null, quiz: { correct: 4, total: 3, at: oldDate } } } })));
  assert.throws(() => parseProgress(JSON.stringify({ ...first, lastLesson: { id: '01', at: '2026-02-30T10:00:00.000Z' } })));
  assert.throws(() => parseProgress(JSON.stringify({ ...first, labChecks: ['unknown'] })));
});

test('normalizes repeated checks in an imported record', () => {
  const incoming = parseProgress(JSON.stringify({ ...second, labChecks: ['nominal', 'nominal', 'stale'] }));
  assert.deepEqual(incoming.labChecks, ['nominal', 'stale']);
});
