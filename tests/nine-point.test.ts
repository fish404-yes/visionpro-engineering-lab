import assert from 'node:assert/strict';
import test from 'node:test';
import { calibrationPoints, fitAffine, judgeCalibration, mapCalibrationPoint, outsideProbe, standardProbe } from '../src/domain/nine-point.ts';

function close(actual: number | undefined, expected: number) {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
}

test('fits a full affine map and reports Base coordinates from the nine numbered pairs', () => {
  const { training } = calibrationPoints('standard');
  assert.equal(training.length, 9);
  const fit = fitAffine(training);
  assert.ok(fit);
  close(fit.map.x[0], 0.2);
  close(fit.map.x[1], 0.012);
  close(fit.map.y[0], 0.008);
  close(fit.map.y[1], -0.2);
  close(fit.rms, 0);
  const point = mapCalibrationPoint(fit.map, standardProbe);
  close(point.x, 513.58);
  close(point.y, 207.56);
});

test('rejects collinear rows, too few pairs, and collapse into a singular Base transform', () => {
  assert.equal(fitAffine(calibrationPoints('collinear').training), null);
  const { training } = calibrationPoints('standard');
  assert.equal(fitAffine(training.slice(0, 2)), null);
  assert.equal(fitAffine(training.map(({ pixel }) => ({ pixel, base: { x: 500, y: 200 } }))), null);
});

test('requires an independent check and a matching request before publishing', () => {
  const { training, independent } = calibrationPoints('standard');
  const fit = fitAffine(training);
  const pending = judgeCalibration(fit, independent, standardProbe, false, true);
  assert.match(pending.reason ?? '', /等待独立/);
  assert.equal(pending.output, null);
  const approved = judgeCalibration(fit, independent, standardProbe, true, true);
  close(approved.output?.x, 513.58);
  const stale = judgeCalibration(fit, independent, standardProbe, true, false);
  assert.match(stale.reason ?? '', /不匹配/);
  assert.equal(stale.output, null);
});

test('detects the two swapped rows through maximum training residuals', () => {
  const { training, independent } = calibrationPoints('mismatched');
  assert.equal(training[1].baseIndex, 8);
  assert.equal(training[7].baseIndex, 2);
  const fit = fitAffine(training);
  assert.ok(fit && fit.rms > 1);
  const mismatched = judgeCalibration(fit, independent, standardProbe, true, true);
  assert.match(mismatched.reason ?? '', /训练点残差超限/);
  assert.equal(mismatched.output, null);
});

test('distinguishes a new work plane with perfect training RMS from valid independent error', () => {
  const { training, independent } = calibrationPoints('plane-shift');
  const fit = fitAffine(training);
  close(fit?.rms, 0);
  const result = judgeCalibration(fit, independent, standardProbe, true, true);
  assert.match(result.reason ?? '', /独立检验误差超限/);
  close(result.errors?.[0], Math.hypot(1.2, 0.8));
  close(result.errors?.[1], Math.hypot(1.2, 0.8));
  assert.equal(result.output, null);
});

test('withholds an extrapolated result whilst providing a numerical diagnostic', () => {
  const { training, independent } = calibrationPoints('extrapolation');
  const result = judgeCalibration(fitAffine(training), independent, outsideProbe, true, true);
  close(result.predicted?.x, 527.06);
  close(result.errors?.[0], 0);
  assert.match(result.reason ?? '', /外推/);
  assert.equal(result.output, null);
});
