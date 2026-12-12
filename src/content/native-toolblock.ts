import { benchCases } from '../domain/native-caliper.ts';
import { lesson02 } from './lesson-02.ts';
import { extractCaliper } from './caliper-result-code.ts';
import type { CodeExample } from './types.ts';

const base = lesson02.snippet.lines;
const entry = base.findIndex(([code]) => code.includes('override bool GroupRun'));
if (entry < 1) throw new Error('找不到原生脚本入口');

export const nativeBlock: CodeExample = {
  ...extractCaliper,
  title: 'CogToolBlockAdvancedScript.cs · 单卡尺完整示例',
  category: 'VisionPro 9.20 · 原生高级脚本',
  setup: '示例类展示各成员的组合位置。合入 QuickBuild 生成的模板时保留原类名、基类和记录方法，替换同名成员，切勿重复定义。未在目标 SDK 编译运行。',
  lines: [
    ['using System;', '提供异常类型和 String.Empty。'],
    ...base.slice(0, entry),
    ...extractCaliper.lines.map(([line, note]) => ['    ' + line, note] as const),
    ['}', '结束示例类。'],
  ],
};
export const ports = [
  ['输入', 'InputImage', 'ICogImage', '实际图像为 CogImage8Grey'],
  ['输入', 'MinContrast', 'Double', '示例值 30.0，脚本负责写入参数'],
  ['输入', 'RequestId', 'Int32', '当前正整数请求号'],
  ['输入', 'ImageRequestId', 'Int32', '采集时绑定的请求号'],
  ['输出', 'HasCandidate', 'Boolean', '最后才置 true'],
  ['输出', 'CandidateCount', 'Int32', '本轮发布数，拦截时为 0'],
  ['输出', 'ResultRequestId', 'Int32', '成功时回写本轮请求号'],
  ['输出', 'EdgeX', 'Double', '本例所选空间为像素，无效时用 NaN'],
  ['输出', 'EdgeY', 'Double', '与 EdgeX 同一条边、同一空间'],
] as const;

export const wiring = [
  { label: '配方中的卡尺实例名', options: ['Caliper1', 'CogCaliperTool1'], answer: 1,
    hint: 'FindCaliper 按名字查找。检查脚本里的 name 常量，工具类型正确还不够。' },
  { label: 'MinContrast 端子类型', options: ['System.Double', 'System.Int32'], answer: 0,
    hint: '脚本用 is double 判断。即使同样显示 30，装箱的整数也不会通过。' },
  { label: '卡尺图像和阈值由谁写入', options: ['脚本和外部连线同时写', '仅由本轮脚本写'], answer: 1,
    hint: '避免工具运行前的绑定覆盖脚本刚写入的参数。输入端子仍由上游提供。' },
  { label: 'ImageRequestId 来自哪里', options: ['曝光时与图像一起保存', '处理时复制当前请求号'], answer: 0,
    hint: '贴上最新编号会把迟到的图误当成本轮图。图像和原始采集号必须一起传递。' },
  { label: '最大返回候选数 MaxResults', options: ['1', '2'], answer: 1,
    hint: '本例要练习两条边的歧义检查。只返回一条时，Count 无法揭示第二条。' },
];

function repair(name: string, lesson: string, needle: string, length: number, starter: string, goal: string, hint: string) {
  const first = nativeBlock.lines.findIndex(([code]) => code.trim().startsWith(needle));
  if (first < 0) throw new Error('脚本片段缺失 ' + name);
  const lines = nativeBlock.lines.slice(first, first + length);
  return { name, lesson, first, starter, goal, hint, lines, answer: lines.map(([s]) => s.trim()).join('\n') };
}

export const repairs = [
  repair('取工具', 'S06', 'return block.Tools', 1,
    'return block.Tools["Caliper1"] as CogCaliperTool;',
    '已检查 name 存在。改用同一个变量取出实例，类型不对时返回 null。',
    '把固定字符串换成变量 name，保留 as CogCaliperTool。'),
  repair('清旧值', 'S05', 'block.Outputs["HasCandidate"]', 2,
    'block.Outputs["HasCandidate"].Value = true;\nblock.Outputs["CandidateCount"].Value = 1;',
    '本轮还没有运行。把有效位和已发布数量都恢复为无效初值。',
    '先写 false，再写整数 0。坐标与结果号由紧随其后的代码清除。'),
  repair('写配方', 'S07', 'caliper.InputImage =', 2,
    'caliper.InputImage = image;\ncaliper.RunParams.ContrastThreshold = 60;',
    '保留第一行图像赋值。将固定阈值 60 改成已经校验过的本帧配方变量。',
    '使用 threshold，不能把本轮示例值 30 写死。'),
  repair('执行一次', 'S08', 'block.RunTool(', 1,
    'caliper.Run();',
    '在原生工具组脚本里改用 block.RunTool 调度 caliper，并通过 ref 传入 message、result。',
    '两个 ref 都要写，先传消息，再传合并状态。前面已排除禁用工具并初始化状态。'),
  repair('防空结果', 'S09', 'var candidates =', 2,
    'var candidates = caliper.Results;\nif (candidates.Count == 0)',
    '先获取本轮结果。补上集合为 null 的保护，或运算右侧再判断数量为零。',
    '用短路或 ||，把 candidates == null 放在左侧。这里仅修改 if 条件，返回语句已在下一行。'),
  repair('提交结果', 'S11', 'block.Outputs["ResultRequestId"].Value = requestId', 2,
    'block.Outputs["HasCandidate"].Value = true;\nblock.Outputs["ResultRequestId"].Value = 0;',
    '本次只有一个有限坐标。先回写 requestId，最后才声明候选有效。',
    '交换两行，将 0 换为 requestId。下游仍需核对自己正在等待的编号。'),
];

export const nativeSteps = ['调卡尺', '配端子', '改脚本', '验收'] as const;
export const nativeKeys = ['vp-contrast', 'vp-wiring', ...repairs.map((_, i) => 'vp-edit-' + i),
  ...benchCases.map((_,i) => 'vp-case-' + i)];

export function matchRepair(index: number, value: string) {
  // Preserve identifiers and quoted terminal names. No execution of submitted code.
  const tokens = (code: string) => JSON.stringify(code.match(/"[^"\n]*"|[A-Za-z_]\w*|\d+|==|\|\||\S/g) ?? []);
  return tokens(value) === tokens(repairs[index].answer);
}
