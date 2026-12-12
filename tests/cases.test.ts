import assert from 'node:assert/strict';
import test from 'node:test';
import { caseIds, checkBlank, drills, isCase } from '../src/content/cases.ts';
import { emptyProgress, mergeProgress, parseProgress } from '../src/domain/progress.ts';

test('2D case progress survives import and is independent of lesson and guide credit', () => {
  const read = (caseChecks?: unknown) => parseProgress(JSON.stringify({ ...emptyProgress, caseChecks }));
  assert.deepEqual(read().caseChecks, []);
  const merged = mergeProgress(read(['05-1']), read(['05-1','06-4','06-4']));
  assert.deepEqual(merged.caseChecks, ['05-1','06-4']);
  assert.deepEqual(merged.guideChecks, []);
  assert.deepEqual(merged.lessons, {});
  for (const bad of [null, ['01-1'], ['05-5'], [1], ['05-1 ']]) assert.throws(() => read(bad));
});

test('each case has a single, case-sensitive C# blank', () => {
  assert.equal(isCase('toString'), false);
  assert.deepEqual(caseIds, ['05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15']);
  for (const id of caseIds) {
    const { code, answer } = drills[id];
    assert.equal(code.split('___').length, 2);
    assert.ok(checkBlank(id, ' ' + answer));
    assert.ok(!checkBlank(id, answer + ';'));
  }
  assert.ok(!checkBlank('05', 'getpose'));
});
