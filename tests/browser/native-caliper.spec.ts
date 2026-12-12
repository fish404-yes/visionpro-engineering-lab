import { expect, test } from '@playwright/test';
import { repairs, wiring } from '../../src/content/native-toolblock.ts';
import { benchCases, decisions } from '../../src/domain/native-caliper.ts';

test('tune, wire, fix six native fragments and diagnose eight frames, then resume', async ({page}, info) => {
  test.setTimeout(75000);
  if (info.project.name === 'mobile') await page.setViewportSize({ width:320, height:720 });
  const errors: string[] = [];
  page.on('pageerror',e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const click = (name: string) => page.getByRole('button',{name, exact:true}).click();
  await page.goto('/visionpro-engineering-lab/');
  await page.locator('.study-links a[href="#/lab/caliper"]').click();
  await expect(page.locator('.train-watch')).toContainText('本帧无候选');
  await click('核对阈值');
  await expect(page.getByRole('status')).toContainText('降到 48');
  await page.getByRole('slider').press('Home');
  await expect(page.locator('.train-watch')).toContainText('多条候选');
  await page.getByRole('slider').fill('20');
  await expect(page.locator('.train-watch')).toContainText('318 px');
  await click('核对阈值');
  await fits();
  await click('下一步 · 配端子');
  await click('检查配置');
  await expect(page.getByRole('status')).toContainText('5 项');
  for (const [i, item] of wiring.entries()) await page.locator('.train-port select').nth(i).selectOption({ label: item.options[item.answer] });
  await click('检查配置');
  await fits();
  await click('下一步 · 改脚本');
  for (const [i, repair] of repairs.entries()) {
    await click('检查改动');
    await expect(page.getByRole('status')).toContainText(repair.hint);
    await page.getByLabel('修改原生脚本').fill(repair.answer);
    await click('检查改动');
    await expect(page.getByRole('status')).toContainText('通过');
    await fits();
    await click(i < repairs.length-1 ? '下一处修改' : '去验收');
  }
  await page.reload();
  await expect(page.locator('.vp-native nav')).toContainText('8 / 16');
  await click('工具禁用');
  const choice = page.locator('.train-port select');
  await choice.selectOption('本帧可用');
  await click('运行并核对');
  await expect(page.locator('.vp-receipt')).toContainText('#101 · 1 条');
  await expect(page.locator('.vp-receipt')).toContainText('TOOL_DISABLED');
  await expect(page.locator('.vp-receipt')).toContainText('NaN / NaN');
  await click('重做本工况');
  for (const [i, c] of benchCases.entries()) {
    await click(c.title);
    await choice.selectOption(decisions[[4,4,2,2,0,0,1,3][i]]);
    await click('运行并核对');
    await expect(page.locator('.vp-receipt')).toContainText('判断正确');
    await fits();
  }
  await expect(page.locator('.vp-native nav')).toContainText('16 / 16');
  await expect(page.locator('.vp-receipt')).toContainText('STALE_RESULT');
  await page.getByText('完整原生脚本 · 复制与逐行讲解').click();
  await page.locator('.code-mode:visible').getByText('逐行讲解').click();
  await expect(page.locator('.code-annotations')).toContainText('返回 false 禁止再走默认调度');
  await fits();
  await page.reload();
  await expect(page.locator('.vp-native nav')).toContainText('16 / 16');
  expect(errors).toEqual([]);
});
