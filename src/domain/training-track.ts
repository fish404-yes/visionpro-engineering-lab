export const scriptNumbers = Array.from({ length: 16 }, (_, i) => 'S' + String(i + 1).padStart(2, '0'));
export const stages = ['观察', '单步', '跟着敲', '改功能', '自测'];
export const flows = ['measure', 'marks', 'batch'] as const;

export function isCredit(value: unknown): value is string {
  return typeof value === 'string' && /^(S(0[1-9]|1[0-6])-[0-4]|flow-(measure|marks|batch)|local-(S(0[1-9]|1[0-6])|Final)|vp-(contrast|wiring|edit-[0-5]|case-[0-7]))$/.test(value);
}

export function localReport(input: unknown) {
  if (!input || typeof input !== 'object' || !('format' in input) || input.format !== 'vp-lab-local-1') return null;
  if (!('task' in input) || typeof input.task !== 'string' || !isCredit('local-' + input.task) ||
      !('total' in input) || typeof input.total !== 'number' || input.total !== (input.task === 'Final' ? 10 : 4) ||
      !('passed' in input) || typeof input.passed !== 'number' || !Number.isInteger(input.passed) ||
      input.passed < 0 || input.passed > input.total) throw new Error('本地练习结果格式有误。');
  if (input.passed !== input.total) throw new Error(input.task + ' 通过 ' + input.passed + '/' + input.total + '，修正后再导入。');
  return input.task;
}

export function nextStage(id: string, checks: string[]) {
  return stages.findIndex((_, i) => !checks.includes(id + '-' + i));
}

export function studyPlan(checks: string[], mistakes: string[]) {
  const pending = scriptNumbers.filter(id => nextStage(id, checks) >= 0);
  const review = mistakes.filter(key => key.startsWith('S') && !checks.includes(key));
  const next = review[0]?.split('-')[0] ??
    pending.find(id => checks.some(key => key.startsWith(id + '-'))) ?? pending[0];
  return { next, review, count: scriptNumbers.length - pending.length };
}
