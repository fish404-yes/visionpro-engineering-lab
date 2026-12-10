import assert from 'node:assert/strict';
import test from 'node:test';
import { checkFixture, makeStationFrame, measureEdge, type FrameRecipe, type StationSample } from '../src/domain/inspection-station.ts';
import { evaluateMatch, matchImage, matchScenes, readPracticePose, type OutputSpace, type PatternOrigin } from '../src/domain/pmalign-practice.ts';
import { makeGrayImage } from '../src/domain/practice-image.ts';

const frame = (sample: StationSample, id = 101) => makeStationFrame({ id, recipe: { kind: 'sample', sample } });
const reference = frame('reference', 100);
const moved = frame('moved');
const lesson05Pose = (origin: PatternOrigin, space: OutputSpace) =>
  ({ ...readPracticePose(matchScenes.normal.parts[0], origin, space), score: 0.96 });
const lesson05: FrameRecipe = {
  kind: 'lesson05', scene: 'normal', origin: 'hole', space: 'metric', accepted: lesson05Pose('hole', 'metric'),
};

test('preserves the lesson 05 image, accepted origin, translation, angle and request in the selected space', () => {
  const input = makeStationFrame({ id: 132, recipe: lesson05 });
  assert.equal(input.parts, matchScenes.normal.parts);
  const pose = readPracticePose(matchScenes.normal.parts[0], 'hole', 'metric');
  assert.equal(input.inputSpace, 'CalibDemo');
  assert.deepEqual(input.pose, {
    request: 132, from: 'Pattern', to: 'CalibDemo', translation: { x: pose.x, y: pose.y },
    scale: 0.2, radians: pose.radians, degrees: 30, score: 0.96, origin: 'hole',
  });
});

test('preserves rejection of an ambiguous lesson 05 fixture input', () => {
  const match = evaluateMatch({ training: 'full', scene: 'similar', centerX: 260, width: 280, minScore: 0.75 });
  assert.equal(match.accepted, null);
  const input = makeStationFrame({ id: 132, recipe: { ...lesson05, scene: 'similar', accepted: null } });
  assert.equal(input.parts.length, 2);
  assert.equal(input.pose, null);
  assert.equal(checkFixture(input, reference.pose, 'none').reason, 'no-match');
});

test('locks the ROI to Product and rejects a stationary pixel rectangle', () => {
  const healthy = checkFixture(moved, reference.pose, 'none');
  const wrong = checkFixture(moved, reference.pose, 'fixed-roi');
  assert.equal(healthy.reason, null);
  assert.equal(healthy.roiSpace, 'Product');
  assert.equal(wrong.reason, 'roi-space');
  assert.equal(wrong.roiSpace, '#');
  assert.deepEqual(wrong.bounds, checkFixture(reference, null, 'none').bounds);
  assert.notDeepEqual(wrong.bounds, healthy.bounds);
});

test('diagnoses an inverted affine transform and the wrong input selected space separately', () => {
  const wrong = checkFixture(moved, reference.pose, 'reversed-pose');
  assert.equal(wrong.reason, 'pose-direction');
  assert.equal(wrong.incoming?.from, '#');
  assert.equal(wrong.incoming?.to, 'Pattern');
  assert.equal(wrong.incoming?.degrees, -30);
  assert.equal(checkFixture({ ...moved, inputSpace: 'CalibDemo' }, null, 'none').reason, 'input-space');
});

test('blocks a stale pose from an actually earlier frame and rejects an absent previous pose', () => {
  const stale = checkFixture(moved, reference.pose, 'previous-pose');
  assert.equal(stale.incoming?.request, 100);
  assert.notEqual(stale.incoming?.request, moved.id);
  assert.equal(stale.reason, 'stale-pose');
  assert.deepEqual(stale.bounds, checkFixture(reference, null, 'none').bounds);
  assert.equal(checkFixture(moved, null, 'previous-pose').reason, 'no-previous');
});

test('rejects an empty station frame even if an older successful pose is supplied', () => {
  const empty = frame('missing', 102);
  assert.deepEqual(makeGrayImage(empty.parts), new Uint8Array(matchImage.width * matchImage.height).fill(56));
  assert.equal(checkFixture(empty, moved.pose, 'previous-pose').reason, 'no-match');
});

test('samples actual gray pixels and recovers the same local edge after translation and rotation', () => {
  const outputs = [reference, moved].map((input) => {
    const fixture = checkFixture(input, null, 'none');
    assert.equal(fixture.reason, null);
    const pixels = makeGrayImage(input.parts);
    const result = measureEdge(pixels, fixture);
    assert.equal(result.candidates.length, 1);
    assert.ok(result.edge);
    assert.ok(result.profile.some(({ gray }) => gray <= 41));
    assert.ok(result.profile.some(({ gray }) => gray >= 207));
    assert.ok(Math.abs(result.edge.product.x - 37) < 0.25);
    assert.equal(result.edge.product.y, 14);
    assert.ok(Math.abs(result.edge.backMapped.x - result.edge.product.x) < 1e-10);
    assert.ok(Math.abs(result.edge.backMapped.y - result.edge.product.y) < 1e-10);
    return result.edge;
  });
  assert.deepEqual(outputs[0].pixel, { x: 292, y: 160 });
  assert.ok(Math.abs(outputs[1].pixel.x - 345) < 0.25);
  assert.ok(Math.abs(outputs[1].pixel.y - 201) < 0.5);
});

test('preserves the physical edge when using a different template origin and a calibrated parent space', () => {
  const configs: FrameRecipe[] = [
    lesson05, { ...lesson05, origin: 'center', space: 'pixel', accepted: lesson05Pose('center', 'pixel') },
  ];
  const edges = configs.map((recipe) => {
    const input = makeStationFrame({ id: 132, recipe });
    const fit = checkFixture(input, null, 'none');
    assert.equal(fit.reason, null);
    const result = measureEdge(makeGrayImage(input.parts), fit);
    assert.ok(result.edge);
    return result.edge;
  });
  assert.ok(Math.abs(edges[0].pixel.x - edges[1].pixel.x) < 1e-10);
  assert.ok(Math.abs(edges[0].pixel.y - edges[1].pixel.y) < 1e-10);
  assert.ok(Math.abs(edges[0].product.x - edges[1].product.x - 36) < 1e-10);
  assert.equal(edges[0].product.y, 4);
});

test('reports no edge on a uniform image and rejects a window beyond the frame', () => {
  const fit = checkFixture(moved, null, 'none');
  assert.equal(fit.reason, null);
  const flat = new Uint8Array(matchImage.width * matchImage.height).fill(56);
  const empty = measureEdge(flat, fit);
  assert.equal(empty.edge, null);
  assert.deepEqual(empty.candidates, []);
  const outside = measureEdge(flat, { ...fit, pixelPose: { x: 519, y: 295, angle: 0 } });
  assert.equal(outside.reason, 'ROI 有取样点超出图像');
});
