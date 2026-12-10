import assert from 'node:assert/strict';
import test from 'node:test';
import { baseToPixel, defaultInputs, evaluatePick, getExerciseCredit, limits, pixelToBase, rotateOffset, wrapAngle } from '../src/domain/pick.ts';

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' differs from ' + expected);
}

test('rotates a taught offset about the current template origin', () => {
  const offset = { x: 40, y: 15 };
  const clockwise = rotateOffset(offset, 90);
  close(clockwise.x, -15);
  close(clockwise.y, 40);
  const counterclockwise = rotateOffset(offset, -90);
  close(counterclockwise.x, 15);
  close(counterclockwise.y, -40);
});

test('maps the calibration anchor and reverses the vertical axis', () => {
  assert.deepEqual(pixelToBase({ x: 320, y: 240 }, 0.2), { x: 500, y: 200 });
  const pixel = { x: 380, y: 260 };
  const base = pixelToBase(pixel, 0.2);
  assert.deepEqual(base, { x: 512, y: 196 });
  assert.deepEqual(baseToPixel(base, 0.2), pixel);
});

test('normalizes signed angle across a full wrap', () => {
  assert.equal(wrapAngle(180), -180);
  assert.equal(wrapAngle(-181), 179);
  assert.equal(wrapAngle(720), 0);
  assert.equal(wrapAngle(-725), -5);
});

test('default simulation agrees with an independent numeric reference', () => {
  const run = evaluatePick(defaultInputs);
  assert.ok(run.candidate && run.output);
  close(run.candidate.pixel.x, 399.12388493796067);
  close(run.candidate.pixel.y, 262.2819887234578);
  close(run.output.x, 515.8247769875921);
  close(run.output.y, 195.54360225530843);
  assert.equal(run.output.angle, -24);
  assert.equal(getExerciseCredit(run), 'nominal');
});

test('moving the taught origin changes only the offset relative to the taught position', () => {
  const initial = evaluatePick(defaultInputs);
  const changed = evaluatePick({ ...defaultInputs, taught: { x: defaultInputs.taught.x + 10, y: defaultInputs.taught.y - 5 } });
  assert.ok(initial.candidate && changed.candidate);
  assert.deepEqual(initial.output, changed.output);
  close(changed.candidate.fromTeach.x, initial.candidate.fromTeach.x - 10);
  close(changed.candidate.fromTeach.y, initial.candidate.fromTeach.y + 5);
});

test('accepts the exact score and motion boundaries', () => {
  const run = evaluatePick({
    ...defaultInputs, mark: { x: 470, y: 365, angle: 45 }, offset: { x: 0, y: 0 }, score: limits.minScore,
  });
  assert.deepEqual(run.output, { x: 530, y: 175, angle: -45 });
});

test('blocks out-of-bounds and stale candidates independently', () => {
  const bounds = evaluatePick({ ...defaultInputs, mark: { ...defaultInputs.mark, x: 510 } });
  const stale = evaluatePick({ ...defaultInputs, fresh: false });
  assert.ok(bounds.candidate && stale.candidate);
  assert.equal(bounds.output, null);
  assert.equal(stale.output, null);
  assert.equal(getExerciseCredit(bounds), 'bounds');
  assert.equal(getExerciseCredit(stale), 'stale');
});

test('blocks multiple failures without awarding a single-fault exercise', () => {
  const run = evaluatePick({ ...defaultInputs, score: 0.2, fresh: false, ready: false });
  assert.equal(run.output, null);
  assert.deepEqual(run.checks.filter((check) => !check.passed).map((check) => check.id), ['frame', 'score', 'ready']);
  assert.equal(getExerciseCredit(run), null);
});

test('rejects missing templates, invalid model inputs and unsafe yaw', () => {
  assert.equal(evaluatePick({ ...defaultInputs, found: false }).candidate, null);
  assert.equal(evaluatePick({ ...defaultInputs, scale: 0 }).candidate, null);
  assert.equal(evaluatePick({ ...defaultInputs, scale: Infinity }).output, null);
  assert.equal(evaluatePick({ ...defaultInputs, score: NaN }).output, null);
  const angled = evaluatePick({ ...defaultInputs, mark: { ...defaultInputs.mark, angle: 46 } });
  assert.equal(angled.checks.find(({ id }) => id === 'yaw')?.passed, false);
  assert.equal(angled.output, null);
});

test('rejects a pick outside the pixel field even when it falls inside Base limits', () => {
  const run = evaluatePick({
    ...defaultInputs, scale: 0.05, mark: { x: 625, y: 240, angle: 0 }, offset: { x: 25, y: 0 },
  });
  assert.equal(run.checks.find(({ id }) => id === 'workspace')?.passed, true);
  assert.equal(run.checks.find(({ id }) => id === 'image')?.passed, false);
  assert.equal(run.output, null);
});
