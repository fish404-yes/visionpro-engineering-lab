import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateDualMark, placeMarks, taughtDirection, taughtSpacing, type MarkReading } from '../src/domain/dual-mark.ts';
import { defaultInputs, evaluatePick } from '../src/domain/pick.ts';

const request = 102;
function observations(relative = 24, spacing = taughtSpacing) {
  const pair = placeMarks(defaultInputs.mark, taughtDirection + relative, spacing);
  const a: MarkReading = { point: pair.a, identity: 'A', request, score: 0.95 };
  const b: MarkReading = { point: pair.b, identity: 'B', request, score: 0.93 };
  return [a, b] as const;
}
function near(actual: number | undefined | null, expected: number) {
  assert.ok(actual != null && Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
}

test('derives relative midpoint and angle against the nonzero taught pose and matches lesson 09 Base output', () => {
  const run = evaluateDualMark(...observations(), request, true);
  assert.equal(run.reason, null);
  near(run.observed?.angle, 36);
  near(run.observed?.spacing, 120);
  near(run.relative?.translation.x, 62);
  near(run.relative?.translation.y, -33);
  near(run.relative?.angle, 24);
  const expected = evaluatePick(defaultInputs);
  near(run.grip?.x, expected.candidate?.pixel.x ?? NaN);
  near(run.grip?.y, expected.candidate?.pixel.y ?? NaN);
  near(run.output?.x, 515.8247769875921);
  near(run.output?.y, 195.54360225530843);
  near(run.output?.angle, -24);
});

test('normalizes the relative angle across ±180 degrees while the Base yaw limit still applies', () => {
  const run = evaluateDualMark(...observations(170), request, true);
  near(run.observed?.angle, -178);
  near(run.relative?.angle, 170);
  assert.equal(run.output, null);
  assert.match(run.reason ?? '', /偏航/);
});

test('rejects swapped identities even when the midpoint and distance are unchanged', () => {
  const [a, b] = observations();
  const normal = evaluateDualMark(a, b, request, true);
  const wrong = evaluateDualMark(b, a, request, true);
  assert.deepEqual(wrong.observed?.middle, normal.observed?.middle);
  near(wrong.observed?.spacing, 120);
  near(wrong.observed?.angle, -144);
  assert.match(wrong.reason ?? '', /点序/);
  assert.equal(wrong.relative, null);
  assert.equal(wrong.grip, null);
  assert.equal(wrong.output, null);
});

test('withholds the pose for either missing mark or a mixed request', () => {
  const [a, b] = observations();
  for (const [first, second] of [[null, b], [a, null]] as const) {
    const run = evaluateDualMark(first, second, request, true);
    assert.match(run.reason ?? '', /漏检/);
    assert.equal(run.observed, null);
    assert.equal(run.output, null);
  }
  const mixed = evaluateDualMark(a, { ...b, request: 101 }, request, true);
  assert.match(mixed.reason ?? '', /采集请求/);
  assert.equal(mixed.output, null);
});

test('treats spacing as a gate and holds the grip fixed at either valid spacing boundary', () => {
  const nominal = evaluateDualMark(...observations(), request, true);
  for (const spacing of [114, 126]) {
    const valid = evaluateDualMark(...observations(24, spacing), request, true);
    assert.equal(valid.reason, null);
    near(valid.grip?.x, nominal.grip?.x ?? NaN);
    near(valid.grip?.y, nominal.grip?.y ?? NaN);
  }
  for (const spacing of [0, 113, 127]) {
    const invalid = evaluateDualMark(...observations(24, spacing), request, true);
    assert.match(invalid.reason ?? '', /间距异常/);
    assert.equal(invalid.grip, null);
    assert.equal(invalid.output, null);
  }
});

test('checks score for each mark and enforces the shared station readiness', () => {
  const [a, b] = observations();
  const low = evaluateDualMark(a, { ...b, score: 0.7 }, request, true);
  assert.match(low.reason ?? '', /分数/);
  assert.equal(low.output, null);
  const unready = evaluateDualMark(a, b, request, false);
  assert.match(unready.reason ?? '', /握手/);
  assert.equal(unready.output, null);
});
