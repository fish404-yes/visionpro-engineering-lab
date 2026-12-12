import assert from 'node:assert/strict';
import test from 'node:test';
import { grayToRange, heightPresets, inspectHeight, rangeToGray, sampleRange, scanCalibration } from '../src/domain/height-map.ts';

test('maps aligned and cropped grayscale indices to the same physical range sample', () => {
  const p = { u: 40, v: 13 };
  assert.deepEqual(grayToRange(p, 'aligned'), p);
  assert.deepEqual(rangeToGray(p, 'aligned'), p);
  assert.deepEqual(rangeToGray(p, 'cropped'), { u: 35, v: 10 });
  assert.deepEqual(grayToRange({ u: 35, v: 10 }, 'cropped'), p);
  assert.deepEqual(grayToRange({ u: 133, v: 81 }, 'cropped'), { u: 138, v: 84 });
});

test('rejects fractional, out-of-bounds and gray indices outside the crop', () => {
  assert.equal(grayToRange({ u: 134, v: 0 }, 'cropped'), null);
  assert.equal(rangeToGray({ u: 4, v: 3 }, 'cropped'), null);
  assert.equal(rangeToGray({ u: 5, v: 85 }, 'cropped'), null);
  assert.equal(grayToRange({ u: 0, v: 0.5 }, 'aligned'), null);
  assert.equal(sampleRange({ u: -1, v: 0 }), null);
  assert.equal(inspectHeight({ u: 0, v: 88 }), null);
});

test('tracks four rounded bead loops in one carrier grid', () => {
  for (const [cell, u, v] of [[1, 40, 13], [2, 104, 13], [3, 35, 51], [4, 109, 51]]) {
    const sample = inspectHeight({ u, v });
    assert.equal(sample?.cell, cell);
    assert.equal(sample.raw, 1420);
    assert.equal(sample.missing, null);
  }
});

test('applies each axis calibration and offsets while preserving raw values', () => {
  const first = inspectHeight(heightPresets.bead);
  assert.equal(first?.raw, 1420);
  assert.equal(first.x, 18);
  assert.equal(first.y, 23.9);
  assert.ok(first.z !== null && Math.abs(first.z - 0.420) < 1e-12);
  const adjusted = inspectHeight(heightPresets.bead, { ...scanCalibration, dx: 0.40, dy: 0.60, dz: 0.002 });
  assert.equal(adjusted?.raw, first.raw);
  assert.equal(adjusted.gray, first.gray);
  assert.equal(adjusted.x, 26);
  assert.equal(adjusted.y, 27.8);
  assert.ok(adjusted.z !== null && Math.abs(adjusted.z - 1.840) < 1e-12);
  const reversed = inspectHeight(heightPresets.bead, { ...scanCalibration, dz: -0.001 });
  assert.ok(reversed?.z != null && Math.abs(reversed.z + 2.420) < 1e-12);
});

test('keeps raw zero and physical Z zero when visible and the code is valid', () => {
  const zero = inspectHeight(heightPresets.zero);
  assert.equal(zero?.raw, 0);
  assert.equal(zero?.z, -1);
  const surface = inspectHeight(heightPresets.substrate);
  assert.equal(surface?.raw, 1000);
  assert.equal(surface?.z, 0);
});

test('rejects missing code and mask independently even with still-available grayscale', () => {
  const code = inspectHeight(heightPresets.missing);
  assert.equal(code?.raw, 65535);
  assert.equal(code?.visible, true);
  assert.equal(code?.missing, 'code');
  assert.equal(code?.z, null);
  assert.ok(code.gray > 0);
  const mask = inspectHeight(heightPresets.masked);
  assert.equal(mask?.raw, 1420);
  assert.equal(mask?.visible, false);
  assert.equal(mask?.missing, 'mask');
  assert.equal(mask?.z, null);
  assert.ok(mask.gray > 0);
});
