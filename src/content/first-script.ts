import type { CodeExample } from './types';

export const frames = [
  { label: '正常匹配', found: true, score: 0.91 },
  { label: '低分', found: true, score: 0.89 },
  { label: '临界分', found: true, score: 0.90 },
  { label: '没有匹配', found: false, score: 0.91 },
];

export function scoreOutput(found: boolean, score: number, minimum: number) {
  return found && score >= minimum && score <= 1;
}

export function scoreCondition(minimum: number) {
  return 'bool ok = (bool)matched && score >= ' + minimum.toFixed(2) + ' && score <= 1.0;';
}

export function firstScript(minimum: number): CodeExample {
  return {
    title: 'ScoreOK · 原生 ToolBlock 高级脚本成员',
    category: 'VisionPro 9.20 · 教学示例',
    setup: '只用于这个独立的空工具块。保留原生高级脚本模板和记录方法，将下列成员合入类内，替换已有的同名成员。接口按官方资料核对，尚未在目标 SDK 编译。',
    lines: [
      ['private Cognex.VisionPro.ToolBlock.CogToolBlock block;', '先声明字段，用它保存当前工具块。'],
      ['public override void Initialize(Cognex.VisionPro.ToolGroup.CogToolGroup host)', '宿主初始化时提供工具组对象。'],
      ['{', '开始初始化。'],
      ['    base.Initialize(host);', '先运行父类的初始化。'],
      ['    block = (Cognex.VisionPro.ToolBlock.CogToolBlock)host;', '本例使用 ToolBlock 宿主，转成能访问端子的工具块类型。'],
      ['}', '初始化结束。'],
      ['public override bool GroupRun(ref string message, ref Cognex.VisionPro.CogToolResultConstants result)', '每次运行进入这里。message 和 result 将诊断信息和状态传回宿主。'],
      ['{', '开始新一轮。'],
      ['    block.Outputs["ScoreOK"].Value = false;', '先撤销上一轮的通过标志。输出端子需提前创建。'],
      ['    object matched = block.Inputs["HasMatch"].Value;', '从布尔输入读取本帧是否有可用候选。'],
      ['    object raw = block.Inputs["Score"].Value;', '读取分数。端子的 Value 在这里先按 object 接收。'],
      ['    if (!(matched is bool) || !(raw is double))', '若输入端子为空或类型错误，就不做强制转换。'],
      ['    {', '进入异常分支。'],
      ['        message = "CHECK_INPUTS";', '提示检查输入端子的值和类型。'],
      ['        result = Cognex.VisionPro.CogToolResultConstants.Error;', '报告配置或输入错误。'],
      ['        return false;', '不再交给默认流程执行。'],
      ['    }', '已排除类型错误。'],
      ['    double score = (double)raw;', '把已确认类型的分数取出来。'],
      ['    ' + scoreCondition(minimum), '必须本帧找到工件、达到下限且不超过 1。&& 表示三个条件都要满足。'],
      ['    block.Outputs["ScoreOK"].Value = ok;', '把本次判断写回布尔输出。'],
      ['    message = ok ? "PASS" : "CHECK_MATCH";', '通过时写 PASS，否则提示检查匹配。'],
      ['    result = ok ? Cognex.VisionPro.CogToolResultConstants.Accept', '条件成立时报告 Accept。'],
      ['                : Cognex.VisionPro.CogToolResultConstants.Reject;', '条件不成立时报告 Reject。'],
      ['    return false;', '本块只有脚本计算，处理已经结束。两个分支都无需默认调度。'],
      ['}', '本次计算结束。'],
    ],
    flow: ['HasMatch 和 Score → 检查端子类型 → 按本轮分数与下限计算 → 写 ScoreOK。'],
    errors: [
      '把 Score 建为 Int32，或把 HasMatch 建为字符串，会得到 CHECK_INPUTS。端子缺失、拼写错误需要由宿主捕获并作废本轮结果。',
      '不要把本段直接放进已有的检测流程。这里没有子工具，return false 会阻止默认工具顺序。公司封装软件需先核对脚本入口。',
    ],
  };
}
