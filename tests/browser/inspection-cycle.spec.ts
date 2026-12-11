import { expect, test } from '@playwright/test';

const mount = '/visionpro-engineering-lab/';

test('replays dynamic inspection, blocks stale data and saves the lesson 15 quiz', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(mount + '#/lessons/14');
  await page.getByRole('link', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '循环检测与动态 ROI', exact: true })).toBeVisible();
  const code = page.getByRole('region', { name: 'DynamicCaliper.cs · 用同帧位姿驱动 ROI' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('用本帧变换更新产品空间');

  const station = page.getByRole('region', { name: '逐帧循环检测工位' });
  const output = station.getByRole('region', { name: '本轮输出' });
  const next = station.getByRole('button', { name: '处理下一帧' });
  const dynamicRoi = station.locator('polygon[aria-label="当前帧动态 ROI"]');
  const fixedRoi = station.locator('polygon[aria-label="固定像素 ROI"]');
  await expect(output).toContainText('等待第一轮');
  await next.click();
  await expect(output).toContainText('请求 1 / 帧 101');
  await expect(output).toContainText('(292.00, 160.00) px');
  const reference = await dynamicRoi.getAttribute('points');
  expect(reference).toBeTruthy();
  await station.getByRole('checkbox', { name: '对照固定像素 ROI' }).check();
  await next.click();
  await expect(output).toContainText('请求 2 / 帧 102');
  await expect(output).toContainText('(344.93, 200.56) px');
  await expect(fixedRoi).toHaveAttribute('points', reference!);
  expect(await dynamicRoi.getAttribute('points')).not.toEqual(reference);

  for (const reason of ['本轮无有效定位', '旧图或重复帧', '位姿帧号与图像帧号不一致']) {
    await next.click();
    await expect(output).toContainText(reason);
    await expect(output).toContainText('本轮无可发布结果');
    await expect(output.getByText('发布绑定')).toHaveCount(0);
    await expect(dynamicRoi).toHaveCount(0);
  }
  await next.click();
  await expect(output).toContainText('请求 6 / 帧 106');
  await expect(station.getByRole('table', { name: '循环记录' }).getByRole('row')).toHaveCount(7);
  await expect(next).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await station.getByRole('button', { name: '重置回放' }).click();
  await expect(output).toContainText('等待第一轮');
  await expect(station.getByRole('table')).toHaveCount(0);
  await expect(next).toBeEnabled();

  await page.getByRole('radio', { name: '保留产品局部数值，用本帧位姿重建 Product 并给卡尺输入新输出图' }).check();
  await page.getByRole('radio', { name: '在收图阶段拒绝 102，最近准入帧仍为 103' }).check();
  await page.getByRole('radio', { name: '拦截旧位姿并清空本轮可发布数值' }).check();
  await page.getByRole('radio', { name: '请求号、实际来源帧号、有效状态和测量快照' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('本次答对 4/4')).toBeVisible();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
});
