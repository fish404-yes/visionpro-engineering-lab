import { sameFrameCaliper } from './fixture-caliper-code';
import type { LessonContent } from './types';

export const lesson07: LessonContent = {
  objectives: [
    '区分单条边缘、直线和圆对应的三类工具，知道应在哪一层判断结果。',
    '让卡尺从本帧 Fixture 图像的产品局部窗口取样，解释扫描方向、灰度极性和候选数。',
    '在 C# 里提取产品坐标、映射到像素，并用请求号拦截过期结果。',
  ],
  principle: [
    { title: '卡尺从局部窗口找灰度边缘', text: 'CogCaliperTool 将矩形区域在高度方向投影，沿长度方向搜索亮度变化。本例从右孔的暗区进入亮材料，沿 ROI 局部 +X 找 DarkToLight，得到孔右侧的一个代表点。如果反转扫描箭头，同一物理边缘的极性也会反转。' },
    { title: '多点才拟合出直线或圆', text: 'CogFindLineTool 沿示教线放置多把卡尺，在给定方向搜边，再拟合直线。CogFindCircleTool 沿圆周分布卡尺，搜索径向边缘再拟合圆。短直线、短圆弧和局部反光都会影响拟合稳定性。验收时同时看有效采样点分布、拟合残差和几何公差。' },
    { title: '局部边缘位置跟产品走，像素位置跟相机走', text: 'PMAlign 和 Fixture 先把 Product 放到当前工件上。卡尺使用 Fixture 输出图，沿 Product 的 ROI 取样。一次平移和旋转后，同一处物理边缘应仍落在近似同一产品坐标。图像像素位置会变，映射应使用本轮坐标树。' },
    { title: '怎样读下方的剖面', text: '浏览器在 22 × 4 的局部示例窗口里取三条灰度行，经双线性取样后求平均。从左至右跨过灰度 124 的上升点用线性插值求出。本例用简单剖面说明采样和极性，QuickBuild 中需现场调试卡尺滤波、对比度与边缘评分。' },
  ],
  diagram: {
    title: '同一请求从定位到边缘',
    steps: [
      { title: '定位', detail: 'PMAlign.GetPose', description: '在本轮图像寻找通过分数与歧义校验的候选，保存源 Pattern、目标输入所选空间和请求号。' },
      { title: '建立空间', detail: 'Fixture.OutputImage', description: '用同一帧和位姿建立 Product。先核对请求号及变换方向，再核对下游区域实际绑定的空间。' },
      { title: '取样', detail: 'Caliper.Region', description: '在产品局部窗口内沿 +X 经过右孔，在剖面上识别暗到亮的跳变。' },
      { title: '发布', detail: 'ResultRequestId', description: '读取本轮唯一有效边缘，明确坐标空间并附带请求号。定位或卡尺失败时清无效输出。' },
    ],
  },
  setup: [
    { title: '接入同一轮的 Fixture 输出图', text: '先沿用第 05–06 课的 PMAlign 与 Fixture，再把 [[Fixture.OutputImage]] 作为卡尺的 [[InputImage]]。确认输出已选中 Product，记录实际完整空间名。当前请求没有有效 Fixture 输出时跳过卡尺。' },
    { title: '示教检测矩形和方向', text: '模板原点选工件中心时，把 [[CogRectangleAffine]] 绑定到 Product，中心设 (32,14)，局部长度 22、高度 4、旋转与斜切都是 0 rad。放大运行图检查两端余量和箭头方向。若改用定位孔心作为原点，重新示教或换算窗口中心为 (68,4)。' },
    { title: '配置单边参数并查看候选', text: 'Settings 选 Single Edge、Dark To Light，先允许返回至少两个候选以便排查歧义，再用实际样本调对比度门槛和滤波。Graphics 中打开投影和过滤曲线，Results 中核对 PositionX、PositionY。' },
    { title: '扩展到直线或圆', text: '测外侧直边可在 Product 下示教预期线段，沿边布置多把卡尺并观察各点有效性。测孔径可示教预期圆弧，分布径向卡尺，从孔内向外搜同一极性。拟合后返回直线或圆，再核对点分布、残差与尺寸公差。' },
    { title: '联调三张图和失效路径', text: '用静态、平移旋转及定位失败三张图依序回放。检查前两张仍量中相同的孔边。第三张应清 ResultValid 且不运行卡尺。用第 06 课同帧排故回放空间和串帧错误。' },
  ],
  snippet: sameFrameCaliper,
  pitfalls: [
    { title: '把 Region 的空间当成结果的空间', text: 'ROI 数值按 Region 的 SelectedSpaceName 解释。PositionX 与 PositionY 按卡尺 InputImage 的 SelectedSpaceName 解释。两处各自记录。' },
    { title: '将唯一候选和尺寸合格混为一谈', text: '候选还要通过位置、公差与工艺条件。MaxResults 设为 1 时，结果集合无法反映是否还存在另一个合格候选。' },
    { title: '换模板原点后继续沿用同一组 ROI 数字', text: '改变原点会改变局部数值。先确认窗口仍瞄准同一物理边缘，再看图像和结果。' },
    { title: '用灰度边界直接代替胶高测量', text: '胶路检测可复用本课的局部取样方向。进入 3D 时先验证同帧 2D 与高度图的坐标映射，再沿胶路法线取高度剖面，使用有效高度点及基准面计算相对胶高。' },
  ],
  exercise: {
    task: '从第 05 课送来已验收的图和位姿，或直接加载下方验收图。通过 Fixture 检查后运行卡尺，并比对剖面和输出坐标。',
    checks: [
      '从第 06 课带入时，核对图像请求号、位姿请求号与边缘请求号一致，无需另选运行图。',
      '依次运行「示教静态」和「平移并旋转」。记录两次产品坐标与像素坐标，并核对逆映射回 Product 的点。',
      '切换「定位失败」或注入上一帧位姿，先运行 Fixture 检查，确认无法运行卡尺，之前的边缘坐标已清除。',
      '卡尺测量成功后，将本帧边缘送入第 08 课，查看同一个点在坐标空间树上的毫米位置。',
    ],
    simulator: 'inspection-station',
  },
  quiz: [
    {
      prompt: 'ROI 的扫描方向由孔内指向亮金属，想找右边界，应选择哪种极性？',
      choices: ['DarkToLight', 'LightToDark', '极性由相机固定'],
      answer: 0,
      explanation: '沿搜索方向从暗区进入亮区，灰度上升。ROI 转向后需要按新的扫描方向重新判断极性。',
    },
    {
      prompt: '工具接的是 Fixture 输出图，输入图的 SelectedSpaceName 为 Product。应如何解释 PositionX 和 PositionY？',
      choices: ['始终是图像像素', '以卡尺输入图所选的 Product 空间解释', '以工控机显示分辨率解释'],
      answer: 1,
      explanation: '该坐标是卡尺输入图像所选空间的结果。需要像素位置时在这张图的空间树上取 Product 到 # 的变换。',
    },
    {
      prompt: '如何检出当前 ROI 内可能返回的两条同极性边缘？',
      choices: ['把 MaxResults 设为 1 并选 Results[0]', '看到 RunStatus Accept 就发布', '允许至少两个候选返回，再按数量和工艺条件验收'],
      answer: 2,
      explanation: '返回数量可受上限、对比度和评分器影响。只保留第一项会掩盖候选歧义。',
    },
    {
      prompt: '本次图像请求号是 103，Fixture 图来自请求 102。怎样处理？',
      choices: ['跳过本帧检测，清有效输出并记录串帧', '依旧运行卡尺，收到结果再改请求号', '只要图像分辨率一致就运行'],
      answer: 0,
      explanation: '请求号必须在各阶段一致。旧位姿或旧图会使检测区域与当前工件错位。',
    },
  ],
  sources: [
    'caliperEdit', 'caliperProjection', 'caliperMode', 'caliperPolarity', 'caliperMaxResults',
    'caliperInput', 'caliperRegion', 'resultStatus', 'caliperPositionX', 'caliperPositionY', 'mappingPoints',
    'findLineResult', 'findCircleResult', 'fixtureOutput', 'imageGetTransform', 'runTool',
  ],
};
