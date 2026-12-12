import test from 'node:test';
import assert from 'node:assert/strict';
import { training } from '../src/content/training.ts';
import { body, checkBody, quizOptions, startCode, tracesFor } from '../src/domain/training.ts';
import { flows, localReport, scriptNumbers, studyPlan } from '../src/domain/training-track.ts';
import { inspectSetup, plans, trial } from '../src/domain/assembly.ts';
import { parseProgress, emptyProgress, mergeProgress } from '../src/domain/progress.ts';

test('each script has before and after recordings, genuine counterexamples and a separate quiz', () => {
  assert.deepEqual(Object.keys(training), scriptNumbers);
  for (const [id, task] of Object.entries(training)) {
    const { before, after } = tracesFor(id);
    assert.equal(before.length, 4);
    assert.equal(after.length, 4);
    assert.notEqual(before[1].output, task.samples[1][1]);
    for (const [i, row] of after.entries()) {
      assert.equal(row.output, task.samples[i][1]);
      for (const record of [...row.steps, ...before[i].steps]) {
        assert.ok(task.lines[record.line][2]);
        assert.ok(record.value);
      }
    }
    assert.ok(quizOptions(id).includes(task.samples[3][1]));
    assert.ok(quizOptions(id).length >= 2);
    assert.ok(checkBody(task, false, startCode(task)));
    assert.ok(checkBody(task, true, body(task, false)));
    assert.equal(checkBody(task, false, body(task, false)), '');
    assert.equal(checkBody(task, true, body(task, true)), '');
  }
});

test('tracing handles early return and fourth loop iteration, checker keeps quoted spaces and operator boundaries', () => {
  assert.equal(tracesFor('S11').after[1].steps.at(-1)?.line, 2);
  assert.equal(tracesFor('S12').before[1].steps.length, 8);
  assert.equal(tracesFor('S12').after[1].steps.length, 10);
  const t = training.S02;
  assert.ok(checkBody(t, true, body(t, true).replace('>=', '> =')));
  assert.ok(checkBody(t, true, body(t, true).replace('OK', 'O K')));
  assert.ok(checkBody(t, true, body(t, true) + '\nreturn false;'));
  assert.equal(checkBody(t, true, '// note\n' + body(t, true).replace('>= ', '>=')), '');
});

test('website checks, self-reported local tests and flow checks remain independent', () => {
  const note = { format: 'vp-lab-local-1', task: 'Final', passed: 10, total: 10 };
  assert.equal(localReport(note), 'Final');
  assert.equal(localReport(emptyProgress), null);
  for (const change of [{ task: 'S01' }, { passed: 9 }, { task: 'S17' }, { total: 11 }]) {
    assert.throws(() => localReport({ ...note, ...change }));
  }
  const read = (trainingChecks?: string[]) => parseProgress(JSON.stringify({ ...emptyProgress, trainingChecks, trainingMistakes: undefined }));
  assert.deepEqual(read().trainingChecks, []);
  assert.throws(() => read(['S01-5']));
  const checks = mergeProgress(read(['S01-1']),read(['local-S02','S01-1','flow-batch','local-Final'])).trainingChecks;
  assert.equal(checks.length, 4);
  assert.deepEqual(studyPlan(checks, ['S03-3','S01-1','flow-measure']), { next:'S03', review:['S03-3'], count:0 });
});

test('assembly projects check order, data source, measured tolerances and blocked outputs', () => {
  for (const key of flows) {
    const plan = plans[key];
    const order = plan.nodes.map(node => node[0]);
    assert.ok(inspectSetup(key, [], plan.correct));
    assert.ok(inspectSetup(key, order.slice().reverse(), plan.correct));
    assert.ok(inspectSetup(key, order, 1 - plan.correct));
    assert.equal(inspectSetup(key, order, plan.correct), '');
    assert.deepEqual(plan.samples.map((_, i) => trial(key, i).status), plan.expected);
  }
  assert.ok(trial('batch',1).log.join().includes('40.80'));
  assert.equal(trial('batch',3).points.length, 3);
  assert.equal(trial('marks',2).result, '无抓取输出');
  assert.ok(Math.abs(parseFloat(trial('measure',0).result) - parseFloat(trial('measure',1).result)) < .05);
});
