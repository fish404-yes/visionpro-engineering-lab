import { expect, test } from '@playwright/test';

const mount = '/visionpro-engineering-lab/#';

test('hands off the current caliper request, reads the tree, and saves the lesson 08 quiz', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(mount + '/lessons/07?bench=1');

  const from = page.getByRole('region', { name: '同帧卡尺检测' });
  const next = from.getByRole('link', { name: '带本帧边缘进入第 08 课' });
  await expect(next).toHaveCount(0);
  await from.getByRole('button', { name: '运行 Fixture 检查' }).click();
  await from.getByRole('button', { name: '运行卡尺', exact: true }).click();
  const request = await from.getByTestId('edge-request').textContent();
  expect(request).toMatch(/^\d+$/);
  const image = await from.locator('canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  await next.click();

  await expect(page.getByRole('heading', { name: 'Calibration 与坐标空间树', exact: true })).toBeVisible();
  await expect(page.locator('.katex')).toHaveCount(1);
  const station = page.getByRole('region', { name: '同帧标定测量' });
  const tree = station.getByRole('region', { name: '同一边缘点的坐标空间树' });
  expect(await station.locator('canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())).toBe(image);
  await expect(station.getByTestId('image-request')).toHaveText(request!);
  await expect(tree.getByTestId('calibrated-request')).toHaveText(request!);
  await expect(tree.getByTestId('tree-product')).toHaveText('36.87, 14.00');
  await expect(tree.getByTestId('calibrated-point')).toHaveText('16.99, 10.51 mm');
  await tree.getByLabel('像素网格', { exact: true }).selectOption('half');
  await expect(tree.getByTestId('tree-pixel')).toHaveText('172.46, 100.28');
  await expect(tree.getByTestId('tree-root')).toHaveText('344.93, 200.56');
  await expect(tree.getByTestId('calibrated-point')).toHaveText('16.99, 10.51 mm');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));

  const code = page.getByRole('region', { name: 'CalibratedEdge.cs · 输出本帧毫米坐标' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('参数顺序是目标、源');
  await expect(page.getByRole('link', { name: 'Using N-Point Calibration', exact: true })).toHaveAttribute('href', /docs\.cognex\.com/);
  await page.getByRole('radio', { name: '像素 # 坐标', exact: true }).check();
  await page.getByRole('radio', { name: 'ROI 在 Product，输入图也选 Product', exact: true }).check();
  await page.getByRole('radio', { name: 'GetTransform(calibratedSpace, productSpace)', exact: true }).check();
  await page.getByRole('radio', { name: '本帧不发布毫米坐标并记录原因', exact: true }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(tree.getByTestId('calibrated-request')).toHaveText(request!);
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
  expect(errors).toEqual([]);
});

test('tracks the same product ROI on a new frame and blocks unverified, reversed, and stale output', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(mount + '/lessons/08?bench=1');
  const station = page.getByRole('region', { name: '同帧标定测量' });
  const tree = station.getByRole('region', { name: '同一边缘点的坐标空间树' });
  const runFixture = station.getByRole('button', { name: '运行 Fixture 检查' });
  const runCaliper = station.getByRole('button', { name: '运行卡尺', exact: true });
  const output = tree.getByTestId('calibrated-point');
  const polygon = station.locator('.inspection-roi polygon');
  await station.getByRole('button', { name: '示教静态' }).click();
  await runFixture.click();
  await runCaliper.click();
  await expect(output).toHaveText('6.40, 2.40 mm');
  const outline = await polygon.getAttribute('points');
  await station.getByRole('button', { name: '平移并旋转' }).click();
  await expect(output).toHaveCount(0);
  await runFixture.click();
  await runCaliper.click();
  await expect(polygon).not.toHaveAttribute('points', outline!);
  await expect(output).toHaveText('16.99, 10.51 mm');

  const direction = tree.getByLabel('变换参数顺序');
  await direction.selectOption('reversed');
  await expect(tree.getByText(/当前边缘点属于 Product/)).toBeVisible();
  await expect(output).toHaveCount(0);
  await direction.selectOption('to-mm');
  const calibration = tree.getByRole('checkbox', { name: '本帧标定已通过校验' });
  await calibration.uncheck();
  await expect(tree.getByText(/本帧标定未通过校验/).last()).toBeVisible();
  await expect(output).toHaveCount(0);
  await calibration.check();
  await expect(output).toHaveText('16.99, 10.51 mm');
  await station.getByRole('button', { name: '定位失败' }).click();
  await runFixture.click();
  await expect(runCaliper).toBeDisabled();
  await expect(tree.getByTestId('tree-product')).toHaveText('—');
  await expect(output).toHaveCount(0);
});
