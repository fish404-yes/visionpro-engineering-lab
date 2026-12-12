import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { publishedIds } from '../../src/content/catalog.ts';
import { guideIds, scriptIds, scriptTasks } from '../../src/content/quick-start.ts';

const mount = '/visionpro-engineering-lab/';
const lesson = (id: string) => mount + '#/lessons/' + id;

test('follows the practical route from a moving part through wiring, C# and three-frame repair', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(mount);
  if (info.project.name === 'mobile') {
    await expect(page.getByRole('navigation', { name: '核心功能速练' })).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('short-path-title')!.offsetTop < document.getElementById('route-title')!.offsetTop)).toBe(true);
  }
  await page.getByRole('link', { name: '开始跟练' }).click();
  const guide = page.getByRole('region', { name: 'VP 快速上手' });
  const next = guide.getByRole('link', { name: /下一步/ });
  await expect(guide.getByRole('slider')).toBeInViewport();
  await expect(page.locator('#code')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '展开完整课程' })).toBeVisible();
  await expect(guide).toContainText('287.00, 160.00 px');
  await guide.getByRole('button', { name: '移动到 30°' }).click();
  await expect(guide).toContainText('340.71, 198.12 px');
  await expect(guide).toContainText('1/8');
  await guide.getByRole('button', { name: '回示教位' }).click();
  await expect(guide).toContainText('287.00, 160.00 px');
  await next.click();

  await guide.getByLabel('Fixture · 位姿输入').selectOption({ label: 'match.Score' });
  await guide.getByRole('button', { name: '检查接线' }).click();
  await expect(guide).toContainText('已接对 0 / 3');
  await expect(guide).toContainText('1/8');
  await guide.getByLabel('Fixture · 位姿输入').selectOption({ label: 'match.GetPose()' });
  await guide.getByLabel('Caliper · 检测图').selectOption({ label: 'Fixture.OutputImage' });
  await guide.getByLabel('Caliper · 区域空间').selectOption({ label: '本次 Product 的完整空间名' });
  await guide.getByRole('button', { name: '检查接线' }).click();
  await expect(guide).toContainText('三处都接对了');
  await page.goto(mount);
  await page.getByRole('link', { name: '继续跟练' }).click();
  await expect(guide).toContainText('2/8');
  await expect(guide).toContainText('把模板匹配分数取出来');

  const editor = guide.getByRole('textbox', { name: '修改这一行 C#' });
  const check = guide.getByRole('button', { name: '检查代码' });
  for (const id of scriptIds) {
    const task = scriptTasks[id];
    await expect(editor).toHaveValue(task.starter);
    if (id === 'limit') {
      await editor.fill('if (score <= 0.90) return false;');
      await check.click();
      await expect(guide.locator('tbody tr').nth(1)).toHaveText('0.90拦截通过');
      await expect(guide).toContainText('3/8');
      await guide.getByRole('button', { name: '重置代码' }).click();
      await expect(editor).toHaveValue(task.starter);
    }
    await check.click();
    await expect(guide.locator('.guide-message.warn')).toBeVisible();
    await guide.getByRole('button', { name: '提示' }).click();
    await expect(guide).toContainText(task.hint);
    await guide.getByRole('button', { name: '看参考写法' }).click();
    await expect(guide.locator('.guide-help code')).toHaveText(task.answer);
    await editor.fill(task.answer);
    await expect(guide.locator('.guide-message')).toHaveCount(0);
    await check.click();
    await expect(guide).toContainText('所有样例通过');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await next.click();
  }

  await guide.getByRole('button', { name: '验证三帧' }).click();
  await expect(guide).toContainText('再检查一次配方');
  await guide.getByRole('button', { name: /提示 0/ }).click();
  await expect(guide).toContainText('两张图');
  await guide.getByLabel('检测框绑定空间').selectOption('Product');
  await expect(guide).toContainText('视野外');
  await guide.getByLabel('中心 X').fill('50');
  await guide.getByLabel('中心 Y').fill('20');
  await guide.getByRole('button', { name: '示教时 0°' }).click();
  await guide.getByLabel('第三帧没有定位结果').selectOption('reuse');
  await guide.getByRole('button', { name: '验证三帧' }).click();
  await expect(guide).toContainText('漏检帧应清空结果');
  await expect(guide).toContainText('7/8');
  await guide.getByLabel('第三帧没有定位结果').selectOption('stop');
  await guide.getByRole('button', { name: '验证三帧' }).click();
  await expect(guide).toContainText('三帧验证通过');
  await expect(guide).toContainText('8/8');
  await page.reload();
  await expect(guide).toContainText('8/8');
  await guide.getByRole('link', { name: '完成跟练，去测验' }).click();
  await expect(page.locator('#quiz')).toBeInViewport();
  await expect(page.getByRole('button', { name: '标记已学完' })).toBeEnabled();

  await page.getByRole('button', { name: '学习记录', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 JSON' }).click();
  const backup = await readFile(await (await downloaded).path());
  expect(JSON.parse(backup.toString()).guideChecks).toEqual(guideIds);
  expect(backup.toString()).not.toContain('match.Score');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: '学习记录', exact: true }).click();
  await page.getByLabel('导入学习记录文件').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: backup });
  await expect(page.getByText('已合并并保存学习记录。')).toBeVisible();
  await page.getByRole('button', { name: '关闭学习记录' }).click();
  await expect(guide).toContainText('8/8');
  await page.goto(mount);
  await expect(page.getByRole('link', { name: /再练一次/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('connects the first ToolBlock example to the boundary exercise and real C# download', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(mount);
  await page.getByRole('link', { name: /写第一个 ToolBlock 脚本/ }).click();
  const lab = page.getByRole('region', { name: '第一个 ToolBlock 脚本' });
  await expect(lab).toBeInViewport();
  await expect(page.getByRole('link', { name: /继续第 02 课/ })).toBeVisible();
  for (const [name, state] of [['正常匹配', 'true'], ['低分', 'false'], ['临界分', 'true'], ['没有匹配', 'false']]) {
    await lab.getByRole('button', { name: new RegExp(name) }).click();
    await expect(lab).toContainText('ScoreOK = ' + state);
  }
  await lab.getByRole('button', { name: /临界分/ }).click();
  await lab.getByRole('slider', { name: '最低分' }).press('ArrowRight');
  await expect(lab).toContainText('ScoreOK = false');
  await lab.getByRole('button', { name: '在 VP 里搭一遍' }).click();
  await expect(lab.locator('.code-scroll')).toContainText('score >= 0.91');
  await lab.getByRole('button', { name: '逐行讲解' }).click();
  await expect(lab.locator('.code-annotations')).toContainText('无需默认调度');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await lab.getByRole('link', { name: '用 if 练习分数边界' }).click();
  await expect(page.getByRole('textbox', { name: '修改这一行 C#' })).toBeInViewport();
  const downloading = page.waitForEvent('download');
  await page.getByRole('link', { name: '纯 C# 控制台练习' }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe('ScoreCheck.cs');
  expect(await readFile(await file.path(), 'utf8')).toContain('if (score < 0.80) return false;');
});

test('keeps every course accessible with a mobile-friendly first action and chapter shortcuts', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 });
  for (const id of publishedIds) {
    await page.goto(lesson(id));
    await expect(page.locator('.lesson-heading .label-pill')).toContainText('第 ' + id + ' 课');
    if (id === '06') {
      await expect(page.getByRole('slider', { name: '移动并旋转工件' })).toBeInViewport();
    } else {
      await expect(page.getByRole('navigation', { name: '快速学习' })).toBeInViewport();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('link', { name: '先做实验' }).click();
  await expect(page.locator('#exercise')).toBeInViewport();
  await page.getByRole('link', { name: '读 C#' }).click();
  await expect(page.locator('#code')).toBeInViewport();
  await page.getByRole('link', { name: '跟着配置' }).click();
  await expect(page.locator('#setup')).toBeInViewport();
});
