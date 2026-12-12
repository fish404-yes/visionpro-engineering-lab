import records from '../content/training-traces.json' with { type: 'json' };
import type { ScriptTask } from '../content/training.ts';

export function tracesFor(id: string) {
  return records[id as keyof typeof records];
}

export function body(task: ScriptTask, fixed: boolean) {
  return task.lines.map(([code,,, revision]) => fixed && revision ? revision : code).join('\n');
}

export function startCode(task: ScriptTask) {
  return task.lines.map(([code,,, revision], i) =>
    revision || i === task.lines.length - 1 ? '// 在这里补一行' : code).join('\n');
}

// This checks a prescribed transcription. No interpretation of arbitrary C#.
function tokens(source: string) {
  return source.match(/\$?"(?:[^"\\]|\\.)*"|[A-Za-z_]\w*|\d+(?:\.\d+)?|==|!=|>=|<=|&&|\|\||\+\+|=>|\?\.|\?\?|[^\s]/g) ?? [];
}

export function checkBody(task: ScriptTask, fixed: boolean, source: string) {
  const expected = body(task, fixed).split('\n');
  const lines = source.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('//'));
  const mismatch = expected.findIndex((line, i) => JSON.stringify(tokens(line)) !== JSON.stringify(tokens(lines[i] ?? '')));
  if (mismatch !== -1) {
    const code = lines[mismatch] ?? '';
    const hint = /[；。“”（）]/.test(code) ? '切换到英文标点。'
      : code && expected[mismatch].endsWith(';') && !code.endsWith(';') ? '检查结尾的英文分号。'
      : fixed && task.lines[mismatch][3] ? task.tip : task.lines[mismatch][1];
    return '对照示例第 ' + (mismatch + 1) + ' 行。' + hint;
  }
  return lines.length === expected.length ? '' : '有多余的语句，请只写方法体。';
}

export function quizOptions(id: string) {
  const { before, after } = tracesFor(id);
  const answer = after[3].output;
  const options = [...new Set([answer, before[3].output, ...after.map(t => t.output), ...before.map(t => t.output)])].slice(0, 3);
  const offset = Number(id.slice(1)) % options.length;
  return [...options.slice(offset), ...options.slice(0,offset)];
}
