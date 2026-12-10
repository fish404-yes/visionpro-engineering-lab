import type { CodeExample, DiagramStep } from './types';

export const pickSteps: DiagramStep[] = [
  { title: '示教与标定', detail: '模板原点 · 抓取偏置', description: '在示教图上记录模板原点与抓取点，保存差向量。标定建立固定相机测量平面到机器人 Base 的映射，记录版本与校验点。' },
  { title: '获取姿态', detail: 'PMAlign · Pose', description: '用当帧的 PMAlign 结果取得模板位姿和分数。单点指一个模板参考点，旋转来自匹配工具的姿态。仅有一个无方向的二维点无法确定角度。' },
  { title: '计算位置', detail: '刚体变换 · Base XY', description: '当前姿态先旋转示教偏置，再平移到当前模板原点。用标定映射把像素坐标转到 Base 平面，核对方向和单位。' },
  { title: '判定与交付', detail: '请求号 · 限值', description: '只有匹配、帧号、标定、坐标限值和工位握手全部满足时才交付当前轮候选。失败时输出无效标志和原因，控制端拒收坐标。' },
];

export const pickCode: CodeExample = {
  title: 'PickMath.cs',
  category: 'C# · 纯数学算法',
  setup: '已用本机 C# 编译器核验四组坐标。输入使用像素、度和 mm/px，计算范围为同一平面的抓取候选。',
  lines: [
    ['using System;', '引入 Math。这个类只有数学计算。'],
    ['public static class PickMath', '用静态方法封装同一套坐标约定。'],
    ['{', '开始类定义。'],
    ['    public static void ToBase(', '将一个像素空间抓取偏置映射到模拟机器人 Base。'],
    ['        double u, double v, double angleDeg, double du, double dv,', 'u、v 是当前模板原点。angleDeg 为图像坐标顺时针角度，du、dv 是示教姿态的抓取偏置。'],
    ['        double mmPerPixel, out double xMm, out double yMm, out double yawDeg)', '提供有效标定比例，返回 Base X、Y 与偏航角。'],
    ['    {', '开始候选计算。上层应先校验输入有限、匹配有效且比例为正。'],
    ['        double rad = angleDeg * Math.PI / 180.0;', 'C# 三角函数以弧度为输入。'],
    ['        double c = Math.Cos(rad), s = Math.Sin(rad);', '一次求出旋转矩阵需要的两个量。'],
    ['        double pickU = u + c * du - s * dv;', '旋转示教偏置的水平分量，叠加当前原点 u。'],
    ['        double pickV = v + s * du + c * dv;', '旋转示教偏置的竖直分量，叠加当前原点 v。'],
    ['        xMm = 500 + (pickU - 320) * mmPerPixel;', '示例相机锚点 u=320 px 映射到 Base X=500 mm。'],
    ['        yMm = 200 - (pickV - 240) * mmPerPixel;', '锚点 v=240 px 映射到 Base Y=200 mm。像素 v 与 Base Y 方向相反。'],
    ['        yawDeg = (((-angleDeg + 180) % 360 + 360) % 360) - 180;', '基于本实验的方向约定反转偏航角，再归一化到 [-180°, 180°)。'],
    ['    }', '结束方法。生成的坐标仍需过有效性与安全限值门。'],
    ['}', '结束类定义。'],
  ],
  flow: ['模板原点和角度 + 产品局部抓取偏置 → 抓取点像素坐标', '标定锚点和比例 → Base 平面候选', '工位独立校验 → 对应请求号的有效或无效结果'],
  errors: [
    '偏置参与旋转。只加示教点的平移量，会在工件转动时偏离实际抓取点。',
    '这里的角度输入为度，VisionPro 的 CogTransform2DLinear.Rotation 使用弧度。调用前核对表示及坐标空间。',
    '若算法输出已在标定空间，应使用当前空间的映射。对同一个点重复应用像素到 Base 的换算会造成偏移。',
  ],
};
