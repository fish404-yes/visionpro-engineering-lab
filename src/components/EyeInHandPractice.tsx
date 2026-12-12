import { useCaseReport } from './case-report';
import { Camera, Crosshair, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import {
  cameraInFlange, captureEyeFrame, evaluateEyeFrame, firstPose, movedPose, targetInBase,
  toParent, type WristPose,
} from '../domain/eye-in-hand';
import { limits, type Point, type Pose } from '../domain/pick';
import '../styles/eye-in-hand.css';

const initialWrist: WristPose = { sequence: 1, flange: firstPose };
const initialFrame = captureEyeFrame(1, initialWrist);
const xy = (point: Point) => `${point.x.toFixed(2)}, ${point.y.toFixed(2)}`;
const poseText = (pose: Pose) => `${xy(pose)} mm / ${pose.angle}°`;
const screen = ({ x, y }: Point) => ({ x: (x - 395) * 3.45, y: (260 - y) * 3.45 });

function wristDrawing(flange: Pose) {
  const camera = toParent(flange, cameraInFlange);
  const flangePoint = screen(flange);
  const cameraPoint = screen(camera);
  const cameraAxis = screen(toParent({ ...camera, angle: flange.angle + cameraInFlange.angle }, { x: 20, y: 0 }));
  return { flangePoint, cameraPoint, cameraAxis };
}

function EyePlot({ exposure, live, predicted, agrees }: {
  exposure: WristPose; live: WristPose; predicted: Point; agrees: boolean;
}) {
  const id = useId();
  const target = screen(targetInBase);
  const candidate = screen(predicted);
  const leftTop = screen({ x: limits.minX, y: limits.maxY });
  const rightBottom = screen({ x: limits.maxX, y: limits.minY });
  const latched = wristDrawing(exposure.flange);
  const next = wristDrawing(live.flange);
  return (
    <svg className="pick-plot eye-plot" role="img" aria-label="Base 平面上的曝光位姿、实时位姿与定位点"
      viewBox="0 0 640 420">
      <defs>
        <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" className="pick-grid" /></pattern>
      </defs>
      <rect width="640" height="420" fill={`url(#${id})`} />
      <g className="pick-axis"><path d="M26 49v58h52m-6-5 6 5-6 5M21 56l5-7 5 7" />
        <text x="85" y="112">+X</text><text x="36" y="55">+Y</text></g>
      <rect x={leftTop.x} y={leftTop.y} width={rightBottom.x - leftTop.x} height={rightBottom.y - leftTop.y}
        rx="3" className="pick-envelope" />
      <text x={leftTop.x + 8} y={leftTop.y - 12} className="pick-limit-label">Base XY 允许区</text>
      {exposure.sequence !== live.sequence && (
        <g className="eye-live">
          <line x1={next.flangePoint.x} y1={next.flangePoint.y} x2={next.cameraPoint.x} y2={next.cameraPoint.y} />
          <line x1={next.cameraPoint.x} y1={next.cameraPoint.y} x2={next.cameraAxis.x} y2={next.cameraAxis.y} />
          <circle cx={next.flangePoint.x} cy={next.flangePoint.y} r="7" />
          <rect x={next.cameraPoint.x - 6} y={next.cameraPoint.y - 6} width="12" height="12" />
        </g>
      )}
      <g className="eye-exposure">
        <line x1={latched.flangePoint.x} y1={latched.flangePoint.y} x2={latched.cameraPoint.x} y2={latched.cameraPoint.y} />
        <line x1={latched.cameraPoint.x} y1={latched.cameraPoint.y} x2={latched.cameraAxis.x} y2={latched.cameraAxis.y} />
        <circle cx={latched.flangePoint.x} cy={latched.flangePoint.y} r="7" />
        <rect x={latched.cameraPoint.x - 6} y={latched.cameraPoint.y - 6} width="12" height="12" />
        <text x={latched.flangePoint.x - 9} y={latched.flangePoint.y + 22}>E</text>
        <text x={latched.cameraPoint.x + 10} y={latched.cameraPoint.y - 10}>C</text>
      </g>
      <g className="eye-target" transform={`translate(${target.x} ${target.y})`}>
        <path d="M-9 0H9M0-9V9" /><text x="12" y="-10">P</text>
      </g>
      {!agrees && (
        <g className="eye-error">
          <line x1={target.x} y1={target.y} x2={candidate.x} y2={candidate.y} />
          <circle cx={candidate.x} cy={candidate.y} r="8" />
        </g>
      )}
    </svg>
  );
}

export function EyeInHandPractice() {
  const [live, setLive] = useState<WristPose>(initialWrist);
  const [frame, setFrame] = useState(initialFrame);
  const [useLive, setUseLive] = useState(false);
  const id = useId();
  const run = evaluateEyeFrame(frame, live, useLive);
  const moved = live.sequence !== frame.atExposure.sequence;
  const bound = moved && !useLive && !!run.output && run.deviation < 1e-9;
  useCaseReport([bound, moved && useLive && !run.output && run.deviation > 0, bound],
    '曝光 / 所选 ' + frame.atExposure.sequence + ' / ' + run.selected.sequence + ' · 偏差 ' + run.deviation.toFixed(2) + ' mm');

  function updatePose(flange: Pose) {
    setLive((previous) => ({ sequence: previous.sequence + 1, flange }));
  }

  return (
    <section aria-labelledby={id} className="pick-workbench eye-workbench">
      <h3 id={id}>腕载相机定位工位</h3>
      <p className="eye-description">浏览器平面模拟 · 目标固定于 Base (510, 210) mm，相机与末端刚性连接。</p>
      <div className="presets" role="group" aria-label="拍照流程">
        <button className="button button-small button-primary" type="button"
          onClick={() => { setFrame(captureEyeFrame(frame.captureId + 1, live)); setUseLive(false); }}><Camera size={16} /> 拍照并锁存</button>
        <button className="button button-small" type="button" onClick={() => updatePose(movedPose)}>模拟拍后移动</button>
        <button className="button button-small" type="button"
          onClick={() => { setLive(initialWrist); setFrame(initialFrame); setUseLive(false); }}>复位工位</button>
      </div>
      <div className="lab-grid">
        <div className="lab-panel">
          <div className="panel-head"><h3><Crosshair size={17} /> Base 平面</h3><span>X / Y · MM</span></div>
          <EyePlot exposure={frame.atExposure} live={live} predicted={run.predicted} agrees={run.deviation < 1e-9} />
          <ul className="plot-legend">
            <li><i /> 曝光时的 E / C</li>
            <li><i className="legend-teach" /> 移动后的 E / C</li>
            <li><i className="legend-target" /> 固定目标 P</li>
            <li><i className="eye-error-swatch" /> 错位诊断</li>
          </ul>
        </div>
        <section className="lab-panel" aria-label="曝光与末端位姿">
          <div className="panel-head"><h3>实时末端位姿</h3><span>序号 {live.sequence}</span></div>
          <div className="controls-body">
            {([
              { label: '实时末端 X', axis: 'x', min: 445, max: 500, unit: 'mm' },
              { label: '实时末端 Y', axis: 'y', min: 160, max: 210, unit: 'mm' },
              { label: '实时末端偏航', axis: 'angle', min: -50, max: 65, unit: '°' },
            ] as const).map(({ label, axis, min, max, unit }) => (
              <label className="lab-slider" key={axis}>
                <span><strong>{label}</strong><small>{live.flange[axis]} {unit}</small></span>
                <input type="range" min={min} max={max} value={live.flange[axis]} aria-label={label}
                  aria-valuetext={live.flange[axis] + ' ' + unit}
                  onChange={(event) => updatePose({ ...live.flange, [axis]: event.currentTarget.valueAsNumber })} />
              </label>
            ))}
            <label className="inspection-select eye-source"><span id={id + '-source'}>换算所用位姿</span>
              <select aria-labelledby={id + '-source'} value={useLive ? 'live' : 'latched'}
                onChange={(event) => setUseLive(event.currentTarget.value === 'live')}>
                <option value="latched">曝光时的锁存位姿</option>
                <option value="live">实时位姿（故障对照）</option>
              </select>
            </label>
          </div>
        </section>
      </div>
      <section className="lab-panel eye-result" aria-label="手眼换算本轮结果">
        <div className="panel-head"><h3><ShieldCheck size={17} /> 本轮坐标链</h3><span>曝光 {frame.captureId}</span></div>
        <dl>
          <div><dt>相机 C 中的 P</dt><dd data-testid="eye-camera-point">{xy(frame.pointInCamera)} mm</dd></div>
          <div><dt>末端 E 中的相机安装位姿</dt><dd>{poseText(cameraInFlange)}</dd></div>
          <div><dt>末端 E 中的 P</dt><dd>{xy(run.pointInFlange)} mm</dd></div>
          <div><dt>曝光绑定 / 所选位姿序号</dt><dd data-testid="eye-sequence">{frame.atExposure.sequence} / {run.selected.sequence}</dd></div>
          <div><dt>所选末端位姿（在 Base 中）</dt><dd>{poseText(run.selected.flange)}</dd></div>
          <div><dt>预测 Base XY / 偏差</dt><dd data-testid="eye-prediction">{xy(run.predicted)} mm / {run.deviation.toFixed(2)} mm</dd></div>
        </dl>
        <div className={`decision-banner ${run.output ? 'allowed' : 'blocked'}`} aria-live="polite">
          <div><strong>{run.output ? '模拟输出有效' : '模拟输出已拦截'}</strong>
            {run.output ? <p data-testid="eye-output">Base XY {xy(run.output)} mm</p> : <p>{run.reason}</p>}</div>
        </div>
      </section>
    </section>
  );
}
