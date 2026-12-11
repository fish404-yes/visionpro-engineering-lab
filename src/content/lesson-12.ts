import { ninePointGateCode, ninePointSdkCode } from './nine-point-code';
import type { LessonContent } from './types';

export const lesson12: LessonContent = {
  objectives: [
    '用分布在工作平面上的九组对应点建立原图到机器人 Base 的平面变换。',
    '分辨训练残差与独立点验收误差，并定位点号错配、共线、工作平面变化及外推。',
    '沿用请求校验与控制端联锁，把已通过标定验收的平面候选交给联调流程。',
  ],
  principle: [
    { title: '固定相机的九点是九组配对', text: '每组包含同一个物理点在两个空间的坐标，例如图像原图根空间的 (u,v) 和机器人 Base 的 (X,Y)。用固定高度上的稳定特征覆盖工作区，记录相机与配方版本、TCP、Base、采集号、工作平面和点号。换高度或换镜头时复检原有模型。' },
    { title: '九点用超定约束拟合同一个二维仿射', text: '2D 仿射由六个系数组成，三个不共线点对即可提供最低约束。九点覆盖更多位置，也能暴露部分错配或采样误差。浏览器采用最小二乘，模型允许平移、旋转、尺度和斜切。九点共线无法可靠约束二维变换；明显的透视或非线性失真需要合适的光学和标定模型。' },
    { title: '训练残差和独立点回答不同问题', text: '训练残差说明模型怎样拟合这一张点表。独立点未参与拟合，检验当前工位换算的物理误差。浏览器将预测与实测都放在 Base 平面，单位为 mm。VisionPro 的 ComputedRMSError 在未标定空间，本例 @ 与原图像素对齐，因此该 SDK 诊断按像素解释。' },
    { title: '有换算数值也要限制发布范围', text: '仿射公式能计算工作区外的数值。本实验仅验收九点覆盖的矩形。教学中的训练单点门限为 0.35 mm、独立单点门限为 0.50 mm，并继承 Base X 470–530 mm、Y 175–225 mm。它们属于示例配方，不能当成通用设备限值。' },
  ],
  formula: '\\begin{aligned}X&=a u+b v+c\\\\Y&=d u+e v+f\\end{aligned}',
  diagram: {
    title: '标定、试跑与设备联调',
    steps: [
      { title: '采集点对', detail: '1–9 · 像素 / Base', description: '固定镜头、工位平面与工具坐标。按点号记录九组同一物理点的对应关系。' },
      { title: '拟合与排查', detail: '仿射 / 残差', description: '拟合标定，检查是否退化、是否错配，并核对单点残差分布和 RMS 单位。' },
      { title: '独立验收', detail: 'V1 / V2', description: '在未训练的工作区位置对照预测与物理实测。记录每个点的误差、方向和最大值。' },
      { title: '联调发布', detail: 'Request / Calib / Base', description: '核对请求、标定版本及试跑范围。实际动作继续由控制端核验坐标、Z、姿态、路径、TCP 和安全联锁。' },
    ],
  },
  setup: [
    { title: '先校对固定相机、平面和点号', text: '在同一目标高度采集九组点，覆盖实际工作区域并留出独立测试位置。用点号匹配图像记录和设备 Base 数据，逐点确认坐标系、毫米单位与有效性。记录配方版本和相机配置。' },
    { title: '设置 CogCalibNPointToNPointTool', text: '在 QuickBuild 选择原图根空间 @，按像素、Base 的顺序录入点对。先按配方选择拟合自由度，再执行 Calibrate。注意检查 Calibrated 和 ComputedRMSError；即使 RMS 小仍要独立验证。' },
    { title: '将 RobotBaseXY 附到本帧', text: '设置标定空间名，完成标定后用当前原图运行工具。从同帧输出的坐标树取 GetTransform，参数按目标、源。用独立点的实测毫米坐标核对变换方向、X/Y 轴和最大误差。' },
    { title: '先验证候选，再做受控试跑', text: '核对相机帧请求、标定版本、目标工作区、姿态和 TCP。真机联调由现场授权人员按风险评估、设备规程与安全联锁执行，先验证防护与控制端行为。浏览器只显示平面 XY 候选。' },
  ],
  snippet: ninePointSdkCode,
  extraSnippets: [ninePointGateCode],
  pitfalls: [
    { title: '只看 RMS 就保存为可运行配方', text: '查训练点最大误差及点对来源。训练点误差很小也可能无法发现后续工作高度变化、TCP 更换或标定版本不一致。' },
    { title: '图像行顺序与设备点号配反', text: '在点集中显示 ID，先核对每个点对应的机械位置，再查残差最大的点。避免按文件行号盲配。' },
    { title: '把像素残差直接与毫米门限比较', text: 'SDK 原图诊断和 Base 物理验证属于不同空间。明确当前使用的移动方向、坐标系和单位。' },
    { title: '把新配方换算结果直接给设备运行', text: '先验证覆盖范围、独立误差、模型版本和本帧状态，再核验控制侧的动作前提。出界或未知状态保留诊断值，清除可发布结果。' },
  ],
  exercise: {
    task: '在标准九点场景查看点对后拟合模型，再用两个独立点验收。移动 P 观察试跑时的预测值与发布状态。',
    checks: [
      '标准九点拟合后，训练 RMS 为 0.00 mm。验证 V1、V2 后，试跑点 P 的 Base XY 为 (513.58, 207.56) mm。',
      '回放 2、8 号点错配和九点共线。前者可拟合但训练残差超限，后者无法建立有效二维模型。',
      '回放工作平面变化和工作区外推。前者训练仍为 0.00 mm，但独立点误差约为 1.44 mm。后者独立点通过而 P 超出验收区域，两者都应拦截发布。',
    ],
    simulator: 'nine-point-calibration',
  },
  quiz: [
    {
      prompt: '浏览器训练 RMS 为 0.00 mm，可否据此认定当前工位标定已验收？',
      choices: ['还要在实际工作平面核对独立点物理误差', '可以，RMS 为零就说明真机准确', '只要 Base 点在 X、Y 名义限位内即可'],
      answer: 0,
      explanation: '训练残差只描述用于拟合的数据。独立点检查当前测量平面和实际工位的换算误差。',
    },
    {
      prompt: '九个图像点全部在同一直线上，拟合二维仿射应怎么处理？',
      choices: ['点数够九个即可正常拟合', '判定点表退化，重新按二维工作区采集', '把一个点重复录九次提高稳定性'],
      answer: 1,
      explanation: '共线数据无法充分约束二维变换。有效的工作区覆盖是模型验收的一部分。',
    },
    {
      prompt: 'VisionPro ComputedRMSError 应如何理解？',
      choices: ['它始终是机器人 Base 毫米误差', '它等于最差的独立校验点误差', '它使用未标定空间的单位'],
      answer: 2,
      explanation: 'SDK RMS 表示训练对应点在未标定空间的拟合误差。独立验收需另外计算 Base 毫米误差。',
    },
    {
      prompt: '独立点验收通过，但试跑点 P 超出已验收的标定工作区，应该怎么做？',
      choices: ['保留诊断预测，拦截本轮可发布候选', '仿射还能算出来，所以直接使用', '把坐标裁剪到允许边界再发送'],
      answer: 0,
      explanation: '预测能算出数值，并不能说明外推精度与试跑条件已验收。',
    },
  ],
  sources: [
    'calibrationNPointGuide', 'calibrationNPointTool', 'calibrationAddPair', 'calibrationRms',
    'calibrationSpaceToOutput', 'coordinateSpaces', 'imageGetTransform', 'transformMapPoint',
  ],
};
