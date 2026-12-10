import { mapEdgeToMillimeters } from './calibration-code';
import type { LessonContent } from './types';

export const lesson08: LessonContent = {
  objectives: [
    '区分像素 #、根空间 @、固定标定空间和随工件移动的 Product。',
    '用同帧 Fixture 输出图驱动卡尺，让 ROI 始终围住相同的产品特征。',
    '按目标、源的顺序调用 GetTransform，把有效边缘点转换成毫米坐标。',
  ],
  principle: [
    { title: '像素 # 与根空间 @', text: '像素空间 # 以当前图像左上角为原点，表示当前图像网格。根空间 @ 保留原始采集图的坐标参考。原图里两者对齐。对 VisionPro 中维护坐标树的重采样操作，同一特征的 # 坐标会随网格变化，@ 坐标仍指向原采集位置。' },
    { title: '标定空间固定在工位，产品空间随工件移动', text: '标定把同一相机视野内的点映射到固定的物理平面。如果已知点表用毫米，标定结果就用毫米。Fixture 每帧用定位结果建立 Product 原点和轴向，局部单位取决于模板和变换。工件移动后，同一孔边的产品局部位置基本相同，工位毫米位置随之改变。' },
    { title: 'ROI 空间与工具结果空间由两处设置决定', text: '区域的 [[SelectedSpaceName]]=Product 使原有局部 ROI 跟随工件。卡尺的 [[PositionX]]、[[PositionY]] 则按运行时 [[InputImage.SelectedSpaceName]] 解释。本课把该输入选为 Product，再用 [[GetTransform(calibratedSpace, productSpace)]] 得到一次完整转换。' },
    { title: '示例的毫米映射', text: '本课模拟标定的原点在根空间 (260,148)，两轴方向和根空间一致，比例为 0.2 mm/原图像素。这是已知标定的简化模型。现场用点表、光学条件和独立尺寸验证得到映射。' },
  ],
  formula: '(X_{\\mathrm{mm}},Y_{\\mathrm{mm}})=0.2\\,(X_{@}-260,\\,Y_{@}-148)',
  diagram: {
    title: '在同一帧上跟随并换算',
    steps: [
      { title: '附加标定', detail: '@ → CalibDemo', description: '训练时用已知点对求变换。运行时把已经验收的标定空间附加到本帧坐标树。像素 # 对应当前图像网格。' },
      { title: '建立 Product', detail: 'PMAlign → Fixture', description: '使用同一帧定位结果挂接 Product。其父空间由 Fixture 输入图的所选空间决定。' },
      { title: '沿局部 ROI 找边', detail: 'Region = Product', description: '按产品局部方向检测同一孔边。记录有效边缘、请求号和卡尺输入图的所选空间。' },
      { title: '输出毫米', detail: 'Product → CalibDemo', description: '在卡尺实际输入图上按 (目标, 源) 取得变换，再调用 MapPoint。' },
    ],
  },
  setup: [
    { title: '训练并验收一套 N 点标定', text: '在 QuickBuild 添加 [[CogCalibNPointToNPointTool]]。输入同一平面上分布开的至少三个不共线点对，未标定坐标取根空间 @，对应物理坐标以毫米录入。执行 Calibrate，查看 RMS 并使用未参与训练的已知距离验收。' },
    { title: '将标定挂到每帧的坐标树', text: '在 RunParams 将 CalibratedSpaceName 设为 CalibDemo。SpaceToOutput 选 Uncalibrated Space，让标定输出保留同一原图根空间 @ 供 PMAlign 和 Fixture 使用，同时坐标树里已有标定节点。若让定位直接在标定空间运行，Fixture 也应接同一图与同一所选空间。' },
    { title: '沿用第 07 课的局部卡尺窗口', text: '将本轮校验通过的 [[Fixture.OutputImage]] 送给卡尺并选中 Product，Region 的空间显式绑定到该完整 Product 名。原有中心 (32,14)、尺寸 22 × 4 和局部 +X 继续使用。若改过模板原点，先按照第 07 课换算局部窗口。' },
    { title: '在同一输入图上换算和发布', text: '读取当前有效边缘的 PositionX、PositionY。核对本轮请求号、两个完整空间名以及标定单位，调用 [[GetTransform(calibratedSpace, productSpace)]] 再 MapPoint，并发布原请求号、毫米坐标与有效标志。' },
  ],
  snippet: mapEdgeToMillimeters,
  pitfalls: [
    { title: '把 # 当作永远不变的根空间', text: '处理改变图像网格后，先查源点来自哪张图、哪个空间。用该图坐标树把当前网格点转换到需要的空间。' },
    { title: '对 Product 坐标直接乘比例', text: '乘比例会漏掉模板原点、工件姿态与标定原点之间的关系。沿用同一帧的坐标树，让变换组合完成旋转、平移和尺度处理。' },
    { title: '把目标与源写反，或重复换算', text: '接口先写目标再写源。若已令卡尺在标定空间运行，卡尺结果就是该标定空间中的数值。ROI 仍可独立绑定 Product。' },
    { title: '只确认有输出数值', text: '小 RMS 只能说明训练点的拟合情况。复核相机、镜头和测量平面，并在多个视野位置用独立标准件检查尺寸。' },
  ],
  exercise: {
    task: '从第 07 课带入本帧边缘，或在下方重放验收图。观察 ROI 贴着孔边运动，并检查四个空间里的坐标及毫米输出。',
    checks: [
      '测示教静态与平移旋转两帧。ROI 继续跟随原孔边，产品局部坐标接近不变。工位输出分别约为 (6.40, 2.40) mm 与 (16.99, 10.51) mm。',
      '切换半分辨率网格。模拟 # 坐标减半，@ 坐标与标定毫米结果保持不变。',
      '交换 GetTransform 的参数顺序或取消标定校验，观察毫米输出被拦截。换到定位失败图后，核对前一帧的输出不会保留。',
    ],
    simulator: 'calibration-station',
  },
  quiz: [
    {
      prompt: '在保留坐标树的 2:1 重采样中，同一边缘的哪些坐标随当前像素网格变化？',
      choices: ['像素 # 坐标', '根空间 @ 坐标', '固定标定空间毫米坐标'],
      answer: 0,
      explanation: '像素 # 表示当前图的网格。根空间保持原始采集参考，固定标定由空间树继续提供同一物理坐标。',
    },
    {
      prompt: '同一孔边需跟随工件，想先读取 Product 边缘再转换。ROI 与工具输入图的所选空间分别设什么？',
      choices: ['ROI 在 #，输入图选 Product', 'ROI 在 Product，输入图也选 Product', 'ROI 在标定空间，输入图选 #'],
      answer: 1,
      explanation: 'ROI 的绑定使取样窗口随 Product 运动。输入图选择 Product 决定 PositionX、PositionY 在 Product 中解释。',
    },
    {
      prompt: '卡尺已返回 Product 的 (u,v)。哪条调用能转换成已验证的毫米标定坐标？',
      choices: ['GetTransform(productSpace, calibratedSpace)', 'GetTransform("#", productSpace)', 'GetTransform(calibratedSpace, productSpace)'],
      answer: 2,
      explanation: '第一个参数是目标，第二个参数是源。在本轮卡尺输入图上取得变换再映射原始 (u,v)。',
    },
    {
      prompt: '当前毫米映射缺少通过验收的标定，如何处理？',
      choices: ['本帧不发布毫米坐标并记录原因', '发布 Product 坐标并补上 mm 后缀', '沿用上一帧毫米结果'],
      answer: 0,
      explanation: '只有同帧边缘、合法空间和毫米标定均可用时才能发布。换算异常时保持本帧结果无效。',
    },
  ],
  sources: [
    'coordinateSpaces', 'coordinateSpaceNames', 'calibrationNPointGuide', 'calibrationNPointTool', 'calibrationSpaceToOutput',
    'selectedSpaceGuide', 'roiSpaceName', 'mappingPoints', 'imageGetTransform', 'transformMapPoint',
  ],
};
