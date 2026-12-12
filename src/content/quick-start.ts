import type { PublishedId } from './catalog';

// The first sentence is a problem to solve. The second starts from the learner's VM workflow.
export const quickStarts: Record<PublishedId, [string, string]> = {
  '01': ['图进了流程，为什么下一步还拿不到？', '像查 VM 的流程连线一样，从入口跟到出口。VP 把这组工具装进 ToolBlock，进出数据的接口叫端子。'],
  '02': ['有了卡尺，脚本怎么找到它？', '在 VM 里先找到模块名。在 VP 里也先认实例名，再检查取出的对象是不是卡尺。'],
  '03': ['换了产品，怎样让卡尺用上新阈值？', '把 VM 配方值写到模块参数的经验用过来。先读输入端子，改 RunParams，再运行工具。'],
  '04': ['这次没找到边，为什么屏幕上还有上次的数？', '像查 VM 的分支一样先看这一轮有没有执行，再查状态、结果数量和帧号。'],
  '05': ['产品换了位置，怎么找到它的中心和角度？', '从熟悉的模板匹配入手。PMAlign 用训练框选特征，用模板原点定位置，用搜索框限定去哪里找。'],
  '06': ['工件转了 30°，卡尺还能找到这个孔吗？', '从 VM 的位置修正入手。PMAlign 找工件，Fixture 给工件添一套坐标，卡尺按这套坐标找孔。'],
  '07': ['找到了工件，怎样稳定找到孔的右边缘？', '从 VM 的卡尺方向和边缘极性入手。先用 Caliper 看一条剖面，再用多个边缘点找线或找圆。'],
  '08': ['卡尺给出一个点，怎样知道它离基准多少毫米？', '和 VM 标定后做坐标转换一样，先确认起点和终点。VP 的 GetTransform 把目标空间写在前面。'],
  '09': ['找到了模板原点，吸嘴应该落在哪里？', '沿用 VM 里示教抓取偏置的思路，先转动偏置，再换算到机械手 Base。先离线核对。'],
  '10': ['两个 Mark 的顺序颠倒会怎样？', '和 VM 双点定位一样，用中点看平移，用 A 到 B 的方向看转角。先验点序和间距。'],
  '11': ['从 179° 到 −179°，到底转了多少？', '用你做旋转标定时的转心和偏置，试一试角度过界时抓取点会偏到哪里。'],
  '12': ['九个标定点都很准，工作区边缘也准吗？', '像做 VM 多点标定一样配对像素和 Base 坐标，再拿没参加拟合的点复核。'],
  '13': ['相机跟着手走，为什么照片里的像素不能直接拿去抓？', '保留手眼标定得到的固定关系，再加上拍照那一刻末端在 Base 中的位姿。'],
  '14': ['上下相机各找到一个中心，能直接相减吗？', '先按两路相机各自的标定把基准换到同一套 Base 坐标里，再考虑转心和贴合偏置。'],
  '15': ['同一张图有多个工件，怎样避免把上一个结果交给下一个？', '对照 VM 循环模块。每轮只收当前工件的位姿和图像，再更新窗口并标记结果。'],
  '16': ['灰度图上点到胶路，高度图应该读哪一个点？', '沿用二维定位经验，先核对灰度图与高度图的裁切和行列对应，再按三轴分辨率换算毫米。'],
  '17': ['电芯翘起一边，胶真的变高了吗？', '从二维测量里先选基准的习惯出发。逐颗拟合裸露基材，再看同一位置的胶顶比基准高多少。'],
};

export const scriptIds = ['score', 'limit', 'bind', 'contrast', 'clear'] as const;
export type ScriptId = typeof scriptIds[number];
export const guideIds = ['observe', 'wire', ...scriptIds, 'repair'] as const;
export type GuideId = typeof guideIds[number];
export function isGuideId(value: unknown): value is GuideId {
  return guideIds.some((id) => id === value);
}
export function guideUrl(id: GuideId) {
  return '/lessons/06?step=' + id;
}

export const guideStages: { label: string; tasks: readonly GuideId[] }[] = [
  { label: '看效果', tasks: ['observe'] },
  { label: '学接线', tasks: ['wire'] },
  { label: '写 C#', tasks: scriptIds },
  { label: '排故障', tasks: ['repair'] },
];

interface ScriptTask {
  label: string;
  title: string;
  context: string;
  instruction: string;
  starter: string;
  hint: string;
  answer: string;
  explanation: string;
  followUp: string;
  lesson: PublishedId;
}

export const scriptTasks: Record<ScriptId, ScriptTask> = {
  score: {
    label: '读分数', title: '把模板匹配分数取出来',
    context: '第 05 课 · 已确认本帧有匹配。本题把首个候选叫 match（完整代码中叫 best），它的 Score 属性保存匹配分数。',
    instruction: '把等号右边的固定值改成从 match 读取分数。换一张图时，score 也要跟着变。',
    starter: 'double score = 0.96;',
    hint: '对象和属性用英文点号连接。自己起的变量 score 是小写，VP 的 Score 首字母大写。',
    answer: 'double score = match.Score;',
    explanation: 'double 表示小数。右边从本帧候选读数，左边用变量 score 存下这个值。',
    followUp: '即使第一张碰巧是 0.96，写死数值也会让第二张低分图被误收。', lesson: '05',
  },
  limit: {
    label: '设门槛', title: '低于 0.90 的分数要拦下',
    context: '纯 C# · 在 bool 类型的辅助方法里，score 已经是 0 到 1 之间的有效分数。下面这行之后是 return true;。',
    instruction: '修改 if 的条件。0.89 要拦截，恰好 0.90 必须通过。0.90 是本题的练习值。',
    starter: 'if (score < 0.80) return false;',
    hint: '条件为真时会执行 return false，等于下限仍要放行。试试改小于号后面的数字。',
    answer: 'if (score < 0.90) return false;',
    explanation: 'if 负责判断。小于下限时提前返回 false，其余情况继续到下一行返回 true。',
    followUp: '这里只判断分数。原生高级脚本 GroupRun 的返回值控制默认调度，不能直接当作产品合格信号。', lesson: '05',
  },
  bind: {
    label: '绑区域', title: '让检测框认得工件坐标',
    context: '第 06 课 · 本轮 Fixture 成功，输出图 productImage 已选中产品空间。roi 是示教用的 CogRectangleAffine。',
    instruction: '把等号右边的像素空间改成读取 productImage 当前选中的完整空间名。',
    starter: 'roi.SelectedSpaceName = "#";',
    hint: '图像和矩形都具有 SelectedSpaceName 属性。用右边图像的属性值给左边矩形赋值。',
    answer: 'roi.SelectedSpaceName = productImage.SelectedSpaceName;',
    explanation: '等号右边是输出图所选的空间名。左边让矩形用这个空间解释自己的中心和角度。',
    followUp: '先在产品空间示教局部数值。改空间名不会自动把一组像素坐标换算成产品坐标。', lesson: '06',
  },
  contrast: {
    label: '改参数', title: '让卡尺用本轮配方',
    context: '第 03 课 · caliper 是已启用的卡尺实例，threshold 是从 MinContrast 端子取出并检查过的 double。',
    instruction: '在运行卡尺之前，把固定对比度 20 换成本轮的 threshold 变量。',
    starter: 'caliper.RunParams.ContrastThreshold = 20;',
    hint: '保留左侧的工具、运行参数和属性。右侧直接写变量名，不加双引号。',
    answer: 'caliper.RunParams.ContrastThreshold = threshold;',
    explanation: '先通过 RunParams 找到卡尺运行参数，再把本轮要求的最小对比度写进去。',
    followUp: '更改参数只影响后续运行。还要传入本帧图像并执行工具，确认运行状态后才能读结果。', lesson: '03',
  },
  clear: {
    label: '清输出', title: '新一轮开始，先撤掉旧标志',
    context: '第 03 课 · 原生 ToolBlock 高级脚本。block 已初始化，HasCandidate 是脚本独占写入的 Boolean 输出端子。',
    instruction: '在 GroupRun 开头把候选标志清为假。自己把下面这行补完整。',
    starter: 'block.Outputs["HasCandidate"].Value = ',
    hint: 'C# 的布尔假写作 false，不能用字符串或数字代替。语句最后加英文分号。',
    answer: 'block.Outputs["HasCandidate"].Value = false;',
    explanation: 'Outputs 按名称找到输出端子，Value 是当前值。上轮即便为真，新一轮也先清成假。',
    followUp: '实际流程还要清数量、坐标和有效位。确认本轮工具执行、结果和帧号都对，再按约定写入新输出。', lesson: '03',
  },
};
