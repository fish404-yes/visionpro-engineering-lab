import assert from 'node:assert/strict';
import test from 'node:test';
import {
  composeBondPose, currentCycle, defaultBondTarget, lowerFlange, nominalFlange,
  relativeBondPose, simulateBond, solveBond,
} from '../src/domain/bond-alignment.ts';

function close(actual: number | undefined, expected: number) {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
}

test('maps both camera observations into Base and transports the held part from lower exposure to prebond', () => {
  const run = simulateBond(defaultBondTarget, 'normal');
  close(run.upper.x, 515);
  close(run.upper.y, 209);
  close(run.upper.angle, 22);
  close(run.lower.angle, -4);
  close(run.carried.x, 26);
  close(run.carried.y, 9);
  close(run.carried.angle, 6);
  close(run.before.x, 516.4944118786);
  close(run.before.y, 202.5309132436);
  close(run.before.angle, 14);
});

test('finds a corrected flange whose carried datum matches the target in all three coordinates', () => {
  const run = simulateBond(defaultBondTarget, 'normal');
  assert.equal(run.reason, null);
  close(run.aligned.x, run.upper.x);
  close(run.aligned.y, run.upper.y);
  close(run.aligned.angle, run.upper.angle);
  close(run.output?.x, 0.4879321080);
  close(run.output?.y, 3.1820734853);
  close(run.output?.angle, 8);
  close(run.referenceDelta.x, -1.4944118786);
  close(run.referenceDelta.y, 6.4690867564);
  close(run.naiveError, 3.8385080338);
});

test('makes the direct datum difference and the flange difference agree when no rotation is required', () => {
  const run = simulateBond({ ...defaultBondTarget, angle: 14 }, 'normal');
  close(run.delta.x, run.referenceDelta.x);
  close(run.delta.y, run.referenceDelta.y);
  close(run.delta.angle, 0);
  close(run.naiveError, 0);
});

test('round trips Base through lower exposure and wraps a short angle across ±180 degrees', () => {
  const local = { x: 26, y: 9, angle: 6 };
  const back = relativeBondPose(lowerFlange, composeBondPose(lowerFlange, local));
  close(back.x, local.x); close(back.y, local.y); close(back.angle, local.angle);
  const turn = solveBond({ ...nominalFlange, angle: 179 }, { x: 0, y: 0, angle: 0 }, { x: 500, y: 190, angle: -179 });
  close(turn.delta.angle, 2);
});

test('rejects mismatched cycles, unbound exposure pose and unverified lower camera handedness', () => {
  const stale = simulateBond(defaultBondTarget, 'lower-old');
  assert.equal(stale.lowerCycle, currentCycle - 1);
  assert.match(stale.reason ?? '', /周期/);
  assert.equal(stale.output, null);
  const live = simulateBond(defaultBondTarget, 'upper-live');
  assert.match(live.reason ?? '', /曝光绑定/);
  assert.equal(live.output, null);
  const mirrored = simulateBond(defaultBondTarget, 'mirror');
  close(mirrored.lower.angle, -176);
  assert.match(mirrored.reason ?? '', /轴向/);
  assert.equal(mirrored.output, null);
});

test('blocks a large correction even with valid observations, and rejects out-of-range Base goals', () => {
  const large = simulateBond({ ...defaultBondTarget, angle: 50 }, 'normal');
  assert.match(large.reason ?? '', /补偿超出/);
  assert.equal(large.output, null);
  const far = simulateBond({ ...defaultBondTarget, x: 850 }, 'normal');
  assert.match(far.reason ?? '', /Base XY/);
  assert.equal(far.output, null);
});
