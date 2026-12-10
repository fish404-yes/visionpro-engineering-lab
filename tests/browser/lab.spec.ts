import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { sourceIds } from '../../src/content/sources.ts';

const mount = '/visionpro-engineering-lab/';
const url = (path = '/') => mount + '#' + path;

async function openNav(page: Page, name: string, mobile: boolean) {
  if (mobile) await page.getByRole('button', { name: '打开课程导航' }).click();
  await page.getByRole('navigation', { name: '课程导航', exact: true }).getByRole('link', { name, exact: true }).click();
}

test('navigates the published workbench, all lessons, planned status and official citations', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(mount);
  await expect(page.getByRole('heading', { name: '学习工作台' })).toBeVisible();
  await openNav(page, '课程目录', info.project.name === 'mobile');
  await expect(page.getByRole('main').locator('.directory-main li')).toHaveCount(22);
  await expect(page.getByRole('main').locator('.directory-main').getByText('待开发', { exact: true })).toHaveCount(14);
  await page.getByRole('main').getByRole('link', { name: /22 工业视觉项目验收/ }).click();
  await expect(page.getByText('第 22 课 · 待开发')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: '课程目录' })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: /03 工具参数读取/ }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: '工具参数读取、修改与执行' })).toBeVisible();
  await openNav(page, '官方资料', info.project.name === 'mobile');
  await expect(page.getByRole('heading', { name: '官方资料', exact: true })).toBeVisible();
  const links = page.getByRole('main').locator('.source-list a');
  await expect(links).toHaveCount(sourceIds.length);
  for (const link of await links.all()) await expect(link).toHaveAttribute('href', /^https:\/\/docs\.cognex\.com\//);
  expect(errors).toEqual([]);
});

test('reads lesson diagrams, annotated C# and copied text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(url('/lessons/01'));
  await page.getByRole('button', { name: /工具结果 Convert.OutputImage/ }).click();
  await expect(page.locator('.step-figure p')).toContainText('最近运行');
  await expect(page.locator('.code-line .hljs-keyword').first()).toBeAttached();
  await page.getByRole('button', { name: '逐行讲解' }).click();
  await expect(page.locator('.code-annotations li')).toHaveCount(17);
  await expect(page.locator('.code-annotations')).toContainText('本轮块状态');
  await page.getByRole('button', { name: '复制代码' }).click();
  await expect(page.getByRole('button', { name: '已复制' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('block.Inputs["InputImage"].Value = image;');

  await page.goto(url('/lessons/02'));
  await expect(page.locator('.code-scope')).toContainText('原生 VisionPro');
  await expect(page.getByRole('heading', { name: '原生环境与二次封装' })).toBeVisible();
});

test('evaluates presets and sliders, blocks failed picks, and persists all experiment checks', async ({ page, request }) => {
  await page.goto(url('/lab/single-pick'));
  const decision = page.getByRole('region', { name: '本轮决策' });
  await expect(decision).toContainText('模拟输出有效');
  await page.getByRole('button', { name: '记录本轮验证' }).click();
  await page.getByRole('button', { name: '低分匹配' }).click();
  await expect(decision).toContainText('模拟输出已拦截');
  await expect(decision).toContainText('分数低于门限');
  await expect(decision).not.toContainText('Base 目标');
  await page.getByRole('button', { name: '坐标越界' }).click();
  await expect(decision).toContainText('抓取位置超出 Base XY 允许范围');
  await page.getByRole('button', { name: '记录本轮验证' }).click();
  await page.getByRole('button', { name: '帧号过期' }).click();
  await expect(decision).toContainText('帧号不匹配或结果过期');
  await page.getByRole('button', { name: '记录本轮验证' }).click();
  await expect(page.getByRole('region', { name: '实战验证' })).toContainText('3 / 3');
  await page.getByRole('button', { name: '重置参数' }).click();
  await page.getByRole('slider', { name: '定位点 u' }).press('ArrowRight');
  await expect(page.getByRole('slider', { name: '定位点 u' })).toHaveValue('357');
  await page.getByText('示教点、抓取偏置与标定').click();
  await page.getByRole('slider', { name: '抓取偏置 Δu' }).press('ArrowLeft');
  await expect(page.getByRole('slider', { name: '抓取偏置 Δu' })).toHaveValue('56');
  await page.getByRole('checkbox', { name: '匹配到模板' }).uncheck();
  await expect(decision).toContainText('未定位到模板');
  await expect(page.locator('.katex')).toHaveCount(2);
  const flow = await request.get(mount + 'diagrams/single-pick-flow.html');
  expect(flow.ok()).toBeTruthy();
  expect(await flow.text()).toContain('固定相机单点抓取流程');
  await page.reload();
  await expect(page.getByRole('region', { name: '实战验证' })).toContainText('3 / 3');
});

test('saves quiz results, restores local progress on reload and round-trips an exported file', async ({ page }) => {
  await page.goto(url('/lessons/01'));
  await page.getByRole('radio', { name: '块输入到工具 InputImage 的连线' }).check();
  await page.getByRole('radio', { name: '当前运行状态符合约定，且本次输出对象和帧号都有效' }).check();
  await page.getByRole('radio', { name: '实际对象是 CogImage8Grey' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('status')).toHaveText('本次答对 3/3');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
  await expect(page.getByText('最近测验 3/3')).toBeVisible();

  await page.getByRole('button', { name: '学习记录', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 JSON' }).click();
  const exported = await readFile(await (await downloadPromise).path());
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('button', { name: '标记已学完' })).toBeEnabled();
  await page.getByRole('button', { name: '学习记录', exact: true }).click();
  const fileInput = page.getByLabel('导入学习记录文件');
  await fileInput.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await expect(page.getByText('文件不是有效的 JSON。')).toBeVisible();
  await fileInput.setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: exported });
  await expect(page.getByText('已合并并保存学习记录。')).toBeVisible();
  await page.getByRole('button', { name: '关闭学习记录' }).click();
  await page.goto(url());
  await expect(page.getByRole('progressbar', { name: '已发布课程完成量' })).toHaveAttribute('value', '1');
  await expect(page.getByRole('heading', { name: '已掌握知识' }).locator('..')).toContainText('ToolBlock 与数据传递');
});

test('retains theme and fits the viewport across pages', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(mount);
  await page.getByRole('button', { name: '切换到深色主题' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const route of ['/', '/curriculum', '/lessons/02', '/lab/single-pick', '/sources']) {
    await page.goto(url(route));
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  }
  await page.getByRole('button', { name: '切换到浅色主题' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
