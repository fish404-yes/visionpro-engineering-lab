import assert from 'node:assert/strict';
import test from 'node:test';
import { projectCalibration } from '../src/domain/calibration-practice.ts';
import { checkFixture, makeStationFrame, measureEdge, type StationSample } from '../src/domain/inspection-station.ts';
import { makeGrayImage } from '../src/domain/practice-image.ts';

function sample(name: StationSample) {
  const frame = makeStationFrame({ id: 101, recipe: { kind: 'sample', sample: name } });
  const fixture = checkFixture(frame, null, 'none');
  assert.equal(fixture.reason, null);
  const measurement = measureEdge(makeGrayImage(frame.parts), fixture);
  assert.ok(measurement.edge);
  return { point: measurement.edge.product, pose: fixture.pixelPose };
}

test('outputs millimeters from the product edge and the mapped calibration origin', () => {
  const { point, pose } = sample('reference');
  const map = projectCalibration(point, pose, 1, true, 'to-mm');
  assert.deepEqual(map?.root, { x: 292, y: 160 });
  assert.deepEqual(map?.pixel, map?.root);
  assert.equal(map?.mm?.x.toFixed(2), '6.40');
  assert.equal(map?.mm?.y.toFixed(2), '2.40');
});

test('preserves canonical root and calibrated values when the pixel grid halves', () => {
  const { point, pose } = sample('moved');
  const before = projectCalibration(point, pose, 1, true, 'to-mm');
  const half = projectCalibration(point, pose, 0.5, true, 'to-mm');
  assert.ok(before && half);
  assert.deepEqual(half.root, before.root);
  assert.deepEqual(half.mm, before.mm);
  assert.deepEqual(half.pixel, { x: before.pixel.x / 2, y: before.pixel.y / 2 });
  assert.equal(half.mm?.x.toFixed(2), '16.99');
  assert.equal(half.mm?.y.toFixed(2), '10.51');
});

test('withholds millimeter output for an inverse call or unverified calibration', () => {
  const { point, pose } = sample('moved');
  const reverse = projectCalibration(point, pose, 1, true, 'reversed');
  const unverified = projectCalibration(point, pose, 1, false, 'to-mm');
  assert.equal(reverse?.mm, null);
  assert.match(reverse?.reason ?? '', /输入/);
  assert.equal(unverified?.mm, null);
  assert.match(unverified?.reason ?? '', /标定/);
  assert.deepEqual(unverified?.root, reverse?.root);
});

test('withholds any space mapping until a valid edge and a Product pose exist', () => {
  const { point, pose } = sample('reference');
  assert.equal(projectCalibration(undefined, pose, 1, true, 'to-mm'), null);
  assert.equal(projectCalibration(point, undefined, 1, true, 'to-mm'), null);
});
