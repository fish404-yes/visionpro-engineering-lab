import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectReplayFrame, inspectionReplay } from '../src/domain/inspection-cycle.ts';

const replay = () => {
  let lastFrame = 0;
  return inspectionReplay.map((step) => {
    const round = inspectReplayFrame(step, lastFrame);
    lastFrame = round.lastFrame;
    return round;
  });
};

test('updates Product ROI on the current pose and binds measured numeric results to the source', () => {
  const [reference, moved] = replay();
  assert.equal(reference.status, 'published');
  assert.equal(moved.status, 'published');
  assert.deepEqual(reference.publication, { request: 1, frame: 101, product: { x: 37, y: 14 }, pixel: { x: 292, y: 160 } });
  assert.equal(moved.publication?.request, 2);
  assert.equal(moved.publication?.frame, 102);
  assert.ok(moved.roi && moved.publication);
  assert.ok(Math.abs(moved.publication.product.x - 36.87) < 0.01);
  assert.ok(Math.abs(moved.publication.pixel.x - 344.93) < 0.01);
  assert.ok(Math.abs(moved.publication.pixel.y - 200.56) < 0.01);
  const [a, b] = moved.roi.corners;
  assert.ok(Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - 22) < 1e-9);
  assert.ok(Math.abs(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 6) < 1e-9);
});

test('clears output and skips ROI after lost localization but consumes the new frame', () => {
  const [, , missing] = replay();
  assert.equal(missing.status, 'no-match');
  assert.equal(missing.lastFrame, 103);
  assert.equal(missing.poseFrame, null);
  assert.equal(missing.roi, null);
  assert.equal(missing.publication, null);
});

test('blocks delayed and duplicate image frames before the pose or ROI can be used', () => {
  const [, , , delayed] = replay();
  for (const blocked of [delayed, inspectReplayFrame(inspectionReplay[2], 103)]) {
    assert.equal(blocked.status, 'old-image');
    assert.equal(blocked.lastFrame, 103);
    assert.equal(blocked.poseFrame, null);
    assert.equal(blocked.roi, null);
    assert.equal(blocked.publication, null);
  }
});

test('rejects a newer frame assigned to the wrong request without advancing the watermark', () => {
  const wrong = inspectReplayFrame({ ...inspectionReplay[3], receivedFrame: 105 }, 103);
  assert.equal(wrong.status, 'unexpected-image');
  assert.equal(wrong.lastFrame, 103);
  assert.equal(wrong.poseFrame, null);
  assert.equal(wrong.publication, null);
});

test('rejects a stale pose on a new image and publishes only a later successful frame', () => {
  const [, , , , mismatch, recovered] = replay();
  assert.equal(mismatch.status, 'old-pose');
  assert.equal(mismatch.lastFrame, 105);
  assert.equal(mismatch.poseFrame, 102);
  assert.equal(mismatch.roi, null);
  assert.equal(mismatch.publication, null);
  assert.equal(recovered.status, 'published');
  assert.equal(recovered.poseFrame, 106);
  assert.equal(recovered.publication?.frame, 106);
  assert.equal(recovered.publication?.request, 6);
});
