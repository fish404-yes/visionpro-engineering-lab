import { test, expect } from '@playwright/test';
import { drills, type CaseId } from '../../src/content/cases.ts';

const path = '/visionpro-engineering-lab/#/cases';
for (const start of ['05', '09', '12'] as const) {
  test('2D guided cases from ' + start, async ({ page }, info) => {
    test.setTimeout(90000);
    page.setDefaultTimeout(7000);
    if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    const choose = (name: string, value: string) => page.getByRole('combobox', { name, exact: true }).selectOption(value);
    const verify = async () => {
      await expect(page.locator('.case-result')).toHaveAttribute('data-ok', 'true');
      await click('核对本步');
    };
    const finish = async (id: CaseId, next?: string) => {
      await verify();
      const input = page.getByLabel('补全 C# 代码');
      await input.fill('bad');
      await click('核对代码');
      await expect(page.locator('.case-result')).toContainText('检查拼写');
      await input.fill(drills[id].answer);
      await click('核对代码');
      await expect(page.locator('.case-result')).toContainText('填写正确');
      await expect(page.locator('.case-tabs')).toHaveText(/✓ 看结果✓ 造故障✓ 再验证✓ 写 C#/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (next) await page.getByRole('link', { name: '下一案例 ' + next }).click();
    };

    await page.goto(path);
    await expect(page.locator('.case-row').first()).toContainText(drills['05'].title);
    await page.locator('.case-row').filter({ hasText: drills[start].title }).click();
    if (start === '05') {
      await click('核对本步');
      await expect(page.locator('.case-result')).toContainText('尚未符合');
      await click('训练模板');
      await verify();
      await choose('工件场景', 'similar');
      await verify();
      await page.getByRole('slider', { name: '搜索框宽度' }).press('Home');
      await finish('05', '06');
      await expect(page.getByText('第 05 课 · 相似件', { exact: true })).toBeVisible();
      const fixture = () => click('运行 Fixture 检查');
      await fixture();
      await verify();
      await choose('故障注入', 'fixed-roi');
      await fixture();
      await verify();
      await click('平移并旋转');
      await choose('故障注入', 'none');
      await fixture();
      await finish('06', '07');
      await click('运行卡尺');
      await verify();
      await click('定位失败');
      await fixture();
      await verify();
      await click('平移并旋转');
      await fixture();
      await click('运行卡尺');
      await finish('07', '08');
      const mm = await page.getByTestId('tree-metric').innerText();
      await verify();
      await choose('变换参数顺序', 'reversed');
      await verify();
      await choose('变换参数顺序', 'to-mm');
      await choose('像素网格', 'half');
      await expect(page.getByTestId('tree-metric')).toHaveText(mm);
      await finish('08');
    } else if (start === '09') {
      await verify();
      await click('坐标越界');
      await verify();
      await click('帧号过期');
      await finish('09', '10');
      await verify();
      await click('点序颠倒');
      await verify();
      await click('间距异常');
      await finish('10', '11');
      await click('正向跨界');
      await verify();
      await page.getByLabel('双 Mark 属于当前请求').uncheck();
      await verify();
      await page.getByLabel('双 Mark 属于当前请求').check();
      await click('反向跨界');
      await finish('11');
    } else {
      for (const [index, scene] of ['标准九点', '改变工作平面', '标准九点'].entries()) {
        await click(scene);
        await click('拟合九点');
        await click('验证独立点');
        if (index < 2) await verify();
      }
      await finish('12', '13');
      await click('模拟拍后移动');
      await verify();
      await choose('换算所用位姿', 'live');
      await verify();
      await choose('换算所用位姿', 'latched');
      await finish('13', '14');
      await verify();
      await click('下相机旧批次');
      await verify();
      await click('复位工位');
      await finish('14', '15');
      for (let i = 1; i <= 6; i++) {
        await click('处理下一帧');
        if (i === 2 || i === 5) await verify();
      }
      await finish('15');
    }
    await page.reload();
    await expect(page.locator('.case-tabs')).toContainText('✓ 写 C#');
    expect(errors).toEqual([]);
  });
}
