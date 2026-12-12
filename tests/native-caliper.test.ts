import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeBlock, nativeKeys, matchRepair, repairs } from '../src/content/native-toolblock.ts';
import { benchCases, decisions, grayStrip, runBench, scanStrip } from '../src/domain/native-caliper.ts';
import { emptyProgress, mergeProgress, parseProgress } from '../src/domain/progress.ts';
import { isCredit } from '../src/domain/training-track.ts';

test('weak profile keeps only the target over the entire half-open interval', () => {
  const img = grayStrip('weak');
  assert.equal(img.length, 520 * 296);
  for (let threshold = 0; threshold <= 160; threshold++) {
    assert.deepEqual(scanStrip(img, threshold).candidates.map(c => c.x),
      threshold < 20 ? [188,318] : threshold < 48 ? [318] : []);
  }
  assert.deepEqual(scanStrip(grayStrip('strong'),30).candidates.map(c => c.x), [318]);
  assert.equal(scanStrip(grayStrip('blank'),30).edges.length, 0);
  assert.equal(scanStrip(grayStrip('double'),30).candidates.length, 2);
});

test('native exercises reference one complete GroupRun, and require the correct token sequence', () => {
  const lines = nativeBlock.lines.map(([code]) => code);
  assert.equal(lines.filter(line => line.includes('override bool GroupRun')).length,1);
  assert.equal(lines.filter(line => line.includes('block.RunTool(')).length,1);
  assert.equal(lines.filter(line => line.includes('private CogCaliperTool FindCaliper')).length,1);
  for (const [i, r] of repairs.entries()) {
    assert.ok(!matchRepair(i, r.starter));
    assert.ok(matchRepair(i, r.answer));
    assert.ok(matchRepair(i, r.answer.replaceAll(' = ', '=')));
    assert.ok(!matchRepair(i, r.answer + ';'));
  }
  assert.ok(!matchRepair(3, repairs[3].answer.replace('ref message', 'message')));
  assert.ok(!matchRepair(4, repairs[4].answer.replace('||', '&&')));
});

test('tool cache is distinct from block and host for all eight bench scenarios', () => {
  const before = runBench(0,101,null);
  const expected = [4,4,2,2,0,0,1,3];
  assert.equal(benchCases.length, expected.length);
  for (const [i,d] of expected.entries()) {
    const run = runBench(i,102,before.cache);
    assert.equal(run.decision, decisions[d]);
    assert.equal(run.delivered, i < 2);
    assert.equal(run.valid, [0,1,7].includes(i));
    if (!run.valid) assert.deepEqual(run.output, {request:0, count:0, x:null, y:null});
    if (d === 0) {
      assert.equal(run.ran,false);
      assert.equal(run.cache?.request,101);
    }
    if (d === 1) {
      assert.ok(run.ran && !run.read);
      assert.equal(run.cache,null);
    }
    if (d === 3) {
      assert.equal(run.waiting,103);
      assert.equal(run.output.request,102);
      assert.equal(run.output.x,318);
    }
  }
});

test('native training credits merge into existing backups separately', () => {
  assert.equal(new Set(nativeKeys).size, 16);
  assert.ok(nativeKeys.every(isCredit));
  assert.ok(!isCredit('vp-case-8') && !isCredit('vp-edit-6'));
  const old = parseProgress(JSON.stringify({...emptyProgress, trainingChecks:['S03-0','local-Final']}));
  const added = parseProgress(JSON.stringify({...emptyProgress, trainingChecks:nativeKeys}));
  const merged = mergeProgress(mergeProgress(old,added), added);
  assert.equal(merged.trainingChecks.length, 18);
  assert.deepEqual(merged.caseChecks, []);
});
