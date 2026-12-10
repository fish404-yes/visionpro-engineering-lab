import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateFixture, fixturePresets, pixelToProduct, productRoi, productToPixel, taughtPose } from '../src/domain/fixture-practice.ts';

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} differs from ${expected}`);

test('the origin of product space maps to the current fixture origin', () => {
  const pose = { x: 320, y: 170, angle: 30 };
  assert.deepEqual(productToPixel({ x: 0, y: 0 }, pose), { x: 320, y: 170 });
});

test('maps a known product point with rotation followed by translation', () => {
  const pose = { x: 320, y: 170, angle: 30 };
  const pixel = productToPixel({ x: 32, y: 14 }, pose);
  near(pixel.x, 340.71281292);
  near(pixel.y, 198.12435565);
});

test('the inverse maps a known pixel back to the product coordinate', () => {
  const local = pixelToProduct({ x: 340.712812921102, y: 198.124355652982 }, { x: 320, y: 170, angle: 30 });
  near(local.x, 32);
  near(local.y, 14);
});

test('checks positive image rotation and a negative-angle round trip', () => {
  const turned = productToPixel({ x: 20, y: 0 }, { x: 100, y: 200, angle: 90 });
  near(turned.x, 100);
  near(turned.y, 220);
  const pose = { x: 318, y: 99, angle: -51 };
  const check = pixelToProduct(productToPixel({ x: -25.125, y: 17.75 }, pose), pose);
  near(check.x, -25.125);
  near(check.y, 17.75);
});

test('both ROI outlines coincide at the taught pose', () => {
  const taught = evaluateFixture(fixturePresets.taught.delta, true);
  assert.deepEqual(taught.pose, taughtPose);
  assert.deepEqual(taught.fixedRoi, taught.followingRoi);
  assert.deepEqual(taught.hole, { x: 287, y: 160 });
  assert.equal(taught.fixedCoversHole, true);
});

test('only the product ROI moves and rotates with the fixture', () => {
  const taught = evaluateFixture(fixturePresets.taught.delta, true);
  const moved = evaluateFixture(fixturePresets.moved.delta, true);
  assert.deepEqual(moved.fixedRoi, taught.fixedRoi);
  assert.ok(moved.followingRoi);
  const [topLeft, topRight, bottomRight, bottomLeft] = moved.followingRoi;
  near(topLeft.x, 331.99038106);
  near(topLeft.y, 179.23205081);
  near(Math.hypot(topRight.x - topLeft.x, topRight.y - topLeft.y), productRoi.width);
  near(Math.hypot(bottomRight.x - topRight.x, bottomRight.y - topRight.y), productRoi.height);
  near((topLeft.x + topRight.x + bottomRight.x + bottomLeft.x) / 4, moved.hole.x);
  near((topLeft.y + topRight.y + bottomRight.y + bottomLeft.y) / 4, moved.hole.y);
  assert.equal(moved.fixedCoversHole, false);
});

test('rotation alone can move the hole out of the fixed ROI', () => {
  const rotated = evaluateFixture(fixturePresets.rotated.delta, true);
  assert.deepEqual([rotated.pose.x, rotated.pose.y], [taughtPose.x, taughtPose.y]);
  assert.equal(rotated.fixedCoversHole, false);
  assert.ok(rotated.followingRoi);
});

test('an invalid match withholds the following ROI without affecting the fixed outline', () => {
  const lost = evaluateFixture(fixturePresets.moved.delta, false);
  assert.equal(lost.followingRoi, null);
  assert.deepEqual(lost.fixedRoi, evaluateFixture(fixturePresets.taught.delta, true).fixedRoi);
});
