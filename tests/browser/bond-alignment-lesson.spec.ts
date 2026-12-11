import { expect, test } from '@playwright/test';

test('continues from eye-in-hand, solves the flange correction and blocks cross-camera faults', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/visionpro-engineering-lab/#/lessons/13');
  await page.getByRole('link', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '上下相机对位贴合', exact: true })).toBeVisible();
  await expect(page.locator('.katex')).toHaveCount(1);
  const lab = page.getByRole('region', { name: '上下相机贴合工位' });
  const output = lab.getByTestId('bond-output');
  const naive = lab.getByTestId('bond-naive');
  await expect(lab.getByTestId('bond-reference')).toHaveText('-1.49, 6.47 mm / 8.00°');
  await expect(output).toHaveText('末端 ΔXY 0.49, 3.18 mm · Δθ 8.00°');
  await expect(naive).toHaveText('3.84 mm');
  const angle = lab.getByRole('slider', { name: '靶标角度' });
  for (let i = 0; i < 8; i++) await angle.press('ArrowLeft');
  await expect(naive).toHaveText('0.00 mm');
  await expect(output).toHaveText('末端 ΔXY -1.49, 6.47 mm · Δθ 0.00°');

  await lab.getByRole('button', { name: '下相机旧批次' }).click();
  await expect(lab.getByTestId('bond-cycle')).toHaveText('42 / 41');
  await expect(lab.getByText(/不属于同一贴合周期/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '上相机错用实时位姿' }).click();
  await expect(lab.getByText(/位姿未与本次曝光绑定/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '下相机镜像未处理' }).click();
  await expect(lab.getByText(/轴向校验未通过/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '正常配对' }).click();
  await angle.press('End');
  await expect(lab.getByText(/补偿超出示例限值/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '复位工位' }).click();
  await expect(output).toHaveText('末端 ΔXY 0.49, 3.18 mm · Δθ 8.00°');

  const code = page.getByRole('region', { name: 'BondAlignment.cs · 求贴合目标与末端补偿' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('反解末端的绝对目标');
  const quiz = page.locator('#quiz');
  for (const answer of [
    '各自把基准和方向点映到同一 Base 再求角度',
    '在无滑移且同一持件时保留持件相对末端的位姿',
    '靶标 XY 减去按末端目标角旋转后的持件局部偏置',
    '同一贴合周期和零件，且使用各自正确的曝光记录',
  ]) await quiz.getByRole('radio', { name: answer, exact: true }).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
