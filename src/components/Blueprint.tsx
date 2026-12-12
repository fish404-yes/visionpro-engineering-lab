import { useId } from 'react';
import type { PublishedId } from '../content/catalog';

const views: Record<PublishedId, { input: string; tool: string; output: string; center: string; name: string }> = {
  '01': { input: 'INPUT IMAGE', tool: 'ImageConvert', output: 'OUTPUT IMAGE', center: '', name: '图像端子、图像转换工具与输出端子' },
  '02': { input: 'TOOLBLOCK HOST', tool: 'GroupRun', output: 'OBJECT STATUS', center: 'ToolReady', name: '宿主进入 GroupRun，检查配方工具对象并回报 ToolReady' },
  '03': { input: 'GRAY IMAGE', tool: 'Caliper', output: 'CANDIDATE COUNT', center: 'Results', name: '卡尺按本轮输入与参数运行，从 Results 读取候选数量' },
  '04': { input: 'CURRENT FRAME', tool: 'Read Results', output: 'RESULT GATE', center: 'Request ID', name: '验证本轮采集号，运行卡尺并提取坐标，按请求号验收输出' },
  '05': { input: 'SEARCH IMAGE', tool: 'PMAlign', output: 'PATTERN POSE', center: 'X/Y/Angle', name: 'PMAlign 在运行图搜索模板并返回原点位置与角度' },
  '06': { input: 'MATCHED POSE', tool: 'Fixture', output: 'PRODUCT SPACE', center: 'Product', name: '将 PMAlign 位姿挂接为产品空间，驱动检测 ROI 跟随工件' },
  '07': { input: 'FIXTURE IMAGE', tool: 'Caliper', output: 'EDGE POINT', center: 'X / Y', name: '通过本帧 Fixture 输出图在产品区域取样并读取边缘坐标' },
  '08': { input: 'PRODUCT POINT', tool: 'GetTransform', output: 'CALIBRATION', center: 'X / Y (mm)', name: '用同帧坐标空间树转换产品点，输出固定标定空间毫米坐标' },
  '09': { input: 'PATTERN POSE', tool: 'Pick Math', output: 'BASE TARGET', center: 'XY / Yaw', name: '旋转产品局部抓取偏置，输出经本轮校验的 Base 候选' },
  '10': { input: 'MARK A / B', tool: 'Dual Mark', output: 'BASE TARGET', center: 'ΔM / Δθ', name: '用同帧有向双点求相对示教的位移和方向角' },
  '11': { input: 'ANGLE DELTA', tool: 'Compensate', output: 'BASE TARGET', center: 'XY / Yaw', name: '归一化角度差并围绕随动中心补偿抓取点' },
  '12': { input: '9 POINT PAIRS', tool: 'Calibrate', output: 'BASE TARGET', center: 'XY / mm', name: '训练仿射变换并用独立点验收后生成 Base 候选' },
  '13': { input: 'CAMERA POINT', tool: 'Hand-Eye', output: 'BASE POINT', center: 'C → E → B', name: '用固定安装外参与曝光位姿从相机换算至 Base' },
  '14': { input: 'UPPER / LOWER', tool: 'Align', output: 'FLANGE DELTA', center: 'ΔXY / Δθ', name: '统一两路定位到 Base 并求贴合末端补偿' },
  '15': { input: 'CURRENT FRAME', tool: 'Inspect', output: 'TAGGED RESULT', center: 'Product ROI', name: '使用本帧位姿更新 Product ROI 并发布带来源帧号的测量' },
  '16': { input: 'SCAN PROFILES', tool: 'Map XYZ', output: 'POINT (mm)', center: 'u / v / Z', name: '对齐灰度与高度图并将有效原始高度样点映射为毫米坐标' },
  '17': { input: 'SURFACE XYZ', tool: 'Fit Plane', output: 'HEIGHT (mm)', center: 'RMS / ΔZ', name: '用基材样点拟合并复核平面，再测量相对高度' },
};

export function Blueprint({ lesson }: { lesson: PublishedId }) {
  const id = useId();
  const view = views[lesson];
  return (
    <svg className="blueprint" viewBox="0 0 546 284" preserveAspectRatio="xMidYMid meet"
      role="img" aria-label={view.name}>
      <title>{view.name}</title>
      <defs>
        <pattern id={id} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#335078" strokeWidth=".7" />
          <circle cx="0" cy="0" r="1" fill="#5b7fac" />
        </pattern>
      </defs>
      <rect width="546" height="284" fill={'url(#' + id + ')'} opacity=".64" />
      <path d="M28 47h490M28 240h490" fill="none" stroke="#41658e" strokeDasharray="2 6" />
      <g fill="none" stroke="#5780b1" strokeWidth="1">
        <path d="M28 34V25h9m481 9v-9h-9M28 250v9h9m481-9v9h-9" />
        <path d="M74 194v19m398-19v19" strokeDasharray="3 4" />
      </g>
      <text x="39" y="37" className="blueprint-caption">TOOLBLOCK / DATA FLOW</text>
      <text x="505" y="37" textAnchor="end" className="blueprint-caption">VP / {lesson}</text>
      <g>
        <rect x="38" y="95" width="116" height="96" rx="4" fill="#142a47" stroke="#5f8abd" />
        <rect x="46" y="103" width="100" height="80" rx="2" fill="#1b3858" stroke="#42658d" />
        {lesson === '02' ? (
          <text x="96" y="146" textAnchor="middle" className="blueprint-caption">Initialize</text>
        ) : <g transform="translate(96 143) rotate(-18)" stroke="#91b5d9" fill="none">
          <rect x="-29" y="-15" width="58" height="30" rx="8" fill="#416484" />
          <rect x="-24" y="-10" width="48" height="20" rx="5" stroke="#6d93b8" />
          <circle cx="-16" cy="0" r="4" fill="#172e4e" />
          <circle cx="16" cy="0" r="4" fill="#172e4e" />
          <path d="M-5 0H5M0-5V5" stroke="#bcdbfb" />
        </g>}
        <path d="M57 118v-7h7m71 7v-7h-7m7 58v7h-7m-71-7v7h7" fill="none" stroke="#75c6ff" />
        <text x="96" y="225" textAnchor="middle" className="blueprint-caption">{view.input}</text>
      </g>
      <g>
        <rect x="186" y="70" width="174" height="143" rx="6" fill="#172f50" stroke="#76b1f3" strokeWidth="1.2" />
        <path d="M187 106h172" stroke="#446d9c" />
        <text x="202" y="93" className="blueprint-title">CogToolBlock</text>
        <rect x="204" y="126" width="138" height="52" rx="3" fill="#21436b" stroke="#567fae" />
        <path d="M218 147l5 5-5 5m10 0h8" stroke="#9bd8ff" fill="none" strokeWidth="1.5" />
        <text x="243" y="155" className="blueprint-caption" style={{ fill: '#d8ebff' }}>{view.tool}</text>
        <text x="273" y="198" textAnchor="middle" className="blueprint-caption">RUN</text>
      </g>
      <g>
        <rect x="392" y="95" width="116" height="96" rx="4" fill="#142a47" stroke="#5f8abd" />
        <rect x="400" y="103" width="100" height="80" rx="2" fill="#1b3858" stroke="#42658d" />
        {view.center ? (
          <text x="450" y="146" textAnchor="middle" className="blueprint-caption">{view.center}</text>
        ) : <g transform="translate(450 143) rotate(-18)" stroke="#b0d1f2" fill="none">
          <rect x="-29" y="-15" width="58" height="30" rx="8" fill="#6687a5" />
          <rect x="-24" y="-10" width="48" height="20" rx="5" stroke="#b3c9df" />
          <circle cx="-16" cy="0" r="4" fill="#1b3451" />
          <circle cx="16" cy="0" r="4" fill="#1b3451" />
          <path d="M-5 0H5M0-5V5" stroke="#e2f0ff" />
        </g>}
        <path d="M411 118v-7h7m71 7v-7h-7m7 58v7h-7m-71-7v7h7" fill="none" stroke="#75c6ff" />
        <text x="450" y="225" textAnchor="middle" className="blueprint-caption">{view.output}</text>
      </g>
      <g stroke="#86d4ff" strokeWidth="1.6" fill="#142a47">
        <path d="M154 143h32m174 0h32" />
        <path d="m170 139 4 4-4 4m206-8 4 4-4 4" fill="none" />
        <circle cx="154" cy="143" r="3" /><circle cx="186" cy="143" r="3" />
        <circle cx="360" cy="143" r="3" /><circle cx="392" cy="143" r="3" />
      </g>
    </svg>
  );
}
