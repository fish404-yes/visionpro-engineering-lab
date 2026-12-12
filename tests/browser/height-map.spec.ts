import { expect, test } from '@playwright/test';

const mount = '/visionpro-engineering-lab/';

test('links both scan channels, decodes XYZ, rejects invalid samples and persists lesson 16 quiz', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(mount + '#/lessons/15');
  await page.getByRole('link', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '3D 高度图及坐标映射', exact: true })).toBeVisible();
  await expect(page.locator('.math-block .katex')).toBeVisible();
  const code = page.getByRole('region', { name: 'VisionProRange.cs · 读取掩膜与原生三维映射' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('体素中间高度');

  const lab = page.getByRole('region', { name: '四电芯高度图工位' });
  const sample = lab.getByRole('region', { name: '当前样点' });
  const gray = lab.getByRole('img', { name: '点选2D 灰度图的像素' });
  const height = lab.getByRole('img', { name: '点选3D 高度图的像素' });
  const column = lab.getByRole('slider', { name: '高度图列 u' });
  const row = lab.getByRole('slider', { name: '高度图行 v' });
  await expect(sample).toContainText('18.000 / 23.900 mm');
  await expect(sample).toContainText('0.420 mm');
  await lab.getByLabel('灰度通道对齐').selectOption('cropped');
  await expect(sample).toContainText('(35, 10)');
  await expect(sample).toContainText('(40, 13)');

  await lab.getByRole('button', { name: '2 号基材' }).click();
  const grayBounds = await gray.boundingBox();
  expect(grayBounds).toBeTruthy();
  const grayTap = { position: { x: grayBounds!.width * 35.5 / 134, y: grayBounds!.height * 10.5 / 82 } };
  if (info.project.name === 'mobile') await gray.tap(grayTap);
  else await gray.click(grayTap);
  await expect(sample).toContainText('1 号电芯');
  const grayHitU = Number(await column.inputValue());
  const grayHitV = Number(await row.inputValue());
  // A source pixel can be narrower than one CSS pixel in the paired mobile view.
  expect(Math.abs(grayHitU - 40)).toBeLessThanOrEqual(1);
  expect(Math.abs(grayHitV - 13)).toBeLessThanOrEqual(1);
  await expect(gray.locator('.height-crosshair')).toHaveAttribute('transform', `translate(${grayHitU - 4.5} ${grayHitV - 2.5})`);
  await expect(height.locator('.height-crosshair')).toHaveAttribute('transform', `translate(${grayHitU + 0.5} ${grayHitV + 0.5})`);
  const heightBounds = await height.boundingBox();
  expect(heightBounds).toBeTruthy();
  const heightTap = { position: { x: heightBounds!.width * 104.5 / 144, y: heightBounds!.height * 25.5 / 88 } };
  if (info.project.name === 'mobile') await height.tap(heightTap);
  else await height.click(heightTap);
  await expect(sample).toContainText('2 号电芯');
  const heightHitU = Number(await column.inputValue());
  const heightHitV = Number(await row.inputValue());
  expect(Math.abs(heightHitU - 104)).toBeLessThanOrEqual(1);
  expect(Math.abs(heightHitV - 25)).toBeLessThanOrEqual(1);
  await expect(gray.locator('.height-crosshair')).toHaveAttribute('transform', `translate(${heightHitU - 4.5} ${heightHitV - 2.5})`);

  await lab.getByRole('button', { name: '1 号胶路' }).click();
  await lab.getByLabel('X 列距').selectOption('0.4');
  await lab.getByLabel('Y 行距').selectOption('0.6');
  await lab.getByLabel('Z 比例').selectOption('0.002');
  await expect(sample).toContainText('26.000 / 27.800 mm');
  await expect(sample).toContainText('1.840 mm');
  await expect(sample).toContainText('1420');
  await lab.getByRole('button', { name: '恢复解码参数' }).click();
  await expect(sample).toContainText('0.420 mm');

  await lab.getByRole('button', { name: '3 号缺测码' }).click();
  await expect(sample).toContainText('65535');
  await expect(sample).toContainText('设备保留缺测码，跳过高度');
  await expect(sample.getByText('物理 Z').locator('..')).toHaveText('物理 Z—');
  await lab.getByRole('button', { name: '4 号掩膜无效' }).click();
  await expect(sample).toContainText('1420 · 无效');
  await expect(sample).toContainText('掩膜无效，跳过高度');
  await lab.getByRole('button', { name: '原始码 0' }).click();
  await expect(sample).toContainText('-1.000 mm');
  await column.press('Home');
  await expect(sample).toContainText('裁切范围外');
  await expect(gray.locator('.height-crosshair')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));

  for (const name of ['高度图 (40,13)', '(18.000, 23.900, 0.420) mm', '匀速、行周期稳定且没有丢行时', '跳过 Z，保留电芯及缺测位置用于覆盖统计']) {
    await page.getByRole('radio', { name, exact: true }).check();
  }
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('本次答对 4/4')).toBeVisible();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
});
