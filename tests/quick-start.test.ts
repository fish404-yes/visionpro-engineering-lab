import assert from 'node:assert/strict';
import test from 'node:test';
import { firstScript, frames, scoreCondition, scoreOutput } from '../src/content/first-script.ts';
import { guideIds, guideStages, isGuideId, scriptIds, scriptTasks } from '../src/content/quick-start.ts';
import { checkRepair, motionAt, readCenter, challengePoses } from '../src/domain/fixture-guide.ts';
import { evaluateFixture } from '../src/domain/fixture-practice.ts';
import { emptyProgress, mergeProgress, parseProgress } from '../src/domain/progress.ts';
import { checkScript } from '../src/domain/quick-script.ts';

test('each guide step is reachable once and every line exercise needs a learner edit', () => {
  assert.deepEqual(guideStages.flatMap((stage) => stage.tasks), guideIds);
  assert.equal(new Set(guideIds).size, guideIds.length);
  assert.ok(!isGuideId('script'));
  for (const key of scriptIds) {
    assert.equal(checkScript(key, scriptTasks[key].starter).passed, false);
    const solution = checkScript(key, scriptTasks[key].answer);
    assert.ok(solution.passed);
    assert.ok(solution.trials.length >= 2);
    assert.ok(solution.trials.every((row) => row.actual === row.expected));
  }
});

test('score comparison checks the requested threshold and rejects the inclusive boundary error', () => {
  const wrong = checkScript('limit', 'if (score <= 0.90) return false;');
  assert.equal(wrong.passed, false);
  assert.deepEqual(wrong.trials.map((trial) => trial.actual), ['拦截', '拦截', '通过']);
  assert.equal(checkScript('limit', 'if(score<.9) { return false; }').passed, true);
  assert.equal(checkScript('limit', 'if(score<0.895) return false;').passed, false);
  assert.equal(checkScript('limit', 'if(score>0.90) return false;').passed, false);
  assert.equal(checkScript('limit', 'if(score<90) return false;').passed, false);
});

test('only the expected statement forms are checked, with feedback for punctuation and identifiers', () => {
  assert.ok(checkScript('score', 'var score = match . Score ;').passed);
  assert.ok(!checkScript('score', 'd o u b l e score = match.Score;').passed);
  assert.ok(!checkScript('score', 'double score = match.score;').passed);
  assert.match(checkScript('limit', 'if (score < 0.90) return false；').message, /中文标点/);
  assert.match(checkScript('clear', 'block.Outputs["HasCandidate"].Value = false').message, /分号/);
  assert.ok(!checkScript('clear', 'block.Outputs["Has Candidate"].Value = false;').passed);
  assert.ok(!checkScript('clear', 'block.Outputs["HasCandidate"].Value = "false";').passed);
  assert.ok(!checkScript('clear', 'block.Outputs["HasCandidate"].Value = true;').passed);
  assert.ok(!checkScript('contrast', 'caliper.RunParams.ContrastThreshold = 45;').passed);
  assert.ok(!checkScript('bind', 'roi.SelectedSpaceName = "Product";').passed);
  assert.ok(!checkScript('score', 'double score = match.Score; throw 1;').passed);
});

test('ToolBlock score example agrees with four frames, including a stale high score and a recipe change', () => {
  assert.deepEqual(frames.map(({ found, score }) => scoreOutput(found, score, 0.9)), [true, false, true, false]);
  for (const value of [NaN, Infinity, -1, 1.01]) assert.equal(scoreOutput(true, value, 0.9), false);
  assert.ok(scoreOutput(true, 0.89, 0.89));
  assert.ok(!scoreOutput(true, 0.89, 0.9));
  assert.ok(firstScript(0.89).lines.some(([code]) => code.trim() === scoreCondition(0.89)));
  assert.match(scoreCondition(0.89), /score >= 0\.89/);
});

test('moving to the end of the guide retains the lesson 06 geometry', () => {
  const initial = evaluateFixture(motionAt(0), true);
  assert.deepEqual(initial.hole, { x: 287, y: 160 });
  const end = evaluateFixture(motionAt(100), true);
  assert.deepEqual(end.pose, { x: 320, y: 170, angle: 30 });
  assert.deepEqual([end.hole.x.toFixed(2), end.hole.y.toFixed(2)], ['340.71', '198.12']);
  assert.ok(!end.fixedCoversHole);
});

test('repair requires alignment on two poses plus a blocked third frame', () => {
  const recipe = { x: '50', y: '20', space: 'Product', onMiss: 'stop' };
  const pass = checkRepair(recipe);
  assert.deepEqual(pass.positions, [0, 0]);
  assert.ok(pass.passed);
  const fixed = checkRepair({ ...recipe, space: '#', x: '305', y: '166' });
  assert.equal(fixed.positions[0], 0);
  assert.ok(!fixed.passed);
  assert.ok(!checkRepair({ ...recipe, onMiss: 'reuse' }).passed);
  assert.ok(!checkRepair({ ...recipe, x: '49.9' }).passed);
  assert.equal(readCenter({ ...recipe, y: '' }, challengePoses[0]), null);
  assert.equal(readCenter({ ...recipe, x: 'Infinity' }, challengePoses[1]), null);
});

test('legacy and new backups merge distinct guided tasks independently of quiz and completion', () => {
  const old = parseProgress(JSON.stringify({ ...emptyProgress, guideChecks: undefined }));
  assert.deepEqual(old.guideChecks, []);
  const pack = (checks: unknown) => parseProgress(JSON.stringify({ ...old, guideChecks: checks }));
  const merged = mergeProgress(pack(['observe', 'wire']), pack(['score', 'wire', 'score']));
  assert.deepEqual(merged.guideChecks, ['observe', 'wire', 'score']);
  assert.deepEqual(merged.lessons, {});
  assert.deepEqual(parseProgress(JSON.stringify(merged)), merged);
  assert.throws(() => pack('score'));
  assert.throws(() => pack(['fake']));
  assert.throws(() => pack(null));
});
