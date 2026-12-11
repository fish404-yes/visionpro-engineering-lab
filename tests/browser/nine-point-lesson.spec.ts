import { expect, test } from '@playwright/test';

test('opens lesson 12 from rotation compensation, trains nine points and verifies safe publication', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/visionpro-engineering-lab/#/lessons/11');
  await page.getByRole('link', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '九点标定与机械手联调', exact: true })).toBeVisible();
  await expect(page.locator('.katex')).toHaveCount(1);
  const lab = page.getByRole('region', { name: '九点标定工位' });
  const fit = lab.getByRole('button', { name: '拟合九点' });
  const verify = lab.getByRole('button', { name: '验证独立点' });
  const training = lab.getByTestId('calibration-training');
  const output = lab.getByTestId('calibration-output');
  await expect(verify).toBeDisabled();
  await fit.click();
  await expect(training).toHaveText('0.00 / 0.00 mm');
  await expect(output).toHaveCount(0);
  await verify.click();
  await expect(output).toHaveText('Base XY 513.58, 207.56 mm');
  await lab.getByRole('checkbox', { name: '图像请求与标定版本一致' }).uncheck();
  await expect(lab.getByText(/请求或标定版本不匹配/)).toBeVisible();
  await expect(output).toHaveCount(0);

  await lab.getByRole('button', { name: '2、8 号点错配' }).click();
  await lab.getByLabel('查看训练点对').selectOption('1');
  await expect(lab.getByTestId('calibration-pair')).toHaveText(/320.00, 145.00 px/);
  await fit.click();
  await expect(lab.getByText(/训练点残差超限/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '改变工作平面' }).click();
  await fit.click();
  await expect(training).toHaveText('0.00 / 0.00 mm');
  await verify.click();
  await expect(lab.getByTestId('calibration-independent')).toHaveText('1.44 / 1.44 mm');
  await expect(lab.getByText(/独立检验误差超限/)).toBeVisible();

  await lab.getByRole('button', { name: '工作区外推' }).click();
  await fit.click();
  await verify.click();
  await expect(lab.getByTestId('calibration-prediction')).toHaveText('527.06, 200.08 mm');
  await expect(lab.getByTestId('calibration-independent')).toHaveText('0.00 / 0.00 mm');
  await expect(lab.getByText(/禁止外推发布/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await lab.getByRole('button', { name: '九点共线' }).click();
  await fit.click();
  await expect(lab.getByText(/点表退化/)).toBeVisible();
  await expect(verify).toBeDisabled();

  const code = page.getByRole('region', { name: 'NinePointCalibration.cs · 训练并映射原图点' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('SDK 返回的是未标定空间单位');
  const quiz = page.locator('#quiz');
  for (const answer of [
    '还要在实际工作平面核对独立点物理误差', '判定点表退化，重新按二维工作区采集',
    '它使用未标定空间的单位', '保留诊断预测，拦截本轮可发布候选',
  ]) {
    await quiz.getByRole('radio', { name: answer, exact: true }).check();
  }
  await quiz.getByRole('button', { name: '提交答案' }).click();
  await expect(quiz.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
