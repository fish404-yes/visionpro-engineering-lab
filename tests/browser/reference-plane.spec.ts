import { expect, test } from '@playwright/test';

test('fits one cell, rejects bad references, recovers from missing glue and saves lesson 17 progress', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/visionpro-engineering-lab/#/lessons/16');
  await page.getByRole('link', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '3D 基准面拟合', exact: true })).toBeVisible();
  await expect(page.locator('.math-block .katex')).toBeVisible();
  for (const [name, explanation] of [
    ['ReferencePlane.cs · 拟合基材与复核胶高', '行列式接近零'],
    ['PlaneCandidate.cs · 读取原生拟合结果', '当前高度图的 SelectedSpaceName3D'],
  ]) {
    const code = page.getByRole('region', { name });
    await code.getByRole('button', { name: '逐行讲解' }).click();
    await expect(code.locator('.code-annotations')).toContainText(explanation);
  }
  await expect(page.locator('#lesson-sources a[href$="Cog3DRangeImagePlaneEstimatorResult.htm"]')).toBeVisible();
  const lab = page.getByRole('region', { name: '四电芯基准面拟合工位' });
  const report = lab.getByRole('region', { name: '本轮基准与高度' });
  const reading = (name: string) => report.getByText(name, { exact: true }).locator('..').locator('dd');
  const pattern = lab.getByLabel('拟合取样范围');
  const column = lab.getByRole('slider', { name: '剖面列偏移' });
  const reset = lab.getByRole('button', { name: '重置实验' });
  await expect(lab.getByRole('img')).toHaveCount(2);
  await expect(reading('参与 / 候选')).toHaveText('15 / 15 点');
  await expect(reading('胶顶 Z')).toHaveText('0.780 mm');
  await expect(reading('同位置基准 Z')).toHaveText('0.360 mm');
  await expect(reading('沿 Z 高度差')).toHaveText('0.420 mm');
  await expect(reading('法向距离')).toHaveText('0.418 mm');
  const tiltY = lab.getByRole('slider', { name: '沿 Y 倾斜' });
  for (let step = 0; step < 10; step++) await tiltY.press('ArrowRight');
  await expect(reading('法向距离')).toHaveText('0.420 mm');
  await lab.getByRole('slider', { name: '沿 X 倾斜' }).press('End');
  await column.press('End');
  await expect(reading('沿 Z 高度差')).toHaveText('0.420 mm');
  await reset.click();

  await pattern.selectOption('mixed');
  await expect(reading('拟合 RMS')).toHaveText('0.206 mm');
  await expect(report).toContainText('拟合残差超限');
  await pattern.selectOption('bead');
  await expect(reading('拟合 RMS')).toHaveText('0.000 mm');
  await expect(reading('最大复核误差')).toHaveText('0.420 mm');
  await expect(report).toContainText('独立基材点复核失败');
  await expect(reading('同位置基准 Z')).toHaveText('—');
  await expect(reading('沿 Z 高度差')).toHaveText('—');
  await expect(reading('法向距离')).toHaveText('—');
  await pattern.selectOption('narrow');
  await expect(report).toContainText('基材取样跨度不足');
  await pattern.selectOption('line');
  await expect(report).toContainText('XY 共线');
  await expect(reading('拟合 RMS')).toHaveText('—');

  await pattern.selectOption('distributed');
  await lab.getByRole('checkbox', { name: '中心毛刺 +0.250 mm' }).check();
  await expect(report).toContainText('拟合残差超限');
  await lab.getByRole('checkbox', { name: '排除中心点' }).check();
  await expect(reading('参与 / 候选')).toHaveText('14 / 15 点');
  await expect(reading('沿 Z 高度差')).toHaveText('0.420 mm');
  for (const [name, reason] of [['3 号', '缺测码'], ['4 号', '掩膜无效']]) {
    await reset.click();
    await lab.getByRole('button', { name, exact: true }).click();
    await expect(report).toContainText('基准通过，胶顶' + reason);
    await expect(reading('同位置基准 Z')).toHaveText('0.360 mm');
    await expect(reading('胶顶 Z')).toHaveText('—');
    await expect(reading('法向距离')).toHaveText('—');
    await column.press('End');
    await expect(reading('沿 Z 高度差')).toHaveText('0.420 mm');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  for (const name of ['在同一基材上沿两个方向分散取样', '0.420 mm 和约 0.418 mm',
    '拦截结果，检查取样是否落在胶顶', '保留本颗基准，记录该测点缺测并跳过其高度']) {
    await page.getByRole('radio', { name, exact: true }).check();
  }
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('本次答对 4/4')).toBeVisible();
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
});
