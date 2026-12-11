import assert from 'node:assert/strict';
import test from 'node:test';
import { eccentricPivot, evaluateRotation } from '../src/domain/rotation-compensation.ts';

const midpoint = { x: 0, y: 0 };
function near(value: number | null | undefined, expected: number) {
  assert.ok(value != null && Math.abs(value - expected) < 1e-9, `${value} != ${expected}`);
}

test('wraps in both directions at the ±180 degree boundary and reverses the Base yaw for the demo', () => {
  const forward = evaluateRotation(179, -179, eccentricPivot, true);
  assert.equal(forward.raw, -358);
  assert.equal(forward.delta, 2);
  assert.equal(forward.output?.angle, -2);
  const reverse = evaluateRotation(-179, 179, eccentricPivot, true);
  assert.equal(reverse.raw, 358);
  assert.equal(reverse.delta, -2);
  assert.equal(reverse.output?.angle, 2);
});

test('matches the lesson 10 grip and Base pose using either consistently mapped product center', () => {
  const centered = evaluateRotation(12, 36, midpoint, true);
  const eccentric = evaluateRotation(12, 36, eccentricPivot, true);
  assert.notDeepEqual(eccentric.pivot, centered.pivot);
  near(eccentric.grip?.x, 399.1238849380);
  near(eccentric.grip?.y, 262.2819887235);
  near(eccentric.grip?.x, centered.grip?.x ?? NaN);
  near(eccentric.grip?.y, centered.grip?.y ?? NaN);
  near(eccentric.output?.x, 515.8247769876);
  near(eccentric.output?.y, 195.5436022553);
  assert.equal(eccentric.output?.angle, -24);
});

test('quantifies the error from forgetting to rotate the eccentric center', () => {
  const result = evaluateRotation(12, 36, eccentricPivot, true);
  near(result.error, 2 * Math.hypot(65, 42) * Math.sin(12 * Math.PI / 180));
  near(evaluateRotation(12, 36, midpoint, true).error, 0);
  near(evaluateRotation(12, 12, eccentricPivot, true).error, 0);
});

test('normalizes the half turn without bypassing the station yaw limit', () => {
  const result = evaluateRotation(0, 180, eccentricPivot, true);
  assert.equal(result.delta, -180);
  assert.equal(result.output, null);
  assert.match(result.reason ?? '', /偏航角/);
  assert.equal(evaluateRotation(0, 45, eccentricPivot, true).output?.angle, -45);
  assert.equal(evaluateRotation(0, 46, eccentricPivot, true).output, null);
});

test('withholds publication on a stale frame or invalid angle', () => {
  const stale = evaluateRotation(12, 36, eccentricPivot, false);
  assert.equal(stale.output, null);
  assert.match(stale.reason ?? '', /过期/);
  const invalid = evaluateRotation(12, NaN, eccentricPivot, true);
  assert.equal(invalid.grip, undefined);
  assert.equal(invalid.output, null);
});
