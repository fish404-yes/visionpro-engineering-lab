import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultSearch, evaluateMatch, readPracticePose, searchBounds, trainPattern, type MatchScene } from '../src/domain/pmalign-practice.ts';

const defaults = {
  training: trainPattern('full'), scene: 'normal' as MatchScene,
  centerX: defaultSearch.centerX, width: defaultSearch.width, minScore: 0.75,
};
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} differs from ${expected}`);

test('requires training with features before reporting a candidate', () => {
  assert.equal(evaluateMatch({ ...defaults, training: 'untrained' }).status, 'untrained');
  const blank = evaluateMatch({ ...defaults, training: trainPattern('blank') });
  assert.equal(blank.status, 'no-features');
  assert.deepEqual(blank.candidates, []);
  assert.equal(blank.accepted, null);
});

test('reads the trained center and rotates in the image space', () => {
  const result = evaluateMatch(defaults);
  assert.ok(result.accepted);
  assert.equal(result.accepted.score, 0.96);
  const pose = readPracticePose(result.accepted, 'center', 'pixel');
  assert.deepEqual([pose.x, pose.y, pose.degrees], [255, 146, 30]);
  near(pose.radians, Math.PI / 6);
});

test('maps the hole origin by rotating the local offset', () => {
  const part = evaluateMatch(defaults).accepted;
  assert.ok(part);
  const pose = readPracticePose(part, 'hole', 'pixel');
  near(pose.x, 218.82308546);
  near(pose.y, 136.66025404);
  assert.equal(pose.degrees, 30);
});

test('reports length in the selected output space while keeping rotation for aligned axes', () => {
  const part = evaluateMatch(defaults).accepted;
  assert.ok(part);
  const pose = readPracticePose(part, 'hole', 'metric');
  near(pose.x, -8.23538291);
  near(pose.y, -2.26794919);
  near(pose.radians, Math.PI / 6);
});

test('retains weak tool candidates while applying the production score floor', () => {
  const weak = evaluateMatch({ ...defaults, scene: 'weak' });
  assert.equal(weak.candidates[0].score, 0.63);
  assert.equal(weak.status, 'low-score');
  assert.equal(weak.accepted, null);
  assert.ok(evaluateMatch({ ...defaults, scene: 'weak', minScore: 0.63 }).accepted);
});

test('blocks close scores and recovers after narrowing the search region', () => {
  const ambiguous = evaluateMatch({ ...defaults, scene: 'similar' });
  assert.equal(ambiguous.status, 'ambiguous');
  assert.deepEqual(ambiguous.candidates.map(({ score }) => score), [0.94, 0.91]);
  assert.equal(ambiguous.gap, 0.03);
  assert.equal(ambiguous.accepted, null);
  const narrowed = evaluateMatch({ ...defaults, scene: 'similar', width: 160 });
  assert.equal(narrowed.accepted?.name, '工件 A');
  assert.equal(narrowed.candidates.length, 1);
});

test('teaches that a long-edge-only template can score a distractor highest', () => {
  const weakFeatures = evaluateMatch({ ...defaults, scene: 'similar', training: trainPattern('edge') });
  assert.equal(weakFeatures.candidates[0].name, '相似件 B');
  assert.equal(weakFeatures.status, 'ambiguous');
});

test('an offset target is missed until the search region covers its center', () => {
  const missed = evaluateMatch({ ...defaults, scene: 'displaced' });
  assert.equal(missed.status, 'no-candidate');
  const recovered = evaluateMatch({ ...defaults, scene: 'displaced', centerX: 380 });
  assert.ok(recovered.accepted);
  const pose = readPracticePose(recovered.accepted, 'center', 'pixel');
  assert.equal(pose.degrees, -25);
  near(pose.radians, -0.436332313);
});

test('clips the horizontal search box to image bounds', () => {
  assert.deepEqual(searchBounds(80, 520), { x: 0, y: 57, width: 340, height: 184 });
  assert.deepEqual(searchBounds(440, 520), { x: 180, y: 57, width: 340, height: 184 });
});
