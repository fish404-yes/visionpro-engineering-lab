import assert from 'node:assert/strict';
import test from 'node:test';
import { cells } from '../src/domain/height-map.ts';
import { fitReferencePlane, initialPlaneSettings, inspectPlane, planeZ } from '../src/domain/reference-plane.ts';

function close(actual: number | null, expected: number) {
  assert.ok(actual !== null && Math.abs(actual - expected) < 1e-10, `expected ${expected}, got ${actual}`);
}

test('recovers both slopes and the intercept from asymmetric samples away from the origin', () => {
  const points = [[9, 8], [17, 5], [18, 21], [15, 9], [13, 11]].map(([x, y]) => ({
    x, y, z: 0.075 * x - 0.08 * y + 2.3,
  }));
  const fit = fitReferencePlane(points);
  assert.ok(fit);
  close(fit.a, 0.075);
  close(fit.b, -0.08);
  close(fit.c, 2.3);
  close(fit.rms, 0);
  close(planeZ(fit, { x: 4, y: -2 }), 2.76);
});

test('rejects insufficient, repeated, collinear, near-collinear and non-finite input', () => {
  const p = { x: 0, y: 0, z: 0 };
  const q = { x: 1, y: 2, z: 0 };
  assert.equal(fitReferencePlane([p, q]), null);
  assert.equal(fitReferencePlane([p, p, p]), null);
  assert.equal(fitReferencePlane([p, q, { x: 2, y: 4, z: 1 }]), null);
  assert.equal(fitReferencePlane([p, q, { x: 2, y: 4.000001, z: 1 }]), null);
  assert.equal(fitReferencePlane([p, q, { x: 3, y: 0, z: NaN }]), null);
  assert.equal(fitReferencePlane([p, q, { x: Infinity, y: 0, z: 1 }]), null);
});

test('subtracts the local plane at the lesson 16 pixel and distinguishes Z from signed normal distance', () => {
  const result = inspectPlane(initialPlaneSettings);
  assert.equal(result.reason, '');
  assert.equal(result.used.length, 15);
  assert.equal(result.checks.length, 4);
  for (const check of result.checks) {
    assert.ok(!result.used.some((point) => point.u === check.u && point.v === check.v));
  }
  close(result.checkError, 0);
  assert.deepEqual([result.probe.u, result.probe.v], [40, 13]);
  close(result.probe.z, 0.780);
  close(result.baseZ, 0.360);
  assert.ok(result.height);
  close(result.height.deltaZ, 0.420);
  close(result.height.normal, 0.420 / Math.sqrt(1.01));
  const flat = inspectPlane({ ...initialPlaneSettings, slopeY: 0 });
  close(flat.baseZ, 0);
  assert.ok(flat.height);
  close(flat.height.normal, flat.height.deltaZ);
});

test('rejects both a contaminated fit and a perfect fit on the wrong surface', () => {
  const mixed = inspectPlane({ ...initialPlaneSettings, pattern: 'mixed' });
  assert.ok(mixed.fit);
  close(mixed.fit.c, 0.168);
  close(mixed.fit.rms, Math.sqrt((15 * 0.168 ** 2 + 10 * 0.252 ** 2) / 25));
  assert.match(mixed.reason, /残差超限/);
  assert.equal(mixed.height, null);
  const bead = inspectPlane({ ...initialPlaneSettings, pattern: 'bead' });
  assert.ok(bead.fit);
  close(bead.fit.rms, 0);
  close(bead.checkError, 0.420);
  assert.match(bead.reason, /独立基材点复核失败/);
  assert.equal(bead.baseZ, null);
  assert.equal(bead.height, null);
});

test('rejects a small patch even with zero RMS and reports a distinct failure for a single row', () => {
  const patch = inspectPlane({ ...initialPlaneSettings, pattern: 'narrow' });
  assert.ok(patch.fit);
  close(patch.fit.rms, 0);
  close(patch.spanX, 3.2);
  close(patch.spanY, 2.4);
  assert.match(patch.reason, /跨度不足/);
  assert.equal(patch.height, null);
  const line = inspectPlane({ ...initialPlaneSettings, pattern: 'line' });
  assert.equal(line.fit, null);
  assert.match(line.reason, /共线/);
  assert.equal(line.height, null);
});

test('excluding the center spike changes the fit without rewriting the scanned profile', () => {
  const settings = { ...initialPlaneSettings, spike: true };
  const blocked = inspectPlane(settings);
  assert.match(blocked.reason, /残差超限/);
  assert.equal(blocked.height, null);
  const repaired = inspectPlane({ ...settings, excludeCenter: true });
  assert.equal(repaired.used.length, 14);
  assert.equal(repaired.sites.length, 15);
  assert.deepEqual(repaired.profile, blocked.profile);
  close(repaired.profile[13].z, 0.25);
  close(repaired.checkError, 0);
  assert.ok(repaired.height);
  close(repaired.height.deltaZ, 0.420);
});

test('missing glue from either fault retains a valid plane and never copies an adjacent height', () => {
  for (const cell of cells.slice(2)) {
    const settings = { ...initialPlaneSettings, cell };
    const result = inspectPlane(settings);
    assert.equal(result.probe.missing, cell.id === 3 ? 'code' : 'mask');
    assert.equal(result.probe.z, null);
    close(result.baseZ, 0.360);
    assert.equal(result.height, null);
    const moved = inspectPlane({ ...settings, probeColumn: 5 });
    assert.ok(moved.height);
    close(moved.height.deltaZ, 0.420);
    const wrong = inspectPlane({ ...settings, pattern: 'bead' });
    assert.equal(wrong.used.length, 9);
    assert.equal(wrong.height, null);
    assert.equal(wrong.baseZ, null);
  }
});

test('keeps the correct per-cell Z difference across the full slope and column limits', () => {
  for (const cell of cells) {
    for (const [slopeX, slopeY, probeColumn] of [[-12, 12, -15], [12, -12, 15], [7, 4, -8]]) {
      const result = inspectPlane({ ...initialPlaneSettings, cell, slopeX, slopeY, probeColumn });
      assert.ok(result.height);
      close(result.baseZ, (slopeX * probeColumn * 0.2 - slopeY * 3.6) / 100);
      close(result.height.deltaZ, 0.420);
      close(result.height.normal, 0.420 / Math.sqrt(1 + (slopeX ** 2 + slopeY ** 2) / 10000));
    }
  }
});
