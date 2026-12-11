import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cameraInFlange, captureEyeFrame, evaluateEyeFrame, firstPose, movedPose, toLocal, toParent,
} from '../src/domain/eye-in-hand.ts';

const first = { sequence: 1, flange: firstPose };
const moved = { sequence: 2, flange: movedPose };
const frame = captureEyeFrame(1, first);
function near(actual: number | undefined, expected: number) {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
}

test('composes camera-to-flange then exposure-flange-to-Base with the correct axes', () => {
  near(frame.pointInCamera.x, 18.4999155163);
  near(frame.pointInCamera.y, -22.9184216544);
  const run = evaluateEyeFrame(frame, first, false);
  near(run.pointInFlange.x, 55.8012701892);
  near(run.pointInFlange.y, -3.3493649054);
  near(run.output?.x, 510);
  near(run.output?.y, 210);
});

test('retains the exposure pose across a subsequent wrist move', () => {
  const source = { sequence: 4, flange: { ...firstPose } };
  const photo = captureEyeFrame(3, source);
  source.flange.x = 490;
  const run = evaluateEyeFrame(photo, moved, false);
  assert.equal(photo.atExposure.sequence, 4);
  assert.deepEqual(photo.atExposure.flange, firstPose);
  near(run.output?.x, 510);
  near(run.output?.y, 210);
});

test('blocks unbound live pose and exposes the within-bounds but inaccurate prediction as diagnostics', () => {
  assert.match(evaluateEyeFrame(frame, first, true).reason ?? '', /没有曝光绑定/);
  const wrong = evaluateEyeFrame(frame, moved, true);
  assert.match(wrong.reason ?? '', /位姿序号/);
  near(wrong.predicted.x, 523.7243575637);
  near(wrong.predicted.y, 190.4492666934);
  near(wrong.deviation, 23.8870082548);
  assert.equal(wrong.output, null);
});

test('updates the camera point and exposure ID after recapture but reconstructs the same Base target', () => {
  const newFrame = captureEyeFrame(2, moved);
  assert.notDeepEqual(newFrame.pointInCamera, frame.pointInCamera);
  assert.equal(newFrame.captureId, 2);
  assert.equal(newFrame.atExposure.sequence, moved.sequence);
  const run = evaluateEyeFrame(newFrame, moved, false);
  near(run.output?.x, 510);
  near(run.output?.y, 210);
});

test('undoes a full rotated and translated transform, rather than negating translation alone', () => {
  const reference = { x: 13, y: -29 };
  const back = toLocal(cameraInFlange, toParent(cameraInFlange, reference));
  near(back.x, reference.x);
  near(back.y, reference.y);
});

test('withholds a correctly synchronized point outside the permitted example workspace', () => {
  const far = { ...frame, pointInCamera: { x: 200, y: 100 } };
  const run = evaluateEyeFrame(far, first, false);
  assert.match(run.reason ?? '', /超出示例 Base/);
  assert.equal(run.output, null);
});
