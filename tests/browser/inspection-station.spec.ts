import { expect, test, type Locator } from '@playwright/test';

const mount = '/visionpro-engineering-lab/';

async function imageBytes(canvas: Locator) {
  return canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL());
}

test('hands the same grayscale frame, calibrated pose and origin from PMAlign to Fixture to Caliper', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(mount + '#/lessons/05');
  const pma = page.getByRole('region', { name: 'PMAlign 模板匹配练习' });
  const send = pma.getByRole('button', { name: '带本帧进入第 06 课' });
  await expect(send).toBeDisabled();
  await pma.getByLabel('模板原点', { exact: true }).selectOption('hole');
  await pma.getByLabel('输出空间', { exact: true }).selectOption('metric');
  await pma.getByRole('button', { name: '训练模板' }).click();
  await pma.getByLabel('工件场景', { exact: true }).selectOption('weak');
  await expect(send).toBeDisabled();
  await pma.getByLabel('工件场景', { exact: true }).selectOption('normal');
  const gray = await imageBytes(pma.locator('canvas'));
  await send.click();

  const fixture = page.getByRole('region', { name: 'Fixture 同帧排故' });
  await expect(fixture).toBeVisible();
  const request = await fixture.getByTestId('image-request').textContent();
  expect(request).toMatch(/^\d+$/);
  await expect(fixture.getByTestId('pose-request')).toHaveText(request!);
  await expect(fixture.getByText('Pattern → CalibDemo', { exact: true })).toBeVisible();
  await expect(fixture.getByText('-8.24, -2.27 mm', { exact: true })).toBeVisible();
  expect(await imageBytes(fixture.locator('canvas'))).toBe(gray);
  await fixture.getByRole('button', { name: '运行 Fixture 检查' }).click();
  await expect(fixture.getByText(/中心 \(68\.00, 4\.00\)/)).toBeVisible();
  await fixture.getByRole('link', { name: '带本帧进入第 07 课' }).click();

  const caliper = page.getByRole('region', { name: '同帧卡尺检测' });
  await expect(caliper).toBeVisible();
  expect(await imageBytes(caliper.locator('canvas'))).toBe(gray);
  await expect(caliper.getByTestId('image-request')).toHaveText(request!);
  await expect(caliper.getByTestId('pose-request')).toHaveText(request!);
  await caliper.getByRole('button', { name: '运行卡尺', exact: true }).click();
  await expect(caliper.getByTestId('edge-request')).toHaveText(request!);
  await expect(caliper.getByRole('img', { name: '沿产品局部 X 的灰度剖面' })).toBeVisible();
  await expect(caliper.getByText('定位孔心', { exact: true })).toBeVisible();
  await page.reload();
  await expect(caliper.getByTestId('image-request')).toHaveText(request!);
  await expect(caliper.getByTestId('edge-request')).toHaveText(request!);
  expect(await imageBytes(caliper.locator('canvas'))).toBe(gray);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  expect(errors).toEqual([]);
});

test('diagnoses each Fixture fault, clears the old edge on a new frame, and saves lesson 07 progress', async ({ page, request }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(mount);
  await page.getByRole('link', { name: '同帧卡尺检测', exact: true }).click();
  await expect(page.getByRole('heading', { name: '找线、找圆及卡尺', exact: true })).toBeVisible();

  const station = page.getByRole('region', { name: '同帧卡尺检测' });
  const runFixture = station.getByRole('button', { name: '运行 Fixture 检查' });
  const runCaliper = station.getByRole('button', { name: '运行卡尺', exact: true });
  const fault = station.getByLabel('故障注入');
  const imageRequest = station.getByTestId('image-request');
  const poseRequest = station.getByTestId('pose-request');
  const edgeRequest = station.getByTestId('edge-request');
  await expect(runCaliper).toBeDisabled();

  await station.getByRole('button', { name: '示教静态' }).click();
  await runFixture.click();
  await runCaliper.click();
  await expect(station.getByText('292.00, 160.00 px', { exact: true })).toBeVisible();
  const prior = await imageRequest.textContent();

  await station.getByRole('button', { name: '平移并旋转' }).click();
  await expect(imageRequest).not.toHaveText(prior!);
  await expect(edgeRequest).toHaveCount(0);
  await expect(station.getByText(/ResultValid = false/)).toBeVisible();
  await expect(runCaliper).toBeDisabled();

  for (const [value, reason] of [
    ['fixed-roi', 'ROI 仍绑定像素空间 #'],
    ['reversed-pose', '变换方向错误'],
    ['previous-pose', '位姿请求号与图像请求号不一致'],
  ]) {
    await fault.selectOption(value);
    await runFixture.click();
    await expect(station.getByText(reason, { exact: false })).toBeVisible();
    await expect(runCaliper).toBeDisabled();
    if (value === 'fixed-roi') await expect(station.getByTestId('roi-space')).toHaveText('#');
    if (value === 'reversed-pose') await expect(station.getByText('# → Pattern', { exact: true })).toBeVisible();
    if (value === 'previous-pose') await expect(poseRequest).toHaveText(prior!);
  }

  await fault.selectOption('none');
  await runFixture.click();
  await runCaliper.click();
  await expect(station.getByText('344.93, 200.56 px', { exact: true })).toBeVisible();
  await expect(station.getByText('36.87, 14.00', { exact: true })).toHaveCount(2);
  await station.getByRole('button', { name: '定位失败' }).click();
  await runFixture.click();
  await expect(station.getByText(/当前帧没有通过验收的 PMAlign 位姿/)).toBeVisible();
  await expect(runCaliper).toBeDisabled();
  await expect(station.getByText('344.93, 200.56 px', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));

  const packageLink = station.getByRole('link', { name: '下载 SDK 复验包' });
  await expect(packageLink).toHaveAttribute('href', /fixture-caliper-samples\.zip$/);
  const files = await request.get(new URL(await packageLink.getAttribute('href') ?? '', page.url()).href);
  expect(files.ok()).toBeTruthy();
  expect((await files.body()).subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));

  const code = page.getByRole('region', { name: 'ProductCaliper.cs · 检查本帧并读取边缘' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('保留第二个候选检出歧义');
  await page.getByRole('radio', { name: 'DarkToLight', exact: true }).check();
  await page.getByRole('radio', { name: '以卡尺输入图所选的 Product 空间解释', exact: true }).check();
  await page.getByRole('radio', { name: '允许至少两个候选返回，再按数量和工艺条件验收', exact: true }).check();
  await page.getByRole('radio', { name: '跳过本帧检测，清有效输出并记录串帧', exact: true }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
});
