export const publishedIds = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17'] as const;
export type PublishedId = typeof publishedIds[number];

export const isPublished = (id: string): id is PublishedId =>
  publishedIds.some((publishedId) => publishedId === id);

interface CourseGroup {
  id: string;
  title: string;
  lessons: { id: string; title: string }[];
}

export const courseGroups: CourseGroup[] = [
  { id: 'scripts', title: 'ToolBlock 与脚本', lessons: [
    { id: '01', title: 'ToolBlock 与数据传递' },
    { id: '02', title: 'VP 工具对象与 C# 脚本结构' },
    { id: '03', title: '工具参数读取、修改与执行' },
    { id: '04', title: '结果提取与异常处理' },
  ] },
  { id: 'tools', title: '工具与坐标空间', lessons: [
    { id: '05', title: 'PMAlign 与模板匹配' },
    { id: '06', title: 'Fixture 与产品坐标系' },
    { id: '07', title: '找线、找圆及卡尺' },
    { id: '08', title: 'Calibration 与坐标空间树' },
  ] },
  { id: 'integration', title: '定位与设备联调', lessons: [
    { id: '09', title: '单点抓取定位' },
    { id: '10', title: '双 Mark 抓取定位' },
    { id: '11', title: '角度归一化与旋转补偿' },
    { id: '12', title: '九点标定与机械手联调' },
    { id: '13', title: '眼在手上定位' },
    { id: '14', title: '上下相机对位贴合' },
    { id: '15', title: '循环检测与动态 ROI' },
  ] },
  { id: '3d', title: '3D 视觉与胶路', lessons: [
    { id: '16', title: '3D 高度图及坐标映射' },
    { id: '17', title: '3D 基准面拟合' },
    { id: '18', title: '胶高胶宽测量' },
    { id: '19', title: '整圈胶路追踪' },
    { id: '20', title: '四电芯 3D 检测综合实战' },
  ] },
  { id: 'acceptance', title: '性能与项目验收', lessons: [
    { id: '21', title: '异常处理与性能优化' },
    { id: '22', title: '工业视觉项目验收及故障排查' },
  ] },
];

export const allLessons = courseGroups.flatMap(({ lessons }) => lessons);
export const lessonById = new Map(allLessons.map((lesson) => [lesson.id, lesson]));

export const lessonOverview: Record<PublishedId, { summary: string; minutes: number; topics: string[] }> = {
  '01': {
    summary: '看清输入端子、工具参数与输出端子之间的连线，建立上位机与视觉流程的数据契约。',
    minutes: 25,
    topics: ['ToolBlock', '端子与类型', '数据绑定'],
  },
  '02': {
    summary: '从 Initialize 到 GroupRun，理解宿主、实例名、类型检查和默认调度。',
    minutes: 30,
    topics: ['高级脚本', '对象引用', '执行入口'],
  },
  '03': {
    summary: '用卡尺串起参数校验、RunTool 和 Results，处理禁用、空结果与低对比度。',
    minutes: 40,
    topics: ['RunParams', 'RunTool', '结果校验'],
  },
  '04': {
    summary: '沿用卡尺配方提取本轮坐标，回放空结果、工具禁用和旧帧，检查下游何时接收结果。',
    minutes: 40,
    topics: ['本轮结果', '异常分支', '请求号'],
  },
  '05': {
    summary: '训练有辨识度的模板，设置原点和搜索窗口，并用 GetPose 读取当前坐标与角度。',
    minutes: 45,
    topics: ['训练与原点', '搜索与分数', 'GetPose'],
  },
  '06': {
    summary: '接续 GetPose 建立产品坐标系，让 ROI 跟随工件，并在产品坐标和图像像素之间双向转换。',
    minutes: 45,
    topics: ['Fixture', 'ROI 跟随', '双向坐标转换'],
  },
  '07': {
    summary: '用同一帧的产品 ROI 测一处孔边，读懂灰度剖面、扫描方向和边缘坐标，并区分卡尺、找线和找圆。',
    minutes: 45,
    topics: ['Caliper', '找线与找圆', '同帧测量'],
  },
  '08': {
    summary: '区分像素、根空间、标定与 Product，在同帧跟随 ROI 内找到边缘，并用 GetTransform 输出毫米坐标。',
    minutes: 45,
    topics: ['Calibration', '坐标空间树', '毫米输出'],
  },
  '09': {
    summary: '用一个带方向的模板完成固定相机抓取定位，旋转局部偏置并输出经本轮校验的 Base 候选。',
    minutes: 45,
    topics: ['单点抓取', 'Base 与 TCP', '本帧发布'],
  },
  '10': {
    summary: '从同一帧的 A、B 中点和方向角求相对示教位姿，拦截点序颠倒、漏检与异常间距。',
    minutes: 45,
    topics: ['双 Mark', '相对示教位姿', '点序与间距'],
  },
  '11': {
    summary: '处理 ±180° 跨界，把双 Mark 相对角用于旋转中心与抓取偏置补偿，再验收 Base 输出。',
    minutes: 45,
    topics: ['角度归一化', '旋转中心', 'TCP 与 Base'],
  },
  '12': {
    summary: '拟合固定相机到机器人 Base 的九点平面标定，用独立验收区分错配、工作平面变化和外推。',
    minutes: 50,
    topics: ['九点仿射', '独立点验收', '机械手联调'],
  },
  '13': {
    summary: '从相机和末端坐标系出发，用曝光时锁存的机器人位姿换算到 Base，并对比实时位姿误用。',
    minutes: 50,
    topics: ['眼在手上', '曝光位姿绑定', '三维坐标链'],
  },
  '14': {
    summary: '将上下相机的靶标和持件定位统一到机器人 Base，解算贴合的末端 XY 与角度补偿。',
    minutes: 50,
    topics: ['双相机坐标链', '贴合基准', '末端 XY 与转角'],
  },
  '15': {
    summary: '用当前工件位姿更新产品 ROI，把测量结果绑回采集帧，并拦截定位失败、旧图和旧位姿。',
    minutes: 45,
    topics: ['循环检测', 'Product ROI', '帧号校验'],
  },
  '16': {
    summary: '用四电芯激光轮廓扫描对齐灰度和高度图，将原始索引与高度码换算成毫米并排除无效点。',
    minutes: 45,
    topics: ['激光轮廓扫描', '灰度与高度对齐', '毫米坐标'],
  },
  '17': {
    summary: '为四颗电芯分别拟合基材平面，用独立样点复核，再比较胶顶沿 Z 的高度差和法向距离。',
    minutes: 50,
    topics: ['基材取样', '平面拟合与复核', '相对高度'],
  },
};

export const practiceProjects = [
  '单点抓取定位', '双 Mark 抓取定位', '动态尺寸测量', '九点标定与机械手联调',
  '上下相机对位贴合', '多产品循环检测', '四电芯 3D 整圈胶高胶宽检测',
];
