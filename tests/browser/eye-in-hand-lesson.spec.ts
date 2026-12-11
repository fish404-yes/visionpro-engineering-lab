import { expect, test } from '@playwright/test';

test('opens lesson 13 from nine-point calibration and diagnoses an unbound wrist pose', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/visionpro-engineering-lab/#/lessons/12');
  await page.getByRole('link', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '眼在手上定位', exact: true })).toBeVisible();
  await expect(page.locator('.katex')).toHaveCount(1);
  const lab = page.getByRole('region', { name: '腕载相机定位工位' });
  const cameraPoint = lab.getByTestId('eye-camera-point');
  const output = lab.getByTestId('eye-output');
  const select = lab.getByLabel('换算所用位姿', { exact: true });
  await expect(output).toHaveText('Base XY 510.00, 210.00 mm');
  await expect(cameraPoint).toHaveText('18.50, -22.92 mm');
  await lab.getByRole('button', { name: '模拟拍后移动' }).click();
  await expect(output).toHaveText('Base XY 510.00, 210.00 mm');
  await expect(cameraPoint).toHaveText('18.50, -22.92 mm');

  await select.selectOption('live');
  await expect(lab.getByTestId('eye-sequence')).toHaveText('1 / 2');
  await expect(lab.getByTestId('eye-prediction')).toHaveText('523.72, 190.45 mm / 23.89 mm');
  await expect(lab.getByText('位姿序号与曝光记录不一致')).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '拍照并锁存' }).click();
  await expect(lab.getByTestId('eye-sequence')).toHaveText('2 / 2');
  await expect(cameraPoint).toHaveText('13.51, 0.44 mm');
  await expect(output).toHaveText('Base XY 510.00, 210.00 mm');
  await select.selectOption('live');
  await expect(lab.getByText('实时位姿没有曝光绑定')).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '复位工位' }).click();
  await expect(output).toHaveText('Base XY 510.00, 210.00 mm');

  const code = page.getByRole('region', { name: 'EyeInHand.cs · 按曝光位姿换算到 Base' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('再用曝光瞬间的末端位姿');
  const quiz = page.locator('#quiz');
  for (const answer of [
    '先相机到末端，再末端到 Base', '使用已与本帧曝光同步并绑定的末端位姿',
    '有效深度或经验证的测量平面约束', '将两段变换的末端参考统一后再相乘',
  ]) await quiz.getByRole('radio', { name: answer, exact: true }).check();
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
