import { test, expect } from '@playwright/test';
import { training } from '../../src/content/training.ts';
import { transfer } from '../../src/content/training-links.ts';
import { lessons } from '../../src/content/lessons.ts';
import { flows } from '../../src/domain/training-track.ts';
import { plans } from '../../src/domain/assembly.ts';

const root = '/visionpro-engineering-lab/#/';
test.beforeEach(async ({page}, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  page.setDefaultTimeout(10000);
});

test('script studio replays loop, checks two edits, remembers a quiz and imports a separate local result', async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const btn = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await page.goto(root);
  await page.locator('.study-links a').first().click();
  await expect(page.locator('.train-list a')).toHaveCount(16);
  for (const [id, task] of Object.entries(training)) {
    expect(lessons[task.lesson].snippet.lines.some(([code]) => code.includes(transfer[id][0])), id).toBe(true);
  }
  await page.getByRole('link', { name: /S12.*别漏掉/ }).click();
  await page.locator('.train-data button').first().click();
  await expect(page.locator('.train-panel')).toContainText('再比较其他行');
  await page.locator('.train-data button').nth(1).click();
  await btn('继续 · 单步');
  await btn('下一步');
  await expect(page.locator('.train-watch')).toContainText('i=0');
  await btn('直接看输出');
  await expect(page.locator('.train-watch')).toContainText('本帧输出 0');
  await btn('已读完这帧');
  await btn('继续 · 跟着敲');
  const input = page.getByLabel('C# 方法体');
  await btn('核对写法');
  await expect(page.locator('.train-panel')).toContainText('对照示例第');
  await input.fill(training.S12.lines.map(row => row[0]).join('\n'));
  await btn('核对写法');
  await btn('继续 · 改功能');
  await input.fill((await input.inputValue()).replace('ok.Length - 1', 'ok.Length'));
  await btn('核对写法');
  await page.getByText('单步看修改后的结果').click();
  await btn('直接看输出');
  await expect(page.locator('.train-watch').last()).toContainText('本帧输出 1');
  await btn('继续 · 自测');
  await btn('2');
  await expect(page.locator('.train-panel')).toContainText('再试一次');
  await page.reload();
  await btn('3');
  await expect(page.getByRole('link',{ name: '下一题 S13' })).toBeVisible();
  await page.getByText('迁移到 VP', { exact: false }).first().click();
  await expect(page.locator('.code-frame').first()).toBeVisible();
  await expect(page.getByRole('link', { name: '下载工程', exact: true })).toHaveAttribute('href', /csharp-training.zip$/);
  await btn('学习记录');
  const upload = (passed: number) => page.getByLabel('导入学习记录文件').setInputFiles({
    name:'Final.result.json', mimeType:'application/json', buffer: Buffer.from(JSON.stringify({format:'vp-lab-local-1', task:'Final', total:10, passed})),
  });
  await upload(8);
  await expect(page.locator('.record-message')).toContainText('修正后再导入');
  await upload(10);
  await expect(page.locator('.record-message')).toContainText('本地自测结果已导入');
  await btn('关闭学习记录');
  await page.getByRole('link', {name:'全部脚本'}).click();
  await expect(page.locator('.training')).toContainText('已导入本地 10/10 记录');
  await expect(page.locator('.training')).toContainText('已完成 1 / 16');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('build from scratch and troubleshoot three projects across twelve samples', async ({page}) => {
  test.setTimeout(60000);
  await page.goto(root + 'assembly');
  const click = (name: string) => page.getByRole('button',{ name, exact:true }).click();
  for (const key of flows) {
    const plan = plans[key];
    await page.getByRole('link',{name: plan.title}).click();
    const result = page.locator('.flow-build [role=status]');
    if (key === 'measure') {
      await click('PMAlign');
      await click('输入图像');
      await click('运行本帧');
      await expect(result).toContainText('第 1 步');
      await click('上移输入图像');
      await click('删除PMAlign');
      for (const [tool] of plan.nodes.slice(1)) await click(tool);
      await page.locator('.train-port select').selectOption(String(1-plan.correct));
    } else await click('载入故障流程');
    await click('运行本帧');
    await expect(result).toContainText(plan.repair);
    await page.locator('.train-port select').selectOption(String(plan.correct));
    await click('单步运行');
    await expect(result).toContainText('图像 #101');
    for (const [i, title] of plan.samples.entries()) {
      await click(title);
      await click('运行本帧');
      await expect(result).toContainText(plan.expected[i]);
    }
    await expect(result).toContainText('四组验收通过');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.reload();
  await expect(page.locator('.train-projects svg')).toHaveCount(3);
});
