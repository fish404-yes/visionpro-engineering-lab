import { expect, test } from '@playwright/test';

test('opens lesson 05 from lesson 04, trains and gates a template pose, and saves the quiz', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/visionpro-engineering-lab/#/lessons/04');
  await page.getByRole('link', { name: '下一课' }).click();
  const title = page.getByRole('heading', { name: 'PMAlign 与模板匹配', exact: true });
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();

  const code = page.getByRole('region', { name: 'PMAlignPose.cs · GetPose 读取位置和角度' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('将模板原点 (0,0) 映射出去');
  await expect(page.getByRole('region', { name: 'PMAlignRecipe.cs · 训练与搜索设置' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CogPMAlignResult.GetPose' })).toHaveAttribute('href', /docs\.cognex\.com/);

  const practice = page.getByRole('region', { name: 'PMAlign 模板匹配练习' });
  await expect(practice.getByText('等待训练', { exact: true })).toBeVisible();
  await practice.getByLabel('训练区域', { exact: true }).selectOption('blank');
  await practice.getByRole('button', { name: '训练模板' }).click();
  await expect(practice.getByText('训练失败', { exact: true })).toBeVisible();
  await practice.getByLabel('训练区域', { exact: true }).selectOption('full');
  await practice.getByRole('button', { name: '训练模板' }).click();
  await expect(practice.getByText('已取得位姿', { exact: true })).toBeVisible();
  await expect(practice.getByText('255.00, 146.00 px', { exact: true })).toBeVisible();
  await expect(practice.getByText('0.5236 rad', { exact: true })).toBeVisible();

  await practice.getByLabel('模板原点', { exact: true }).selectOption('hole');
  await expect(practice.getByText('218.82, 136.66 px', { exact: true })).toBeVisible();
  await practice.getByLabel('输出空间', { exact: true }).selectOption('metric');
  await expect(practice.getByText('-8.24, -2.27 mm', { exact: true })).toBeVisible();
  await expect(practice.getByText('30.0°', { exact: true })).toBeVisible();

  await practice.getByLabel('工件场景', { exact: true }).selectOption('weak');
  await expect(practice.getByText('分数低于业务门槛', { exact: true })).toBeVisible();
  await expect(practice.getByText('0.63', { exact: true })).toBeVisible();
  await practice.getByRole('slider', { name: '业务分数门槛' }).press('Home');
  await expect(practice.getByText('已取得位姿', { exact: true })).toBeVisible();

  await practice.getByLabel('工件场景', { exact: true }).selectOption('similar');
  await expect(practice.getByText('候选分数过近', { exact: true })).toBeVisible();
  await expect(practice.getByText('前两名分差 0.03', { exact: true })).toBeVisible();
  await practice.getByRole('slider', { name: '搜索框宽度' }).press('Home');
  await expect(practice.getByText('已取得位姿', { exact: true })).toBeVisible();
  await practice.getByLabel('工件场景', { exact: true }).selectOption('displaced');
  await expect(practice.getByText('搜索区域内无候选', { exact: true })).toBeVisible();
  await practice.getByRole('slider', { name: '搜索中心 X' }).press('End');
  await expect(practice.getByText('已取得位姿', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));

  await page.getByRole('radio', { name: '框入缺口及稳定的工件轮廓，避开夹具边', exact: true }).check();
  await page.getByRole('radio', { name: '运行图中该定位孔心的位置', exact: true }).check();
  await page.getByRole('radio', { name: '按候选歧义拦截，再检查搜索区域或训练特征', exact: true }).check();
  await page.getByRole('radio', { name: '原点位置以 mm 计，旋转为 π/6 rad，即 30°', exact: true }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
});
