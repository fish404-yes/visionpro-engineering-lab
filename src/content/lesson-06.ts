import type { LessonContent } from './types';
import { attachFixture, mapFixture } from './fixture-code';

export const lesson06: LessonContent = {
  objectives: [
    '把第 05 课通过校验的 GetPose 直接接到 Fixture，识别变换源空间、目标空间和图像所选空间。',
    '用同一组产品局部 ROI 跟随工件平移与旋转，并能排查固定 ROI、错接图像与重复补偿。',
    '在 C# 中设置工具和 ROI，按正确的参数顺序将产品点映射到像素，或将像素点映射回产品。',
  ],
  principle: [
    {
      title: '把第 05 课的模板坐标挂到本帧',
      text: '[[GetPose()]] 从模板空间映射到 PMAlign 运行输入图的所选空间。[[UnfixturedFromFixturedTransform]] 需要的方向是产品空间到 Fixture 输入图所选空间。使用同一帧且所选空间一致时，这两个方向吻合，直接传入位姿即可。Product 的 (0,0) 就对应第 05 课选的模板原点。',
    },
    {
      title: 'Fixture 增加坐标空间，ROI 固定在工件上',
      text: 'Fixture 输出图共享输入图的像素和空间树，产品空间的变换按本帧更新。当 [[SpaceToOutput]] 选 [[FixturedSpace]]，输出图的 [[SelectedSpaceName]] 指向产品空间的完整名称。假设孔心局部坐标是 (32,14)，ROI 中心写这组局部数值并绑定 Product，工件一动，矩形在像素图上的四角就随之平移和旋转。',
    },
    {
      title: '工具结果空间和 ROI 的绑定可以独立配置',
      text: '检测工具跟随输入图的所选空间报告结果，ROI 由区域自身的 [[SelectedSpaceName]] 指定如何解释数值。需要像素位置时，可在同一张 Fixture 输出图上获取映射。[[GetTransform(toSpaceName, fromSpaceName)]] 的目标在前、源在后。用 [[#]] 表示当前图像像素空间，向产品映射时交换两个空间名。',
    },
    {
      title: '校验单位与方向，再交付结果',
      text: '产品空间的单位取决于模板和空间定义。课程练习假设图像像素与模板局部单位采用同一尺度，只模拟平移和旋转。直接传入 GetPose 会保留比例等分量。已标定且要求测量尺度严格固定时，应限制匹配比例或单独配置仅含平移和转角的 Fixture 变换，再用标定样本复核。',
    },
  ],
  diagram: {
    title: '同一帧中 GetPose、Fixture 与检测的连接',
    steps: [
      { title: '确认本帧', detail: '有效 PMAlign 匹配', description: '复用第 04、05 课的请求号、运行状态、分数和唯一性检查。保存本轮输入图与已验证的候选。' },
      { title: '挂接 Product', detail: 'UnfixturedFromFixturedTransform', description: '取完整 GetPose，和本轮同一张 PMAlign 输入图一起送给 Fixture。把这份产品到输入所选空间的变换挂到空间树。' },
      { title: '绑定局部 ROI', detail: 'OutputImage → Caliper', description: '让检测工具使用 Fixture 输出图，明确把仿射矩形的所选空间设为 Product。中心和尺寸仍写示教时的产品局部数值。' },
      { title: '转换结果点', detail: 'GetTransform(目标, 源)', description: '需要对外显示像素或把外部像素点换到产品时，从本轮有两个空间的图像取变换，再调用 MapPoint。' },
    ],
  },
  setup: [
    {
      title: '沿用第 05 课的 PMAlign 配方',
      text: '保留此前已验证的模板、原点和输入空间。给 PMAlign 和 CogFixtureTool 提供同一帧，并确保执行 Fixture 前这张图的所选空间与 PMAlign 本次运行时一致。先用一张定位明确的良品图连线。',
    },
    {
      title: '接完整位姿并选 Product 输出',
      text: '在 QuickBuild 中把本轮选定 PMAlign 结果的 GetPose 输出接到 [[RunParams.UnfixturedFromFixturedTransform]]。完整变换端子与各分量端子只接其中一组。Fixture 的 Settings 将 [[FixturedSpaceName]] 设为 Product、Space to Output 选 Fixtured Space。量产时在选定有效候选后才执行后续工具，避免空集合时访问固定索引。',
    },
    {
      title: '把 ROI 绑到产品空间',
      text: '将 Fixture 的 [[OutputImage]] 接到下游卡尺。用本次输出图查看卡尺 Region，将区域的 Selected Space Name 设到实际的产品空间。在 Product 下示教 ROI 的局部中心与宽高，回放另一张有平移和转角的图验证四角跟随。',
    },
    {
      title: '校验双向转换和异常',
      text: '取产品原点以及一个不在原点的点，分别检查图像上的落点。再将像素点映射回 Product，记录往返偏差。模拟 PMAlign 低分或断图，核对本轮跳过 Fixture 及依赖它的检测，按第 04 课清有效位和结果快照。',
    },
  ],
  snippet: attachFixture,
  extraSnippets: [mapFixture],
  pitfalls: [
    { title: 'Fixture 原点跑到错误一侧', text: '确认 GetPose 源为模板空间、目标为同一帧的输入所选空间。先看产品原点映到哪里，再用一个非原点验证方向与比例。' },
    { title: '坐标轴随工件动，ROI 仍留在原位', text: '检查检测工具收到的图像是否为本轮 Fixture 输出，再检查区域的 SelectedSpaceName 是否绑定 Product。只更改图像所选空间，显式绑定像素空间的区域仍留在像素位置。' },
    { title: '把 Fixture 输出用于下帧 PMAlign，位姿逐帧继承', text: '每轮从约定的上游图像与起始空间开始。输出图与输入图共享空间树，同一个产品空间定义可能被后续工具更新，异步消费时要复制本轮数值并核对请求号。' },
    { title: 'GetTransform 调用有值，出来的点却明显偏移', text: '检查参数顺序和具体空间名。[[GetTransform("#", productSpace)]] 是产品到当前图像像素。若要的是根空间或标定空间，明确传入相应的空间名称。' },
  ],
  exercise: {
    task: '保持局部 ROI 不变，依次比较示教位、仅旋转、平移加旋转。再切换映射方向，用同一孔心坐标做往返核对。',
    checks: [
      '在示教位让两种框重合，再移动工件。观察固定框留在原像素，Product 框围绕同一孔心移动。',
      '以产品点 (32,14) 做正向映射，再把结果用于反向映射，核对回到相同的局部坐标。',
      '取消「本帧定位有效」，确认本轮不输出产品 ROI 与转换结果，避免遗留位姿进入下游。',
      '切换「同帧排故」，依次注入固定像素 ROI、位姿方向取反与上一帧位姿，对照两个请求号、位姿方向及 ROI 空间。恢复正常接线通过检查后，带同一帧进入第 07 课。',
    ],
    simulator: 'fixture-practice',
  },
  quiz: [
    {
      prompt: 'PMAlign 和 Fixture 使用同一帧、同一输入所选空间，怎样连接已通过校验的 GetPose？',
      choices: ['把完整位姿直接接到 UnfixturedFromFixturedTransform', '先求逆再接到 UnfixturedFromFixturedTransform', '只取平移量，将旋转强制写成 0'],
      answer: 0,
      explanation: 'GetPose 已经把模板空间映射到输入图所选空间。Product 沿用模板空间，因此方向与 Fixture 期望的产品到输入空间一致。',
    },
    {
      prompt: '工件平移并转了 30°。要让 ROI 围着同一个产品孔心，配方应怎样设置？',
      choices: ['把 ROI 存在像素空间并保留示教时的数字', '让卡尺接收 Fixture 输出图，将 ROI 的空间绑到 Product 并保留局部数值', '先算本帧像素中心，再把这个像素数值写进 Product ROI'],
      answer: 1,
      explanation: '区域通过 Product 的本轮变换映射到图像，局部中心与尺寸可直接复用。把已经换算的像素当成局部数值会二次变换。',
    },
    {
      prompt: '已经拿到 Product 的完整空间名，要将该空间的点转换为当前图像像素。怎样取变换？',
      choices: ['GetTransform(productSpace, "#")', 'GetTransform(productSpace, productSpace)', 'GetTransform("#", productSpace)'],
      answer: 2,
      explanation: 'VisionPro 的这个 API 是 GetTransform(目标空间, 源空间)。像素空间 # 在第一个参数，Product 在第二个参数。',
    },
    {
      prompt: '当前帧 PMAlign 被拦截，但界面还看得到上一轮 Fixture 输出图。应怎样处理？',
      choices: ['本轮取消关联检测并清有效输出', '继续用上一轮 Product ROI，本轮直接加上时间戳', '把上轮变换手工重命名成这轮的 Product'],
      answer: 0,
      explanation: '这轮缺少对应工件的有效位姿。上轮图与当前请求无关，依赖 Fixture 的输出和后续检测应结束本轮。',
    },
  ],
  sources: ['pose', 'fixturingGuide', 'fixtureEdit', 'fixtureInput', 'fixtureRunParams', 'fixtureTransform', 'fixtureSpaceName', 'fixtureSpaceToOutput',
    'fixtureExecute', 'fixtureOutput', 'coordinateSpaceNames', 'imageGetTransform', 'transformMapPoint', 'roiSpaceName', 'roiRectGeometry', 'caliperRegion',
    'pmalignScore', 'contrast', 'terminal', 'groupRun'],
};
