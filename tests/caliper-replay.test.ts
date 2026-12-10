import assert from 'node:assert/strict';
import test from 'node:test';
import { replayCaliper } from '../src/domain/caliper-replay.ts';

test('extracts and delivers one candidate from the matching request', () => {
  const round = replayCaliper(null, 'normal');
  assert.deepEqual([round.requestId, round.imageRequestId, round.expectedRequestId], [101, 101, 101]);
  assert.equal(round.ran, true);
  assert.equal(round.toolSlot?.requestId, 101);
  assert.equal(round.output.status, 'Accept');
  assert.equal(round.output.hasCandidate, true);
  assert.deepEqual(round.delivered, { x: 219.75, y: 126 });
});

test('does not deliver the previous run result when the tool is disabled', () => {
  const good = replayCaliper(null, 'normal');
  const disabled = replayCaliper(good, 'disabled');
  assert.equal(disabled.ran, false);
  assert.deepEqual(disabled.toolSlot, good.toolSlot);
  assert.deepEqual(disabled.output, {
    status: 'Error', reason: 'TOOL_DISABLED', requestId: 0, hasCandidate: false, point: null,
  });
  assert.equal(disabled.delivered, null);
});

test('tracks an executed empty result and resets the output', () => {
  const empty = replayCaliper(replayCaliper(null, 'normal'), 'empty');
  assert.equal(empty.ran, true);
  assert.deepEqual(empty.toolSlot, { requestId: 102, point: null });
  assert.equal(empty.output.reason, 'NO_CANDIDATE');
  assert.equal(empty.output.hasCandidate, false);
  assert.equal(empty.delivered, null);
});

test('rejects a stale input before the tool runs', () => {
  const good = replayCaliper(null, 'normal');
  const stale = replayCaliper(good, 'stale');
  assert.deepEqual([stale.requestId, stale.imageRequestId], [102, 101]);
  assert.equal(stale.ran, false);
  assert.deepEqual(stale.toolSlot, good.toolSlot);
  assert.equal(stale.output.reason, 'STALE_IMAGE');
  assert.equal(stale.delivered, null);
});

test('a late but valid block output is refused only at the receiver', () => {
  const late = replayCaliper(null, 'late');
  assert.equal(late.output.requestId, 101);
  assert.equal(late.expectedRequestId, 102);
  assert.equal(late.output.status, 'Accept');
  assert.equal(late.output.hasCandidate, true);
  assert.equal(late.receiveFault, 'STALE_RESULT');
  assert.equal(late.delivered, null);
});

test('a subsequent fresh run gets a new request and can deliver again', () => {
  const first = replayCaliper(null, 'normal');
  const failed = replayCaliper(replayCaliper(first, 'disabled'), 'late');
  const recovered = replayCaliper(failed, 'normal');
  assert.equal(recovered.requestId, failed.expectedRequestId + 1);
  assert.equal(recovered.output.requestId, recovered.expectedRequestId);
  assert.notDeepEqual(recovered.delivered, first.delivered);
  assert.ok(recovered.delivered);
});
