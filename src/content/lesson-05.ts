import type { LessonContent } from './types';
import { readPmAlign, trainPmAlign } from './pmalign-code';

export const lesson05: LessonContent = {
  objectives: [
    '区分训练图、训练 ROI、模板原点和运行图的搜索 ROI，并能在 PMAlign 编辑器设置。',
    '用代表性正负样本判断分数能否区分目标和相似件，识别低分、漏搜和歧义。',
    '从本轮结果用 GetPose 取得模板原点位置与角度，明确坐标空间、公差单位和角度单位。',
  ],
  principle: [
    {
      title: '训练区域决定工具记住什么',
      text: '用清晰、有代表性的良品图作为 [[TrainImage]]，在 [[TrainRegion]] 里保留稳定且有方向辨识度的孔、缺口和轮廓。长直边、重复纹理、反光和夹具边容易让新样件与干扰物难以区分。训练完成后查看特征叠加，确认工具记住的是工件。',
    },
    {
      title: '模板原点决定定位结果指向哪里',
      text: '[[Pattern.Origin]] 表示模板坐标到训练图所选空间的变换。模板坐标 (0,0) 可以落在定位孔中心、几何中心或装配基准。原点选在工艺真正使用的位置，并核对模板坐标轴方向。工件姿态相同的时候，改原点会改变报出的位置。',
    },
    {
      title: '搜索范围和分数需要联合调试',
      text: '在运行图上设置 [[SearchRegion]]，用允许的平移、旋转与尺寸波动确定空间范围，给轮廓留出余量。工具的 [[AcceptThreshold]] 是 0 到 1 的候选门槛，[[Score]] 越高表示匹配越接近训练特征。用正常生产波动与相似料、反装等负样本建立分数对照。需要看分差时尝试请求多个候选，并检查实际返回数量。',
    },
    {
      title: 'GetPose 的输出空间跟运行图走',
      text: '[[GetPose()]] 把模板坐标映射到运行 [[InputImage.SelectedSpaceName]] 对应的空间。映射 (0,0) 得到模板原点的位置，可直接从变换读取 [[TranslationX]] 与 [[TranslationY]]。长度单位由该空间的定义决定，像素空间用 px，标定空间可能用 mm。[[Rotation]] 以 rad 表示，界面需要度时乘 180/π。角度方向随空间坐标轴约定，交给机器人前需另核对目标空间、旋转正方向与互锁。',
    },
  ],
  diagram: {
    title: '从训练图到运行图位姿',
    steps: [
      { title: '挑选训练特征', detail: 'TrainImage · TrainRegion', description: '在训练图上框出稳定特征，检查孔、缺口等方向性特征是否被保留，减少夹具背景和重复边。' },
      { title: '定义原点', detail: 'Pattern.Origin', description: '指定模板 (0,0) 与坐标轴在训练图中的位置。定位结果会跟随该工艺基准。' },
      { title: '搜索并验收', detail: 'SearchRegion · Score', description: '将搜索窗口设在运行图里，覆盖现场的正常位姿变化。用样本判断分数门槛，并检查是否有近分的相似候选。' },
      { title: '取得位姿', detail: 'GetPose · X/Y/Rotation', description: '将模板原点映射到运行图所选空间。记录空间名与长度单位，原始旋转以弧度读取。' },
    ],
  },
  setup: [
    {
      title: '载入良品训练图',
      text: '在 ToolBlock 中加入 CogPMAlignTool。用稳定曝光、清晰且具有正常外观的样件图做训练。通过 Train Params 的 Grab Train Image 把输入图设为训练图。需要与运行图隔离时选 Deep Copy Train Image。',
    },
    {
      title: '框出特征并设定模板原点',
      text: '在 Train Region and Origin 选稳定轮廓、孔和缺口，避开夹具及可变亮斑。把模板原点放在实际基准上并设定轴向，然后执行 Train。确认 Trained 状态和特征叠加。训练区域修改后重新训练。',
    },
    {
      title: '在运行图上设置搜索区域',
      text: '切到运行 InputImage 和 Search Region，画出所有合法位置都能覆盖的窗口，再测试边缘位置、旋转及大小变化。留足特征覆盖余量。SearchRegionMode 控制区域应用方式，OutsideRegionThreshold 会影响边界特征的计分条件。整图搜索适合初次排查，量产窗口按实际工位约束。',
    },
    {
      title: '留下正负样本再定门槛',
      text: '在 Run Params 设置所需算法、角度与比例范围和 Accept Threshold。对良品变化、相似件、缺件和极限姿态记录结果数、分数、位置与误匹配。让运行一侧先有足够候选用于分析，再确定量产门槛。必要时缩小物理 ROI、重选训练特征或检查候选分差。',
    },
  ],
  snippet: readPmAlign,
  extraSnippets: [trainPmAlign],
  pitfalls: [
    { title: '改了原点后坐标对不上上次示教', text: '确认本次与基准是否使用相同的模板原点和坐标轴。要找孔外的另一点，用位姿映射该点的模板局部偏置。' },
    { title: '分数很高，却匹配到相邻工件', text: '对照结果位置和候选分差。相似件可能同样符合模板特征。用工位搜索窗口与能区分正反和相似件的特征减少歧义。' },
    { title: '同一姿态的数值突然变化', text: '检查训练图和当前输入图各自的所选空间。同步记录输出单位与 Rotation 原始弧度，换算前先确认接口希望使用 rad 还是 °。' },
  ],
  exercise: {
    task: '用同一件带孔和缺口的示例工件训练模板，再用运行图调整搜索窗口、业务分数门槛和输出坐标空间。',
    checks: [
      '尝试空白区和完整特征两种训练区域，比较训练状态。使用完整特征通过匹配后，把模板原点从工件中心切到定位孔心，对比位置和分数。',
      '切到相似件场景，先观察两个高分候选。把搜索区域右边界收回到目标附近，再比较状态。',
      '回放低分场景并观察工具候选和业务门槛。切换像素与示例标定空间，对比坐标的单位，再核对弧度与度的值。',
    ],
    simulator: 'pmalign-practice',
  },
  quiz: [
    {
      prompt: '训练图上同时有稳定的缺口和一条夹具边。应该如何设置训练区域？',
      choices: ['框入缺口及稳定的工件轮廓，避开夹具边', '把夹具边纳入模板增加特征', '把运行图中的搜索窗口直接复制为训练区域'],
      answer: 0,
      explanation: '训练 ROI 决定哪些特征被记住。选择工件自身稳定、能区分方向的特征，避免让模板依赖夹具或画面背景。',
    },
    {
      prompt: '工件保持同一姿态，把模板原点从几何中心移到定位孔心。本轮位置指向哪里？',
      choices: ['训练 ROI 左上角', '运行图中该定位孔心的位置', '工件几何中心'],
      answer: 1,
      explanation: 'GetPose 映射模板空间的 (0,0)。模板原点移到孔心后，运行图的位姿位置就指向孔心。',
    },
    {
      prompt: '搜索窗口里出现 0.94 和 0.91 两个相似工件候选，练习的分差门槛为 0.05。如何处理？',
      choices: ['因为最高分大于 0.9，直接交付第一项', '把工具门槛调低，帮助系统分辨两个候选', '按候选歧义拦截，再检查搜索区域或训练特征'],
      answer: 2,
      explanation: '两个分数都高，但差值 0.03 未达 0.05 的业务约定。先用物理区域和识别特征消除歧义。',
    },
    {
      prompt: '运行图选中已标定的 mm 空间，GetPose().Rotation 为 π/6。这组输出怎样解释？',
      choices: ['原点位置以 mm 计，旋转为 π/6 rad，即 30°', '原点一定是 px，旋转为 π/6°', '原点是机器人 Base 坐标，旋转为 60°'],
      answer: 0,
      explanation: 'GetPose 的目标空间取运行图的 SelectedSpaceName。Rotation 的原始单位为弧度，π/6 乘 180/π 等于 30°。',
    },
  ],
  sources: ['pmalignEdit', 'pmalignTrainImage', 'pmalignTrainRegion', 'pmalignTrain', 'pmalignTrained', 'pmalignOrigin', 'pmalignSearchRegion', 'pmalignRegionMode',
    'pmalignOutsideRegion', 'pmalignAccept', 'pmalignApproximateCount', 'pmalignScore', 'pmalignResultOrder', 'pmalignRun', 'pmalignResults',
    'pose', 'poseMapPoint', 'selectedSpace', 'rotation'],
};
