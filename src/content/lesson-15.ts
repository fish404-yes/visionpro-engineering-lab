import { cycleGateCode, dynamicCaliperCode } from './inspection-cycle-code';
import type { LessonContent } from './types';

export const lesson15: LessonContent = {
  objectives: [
    '每轮用当前图像的 PMAlign 位姿建立 Product，让卡尺 ROI 随工件平移和旋转。',
    '区分触发请求号、采集帧号与结果来源帧号，发布时把身份和测量值一起交付。',
    '分别处理定位失败、旧图和新图搭配旧位姿，并验证下一帧能正常恢复。',
  ],
  principle: [
    { title: '从单次工步转到连续采集', text: '第 14 课把测量与各自的曝光记录配对。单相机循环同样先配对，再计算。一次触发分配请求号，实际图像包携带来源帧号。宿主根据采集记录关联它们。定位、测量和发布继续携带该来源帧号。本课假设单路相机串行处理、同一会话帧号单调递增。' },
    { title: '示教一次局部 ROI，每帧重建产品空间', text: '把卡尺中心 (32, 14)、尺寸 22 × 4 和局部方向保存在模板定义的产品空间。每轮 PMAlign 在当前输入图上运行，GetPose 把 Pattern 映到该运行输入图的所选空间。将它与同一图像一起交给 Fixture，卡尺使用 Fixture.OutputImage。当产品移动时，局部配方数值保持固定，ROI 的像素角点随新的 Product 变换。公式中的 GetTransform 参数为目标像素 #、源 Product。' },
    { title: '收图、定位、发布各设一道检查', text: '收到的帧须与请求关联，且比最近一次通过收图检查的帧新。收图合格就推进帧号记录，即使接下来定位失败。定位失败时跳过 Fixture 与卡尺。定位存在时还要比对位姿帧号与图像帧号。只有当前工具确实运行并获得有效测量，才把该帧的数值连同帧号发布。' },
    { title: '本轮无效也要有明确输出状态', text: '接到请求时把本轮标成未就绪。完成后让有效标志、请求号、帧号、原因和可选数值一起更新。定位失败或结果过期时保持本轮无效且数值为空，历史良品留在日志里。若写 PLC 的字段分多次传输，使用双方约定的就绪位或序列号提交，同一轮经校验后才让消费端使用。' },
  ],
  formula: String.raw`p_{\#}=T_{\#\leftarrow\mathrm{Product}}^{(f)}\,p_{\mathrm{Product}}`,
  diagram: {
    title: '每轮收图、更新 ROI 与发布的检查链',
    steps: [
      { title: '收图准入', detail: '请求 ↔ 源帧', description: '核对曝光关联和帧号。发现重复帧、旧帧或错绑即结束本轮。' },
      { title: '定位更新', detail: '同帧 GetPose → Fixture', description: '定位通过且位姿来源等于图像帧，才建立本轮 Product。' },
      { title: '卡尺检测', detail: '产品 ROI → 新边缘', description: '用 Fixture 输出图解释产品局部 ROI，检查本轮运行状态与候选。' },
      { title: '状态提交', detail: '请求 + 来源帧 + 值', description: '用同帧测量构造输出快照。任一路失败都输出本轮无效，并保留原因。' },
    ],
  },
  setup: [
    { title: '在 ToolBlock 入口关联触发与图像', text: '为配方准备图像输入。由相机或采集程序提供可追溯的帧标识，在宿主记录请求号、期待帧与实际源帧。先跑通单路单触发。循环时捕获每轮图像，切勿在处理结束时从共享变量读取来标记结果。' },
    { title: '串联 PMAlign、Fixture 与卡尺', text: '训练使用同一产品原点。让 PMAlign 和 Fixture 使用同一帧及同一输入所选空间。把通过验收的 GetPose 变换接到 UnfixturedFromFixturedTransform，Fixture 输出选中 Product，再把输出图接到卡尺。ROI 空间绑定输出图上 Product 的完整名称。' },
    { title: '验收示教帧与移动帧', text: '卡尺采用单边暗到亮，示教中心 (32, 14)、尺寸 22 × 4、局部转角 0 rad。先在示教图验证边缘，再用平移和旋转的图检查 ROI 是否贴着同一特征。结果位置用 Product 的单位解释。需要毫米输出时，沿用第 08 课的标定转换。' },
    { title: '在循环分支中主动验收失败', text: '依次送入未定位的新帧、旧图、新图配旧位姿，以及下一张有效图。前两类错误分别在定位门或收图门停止；旧位姿在建 Product 前被拒绝。对比日志和输出有效标志。若一帧检测多个工件，用帧号和工件 ID 共同标记结果，并给各工件维护独立的产品空间。' },
  ],
  snippet: cycleGateCode,
  extraSnippets: [dynamicCaliperCode],
  pitfalls: [
    { title: '工件旋转后仍沿用示教图上的像素 ROI', text: '把区域定义在 Product，每轮传入本次 Fixture 的输出图。避免二次旋转已经绑定 Product 的矩形中心。' },
    { title: '定位失败就用上一轮的位姿凑数', text: '定位结果在计算时绑定来源帧。新图配旧位姿应在 Fixture 前退出，卡尺跳过后也不可读取沿用的 Results。' },
    { title: '只在检测成功时更新最近帧号', text: '收图准入与检测结论是两个状态。帧 103 即使定位失败，也已经通过收图检查。迟到的帧 102 或再次到达的 103 仍应拒绝。' },
    { title: '先写新 Valid，再写帧号和位置', text: '发布完整快照。跨线程或跨端口时采用同步或握手，使下游只接受同一请求的完整记录。相机重连或帧号重置时，以新会话隔离此前的回调。' },
  ],
  exercise: {
    task: '按顺序回放六轮收图。开启固定像素 ROI 对照，核对动态 ROI 是否随工件移动，并追踪每轮真正发布的图像帧号。',
    checks: [
      '处理帧 101 后开启固定 ROI 对照，再处理帧 102。确认青色窗口随工件旋转，虚线留在示教位置。帧 102 发布的像素边缘约为 (344.93, 200.56) px。',
      '帧 103 定位失败，本轮输出和动态 ROI 消失。下一轮预期 104，却收到旧图 102，最新准入帧仍为 103。',
      '预期和收到的帧都是 105，但位姿来源为 102，仍应拒绝。继续处理帧 106，确认发布绑定请求 6 与帧 106。',
    ],
    simulator: 'inspection-cycle',
  },
  quiz: [
    {
      prompt: '工件平移并旋转后，已示教的 Product ROI 应怎么更新？',
      choices: ['保留产品局部数值，用本帧位姿重建 Product 并给卡尺输入新输出图', '每次修改产品局部中心为图像像素坐标', '复用上一帧 Fixture 的输出图'],
      answer: 0,
      explanation: 'Fixture 使用本帧位姿更新空间变换，因此 ROI 像素位置跟随工件，配方写在产品空间里的数值保持一致。',
    },
    {
      prompt: '帧 103 已通过收图检查但定位失败。接下来预期 104，实际收到了 102。应如何处理？',
      choices: ['用帧 102 的结果兜底', '在收图阶段拒绝 102，最近准入帧仍为 103', '等 102 检测完成再把帧号改为 104'],
      answer: 1,
      explanation: '最近准入帧在确认收图时就更新。102 既落后于 103，也与当前请求不匹配。',
    },
    {
      prompt: '当前图像是 105，匹配缓存的位姿来自 102。下一步怎么做？',
      choices: ['只要位姿分数高就用它运行 Fixture', '将缓存位姿重新标记为 105', '拦截旧位姿并清空本轮可发布数值'],
      answer: 2,
      explanation: '位姿与图像必须同帧。分数说明匹配质量，不能证明位姿来自当前图像。',
    },
    {
      prompt: '卡尺本轮运行通过并有有效边缘。哪组信息应一起提交？',
      choices: ['请求号、实际来源帧号、有效状态和测量快照', '只提交坐标，接收端按最新时间猜测帧号', '使用最后成功的帧号和本次最新坐标'],
      answer: 0,
      explanation: '发布完整记录才能让接收端确认来源，并把本轮有效结果与旧结果区分开。',
    },
  ],
  sources: ['pose', 'fixtureTransform', 'fixtureOutput', 'selectedSpaceGuide', 'imageGetTransform', 'roiRectGeometry', 'roiSpaceName', 'caliperRegion', 'results', 'resultCount', 'caliperPositionX', 'caliperPositionY', 'caliperMaxResults', 'runTool', 'disabled', 'resultStatus'],
};
