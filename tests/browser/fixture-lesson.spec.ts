import { expect, test } from '@playwright/test';

test('opens lesson 06 from PMAlign, follows the product ROI, and verifies both coordinate directions', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/visionpro-engineering-lab/#/lessons/05');
  await page.getByRole('link', { name: '下一课' }).click();
  const title = page.getByRole('heading', { name: 'Fixture 与产品坐标系', exact: true });
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();

  const fixtureCode = page.getByRole('region', { name: 'FixtureFromPMAlign.cs · 挂接产品空间' });
  await fixtureCode.getByRole('button', { name: '逐行讲解' }).click();
  await expect(fixtureCode.locator('.code-annotations')).toContainText('直接赋值');
  const mapCode = page.getByRole('region', { name: 'ProductRegion.cs · ROI 与像素双向转换' });
  await mapCode.getByRole('button', { name: '逐行讲解' }).click();
  await expect(mapCode.locator('.code-annotations')).toContainText('GetTransform 的参数是 (目标, 源)');
  await expect(page.getByRole('link', { name: 'ICogImage.GetTransform' })).toHaveAttribute('href', /docs\.cognex\.com/);

  const practice = page.getByRole('region', { name: 'Fixture 与 ROI 跟随练习' });
  const probe = practice.getByRole('region', { name: '坐标探针' });
  await expect(probe.getByText('340.71, 198.12', { exact: true })).toBeVisible();
  await practice.getByRole('button', { name: '示教位' }).click();
  await expect(probe.getByText('287.00, 160.00', { exact: true })).toBeVisible();
  await expect(practice.getByText('目标孔心仍在固定框内', { exact: true })).toBeVisible();
  const fixed = practice.locator('.fixture-roi-fixed');
  const following = practice.locator('.fixture-roi-follow');
  const taughtOutline = await fixed.getAttribute('points');
  expect(taughtOutline).toBeTruthy();
  await expect(following).toHaveAttribute('points', taughtOutline!);

  await practice.getByRole('button', { name: '仅旋转' }).click();
  await expect(practice.getByText('目标孔心已离开固定框', { exact: true })).toBeVisible();
  await expect(fixed).toHaveAttribute('points', taughtOutline!);
  await expect(following).not.toHaveAttribute('points', taughtOutline!);
  await practice.getByRole('button', { name: '平移并旋转' }).click();
  await practice.getByRole('slider', { name: '平移 X' }).press('ArrowRight');
  await expect(probe.getByText('341.71, 198.12', { exact: true })).toBeVisible();
  await practice.getByRole('button', { name: '平移并旋转' }).click();
  await probe.getByRole('combobox', { name: '映射方向' }).selectOption('to-product');
  await expect(probe.getByText('32.00, 14.00', { exact: true })).toBeVisible();

  const poseValid = practice.getByRole('checkbox', { name: '本帧定位有效' });
  await poseValid.uncheck();
  await expect(following).toHaveCount(0);
  await expect(fixed).toHaveCount(1);
  await expect(probe.getByText('定位无效，坐标转换暂停。')).toBeVisible();
  await poseValid.check();
  await expect(following).toHaveCount(1);
  await expect(probe.getByText('32.00, 14.00', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));

  await page.getByRole('radio', { name: '把完整位姿直接接到 UnfixturedFromFixturedTransform', exact: true }).check();
  await page.getByRole('radio', { name: '让卡尺接收 Fixture 输出图，将 ROI 的空间绑到 Product 并保留局部数值', exact: true }).check();
  await page.getByRole('radio', { name: 'GetTransform("#", productSpace)', exact: true }).check();
  await page.getByRole('radio', { name: '本轮取消关联检测并清有效输出', exact: true }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
});
