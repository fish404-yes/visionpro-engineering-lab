import { useCaseReport } from './case-report';
import { Crosshair, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import {
  bondLimit, bondModes, currentCycle, defaultBondTarget, nominalFlange, simulateBond, type BondMode,
} from '../domain/bond-alignment';
import { limits, type Point, type Pose } from '../domain/pick';
import '../styles/bond-alignment.css';

const xy = (p: Point) => `${p.x.toFixed(2)}, ${p.y.toFixed(2)}`;
const poseText = (p: Pose, unit = 'mm') => `${xy(p)} ${unit} / ${p.angle.toFixed(2)}°`;
const screen = ({ x, y }: Point) => ({ x: (x - 446) * 5.4, y: (244 - y) * 5.4 });

function BondPlot({ run, compare }: { run: ReturnType<typeof simulateBond>; compare: boolean }) {
  const id = useId();
  const lt = screen({ x: limits.minX, y: limits.maxY });
  const rb = screen({ x: limits.maxX, y: limits.minY });
  const target = screen(run.upper);
  const naive = screen(run.naive);
  const before = screen(run.before);
  const f0 = screen(nominalFlange);
  const flange = screen(run.flange);
  const poseGroup = (p: Pose) => {
    const pt = screen(p);
    return `translate(${pt.x} ${pt.y}) rotate(${-p.angle})`;
  };

  return (
    <svg className="pick-plot bond-plot" role="img"
      aria-label="Base 平面中的待贴件、目标贴合基准及末端补偿"
      viewBox="0 0 640 420">
      <defs>
        <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" className="pick-grid" /></pattern>
      </defs>
      <rect width="640" height="420" fill={`url(#${id})`} />
      <g className="pick-axis"><path d="M26 42v54h52m-6-5 6 5-6 5M21 49l5-7 5 7" />
        <text x="86" y="101">+X</text><text x="36" y="47">+Y</text></g>
      <rect x={lt.x} y={lt.y} width={rb.x - lt.x} height={rb.y - lt.y} rx="3" className="pick-envelope" />
      <text x={lt.x} y={lt.y - 11} className="pick-limit-label">Base XY 允许区</text>
      <g className="bond-target" transform={poseGroup(run.upper)}>
        <path d="M-34-20H34V20H-34Z M-6 0H33m-7-5 7 5-7 5M0-6V6" />
      </g>
      <g className="bond-part" transform={poseGroup(run.before)}>
        <path d="M-34-20H34V20H-34Z M-6 0H33m-7-5 7 5-7 5M0-6V6" />
      </g>
      <g className="bond-flange">
        <line x1={f0.x} y1={f0.y} x2={before.x} y2={before.y} />
        <circle cx={f0.x} cy={f0.y} r="6" /><text x={f0.x - 22} y={f0.y + 22}>F₀</text>
      </g>
      {run.output && (
        <g className="bond-result-mark">
          <line x1={f0.x} y1={f0.y} x2={flange.x} y2={flange.y} />
          <circle cx={flange.x} cy={flange.y} r="6" />
          <text x={flange.x - 28} y={flange.y - 8}>F*</text>
        </g>
      )}
      {run.output && compare && (
        <g className="bond-error">
          <line x1={target.x} y1={target.y} x2={naive.x} y2={naive.y} />
          <circle cx={naive.x} cy={naive.y} r="7" />
        </g>
      )}
    </svg>
  );
}

export function BondAlignmentPractice() {
  const [target, setTarget] = useState(defaultBondTarget);
  const [mode, setMode] = useState<BondMode>('normal');
  const [compare, setCompare] = useState(true);
  const id = useId();
  const run = simulateBond(target, mode);
  const valid = mode === 'normal' && !!run.output && compare;
  useCaseReport([valid, mode === 'lower-old' && !run.output, valid && run.naiveError > 0],
    run.output ? '直接相减残差 ' + run.naiveError.toFixed(2) + ' mm' : String(run.reason));

  return (
    <section className="pick-workbench bond-workbench" aria-labelledby={id}>
      <h3 id={id}>上下相机贴合工位</h3>
      <p className="bond-description">平面仿真 · 下相机观察持件，上相机观察贴合靶标。图中叠加两路结果在同一 Base 中的基准。</p>
      <div className="presets" role="group" aria-label="双相机配对场景">
        {(Object.keys(bondModes) as BondMode[]).map((key) => (
          <button className="button button-small" key={key} type="button" aria-pressed={mode === key}
            onClick={() => setMode(key)}>{bondModes[key]}</button>
        ))}
      </div>
      <div className="lab-grid">
        <div className="lab-panel">
          <div className="panel-head"><h3><Crosshair size={17} /> 贴合基准叠加</h3><span>X / Y · MM</span></div>
          <BondPlot run={run} compare={compare} />
          <ul className="plot-legend">
            <li><i /> 预贴合持件</li><li><i className="legend-target" /> 上相机靶标</li>
            <li><i className="legend-teach" /> 末端 F₀ / F*</li>
            {compare && <li><i className="bond-error-swatch" /> 直接相减的残差</li>}
          </ul>
        </div>
        <section className="lab-panel" aria-label="贴合目标参数">
          <div className="panel-head"><h3>上相机靶标</h3><span>Base</span></div>
          <div className="controls-body">
            {([
              { label: '靶标 X', axis: 'x', min: 499, max: 526, unit: 'mm' },
              { label: '靶标 Y', axis: 'y', min: 190, max: 222, unit: 'mm' },
              { label: '靶标角度', axis: 'angle', min: -12, max: 50, unit: '°' },
            ] as const).map(({ label, axis, min, max, unit }) => (
              <label className="lab-slider" key={axis}>
                <span><strong>{label}</strong><small>{target[axis]} {unit}</small></span>
                <input type="range" min={min} max={max} value={target[axis]} aria-label={label}
                  aria-valuetext={target[axis] + ' ' + unit}
                  onChange={(event) => setTarget({ ...target, [axis]: event.currentTarget.valueAsNumber })} />
              </label>
            ))}
            <label className="bond-option"><input type="checkbox" checked={compare}
              onChange={(event) => setCompare(event.currentTarget.checked)} /> 对照直接相减的残差</label>
            <button type="button" className="button button-small" onClick={() => { setTarget(defaultBondTarget); setMode('normal'); setCompare(true); }}>复位工位</button>
          </div>
        </section>
      </div>
      <section className="lab-panel bond-readout" aria-label="贴合本轮结果">
        <div className="panel-head"><h3><ShieldCheck size={17} /> 坐标统一与补偿</h3><span>平移 ≤ {bondLimit.xy} mm · 转角 ≤ {bondLimit.angle}°</span></div>
        <dl>
          <div><dt>贴合周期（上 / 下）</dt><dd data-testid="bond-cycle">{currentCycle} / {run.lowerCycle}</dd></div>
          <div><dt>上相机源位姿 → Base</dt><dd>{poseText(run.upperImage)} → {poseText(run.upper)}</dd></div>
          <div><dt>下相机源位姿 → Base</dt><dd>{poseText(run.lowerImage, 'px')} → {poseText(run.lower)}</dd></div>
          <div><dt>下相机定位得到的持件相对末端</dt><dd>{poseText(run.carried)}</dd></div>
          <div><dt>预贴合时的待贴件基准</dt><dd>{poseText(run.before)}</dd></div>
          <div><dt>贴合基准差（诊断）</dt><dd data-testid="bond-reference">{poseText(run.referenceDelta)}</dd></div>
          {compare && <div><dt>直接相减的贴合残差</dt><dd data-testid="bond-naive">{run.output ? run.naiveError.toFixed(2) + ' mm' : '—'}</dd></div>}
        </dl>
        <div className={`decision-banner ${run.output ? 'allowed' : 'blocked'}`} aria-live="polite">
          <div><strong>{run.output ? '模拟补偿有效' : '模拟补偿已拦截'}</strong>
            {run.output ? <p data-testid="bond-output">末端 ΔXY {xy(run.output)} mm · Δθ {run.output.angle.toFixed(2)}°</p> : <p>{run.reason}</p>}</div>
        </div>
      </section>
    </section>
  );
}
