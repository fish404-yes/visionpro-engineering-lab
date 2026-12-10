import { expect, test } from '@playwright/test';

test('opens lesson 04 from lesson 03, replays caliper faults, and saves the quiz', async ({ page }, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/visionpro-engineering-lab/#/lessons/03');
  await page.getByRole('link', { name: '下一课' }).click();
  const heading = page.getByRole('heading', { name: '结果提取与异常处理', exact: true });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();

  const code = page.getByRole('region', { name: 'GroupRun · 本轮卡尺结果' });
  await code.getByRole('button', { name: '逐行讲解' }).click();
  await expect(code.locator('.code-annotations')).toContainText('通过已启用、已执行、本轮状态三个条件之后');
  await expect(page.getByRole('region', { name: 'CaliperReceipt.cs · 结果接收判定' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CogCaliperResults.Item' })).toHaveAttribute('href', /docs\.cognex\.com/);

  const replay = page.getByRole('region', { name: '卡尺结果回放' });
  const raw = replay.getByRole('region', { name: '工具内部 Results' });
  const output = replay.getByRole('region', { name: 'ToolBlock 本轮输出' });
  await replay.getByRole('button', { name: '正常帧' }).click();
  await expect(replay.getByText('下游已接收')).toBeVisible();
  await expect(raw).toContainText('219.75, 126.00 px');
  await replay.getByRole('button', { name: '工具禁用' }).click();
  await expect(raw).toContainText('本轮未执行');
  await expect(raw).toContainText('219.75, 126.00 px');
  await expect(output).not.toContainText('219.75, 126.00 px');
  await expect(output).toContainText('false');
  await expect(replay.getByText('TOOL_DISABLED', { exact: true })).toBeVisible();
  await replay.getByRole('button', { name: '空结果' }).click();
  await expect(raw).toContainText('本轮已执行');
  await expect(output).toContainText('Reject');
  await expect(replay.getByText('NO_CANDIDATE', { exact: true })).toBeVisible();
  await replay.getByRole('button', { name: '旧帧入站' }).click();
  await expect(replay.locator('.replay-ids dd')).toHaveText(['104', '103', '104']);
  await expect(raw).toContainText('本轮未执行');
  await expect(replay.getByText('STALE_IMAGE', { exact: true })).toBeVisible();
  await replay.getByRole('button', { name: '结果晚到' }).click();
  await expect(replay.locator('.replay-ids dd')).toHaveText(['105', '105', '106']);
  await expect(output).toContainText('Accept');
  await expect(replay.getByText('STALE_RESULT', { exact: true })).toBeVisible();
  await expect(replay.getByText('下游已拦截')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await replay.getByRole('button', { name: '清空回放' }).click();
  await expect(raw).toHaveCount(0);

  await page.getByRole('radio', { name: '保留诊断信息，清本轮输出并报告工具禁用', exact: true }).check();
  await page.getByRole('radio', { name: '报告 NO_CANDIDATE，本轮不提交坐标', exact: true }).check();
  await page.getByRole('radio', { name: '在运行卡尺前比对 RequestId 和 ImageRequestId', exact: true }).check();
  await page.getByRole('radio', { name: '不可以，结果请求号与当前等待号不同', exact: true }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('status')).toHaveText('本次答对 4/4');
  await page.getByRole('button', { name: '标记已学完' }).click();
  await page.reload();
  await expect(page.getByText('最近测验 4/4')).toBeVisible();
  await expect(page.getByRole('button', { name: '已标记完成' })).toBeDisabled();
});
