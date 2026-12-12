import { useCaseReport } from './case-report';
import { Crosshair, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import {
  evaluateDualMark, placeMarks, spacingTolerance, taughtDirection, taughtGrip, taughtMarks, taughtMidpoint,
  taughtSpacing, type MarkReading,
} from '../domain/dual-mark';
import { baseToPixel, camera, defaultInputs, limits, type Point } from '../domain/pick';
import '../styles/dual-mark.css';

const presets = {
  nominal: '正常匹配',
  swapped: '点序颠倒',
  missing: 'B 点漏检',
  spacing: '间距异常',
  stale: 'B 点为旧帧',
} as const;
type Preset = keyof typeof presets;
const request = 102;

function PairDrawing({ a, b, grip, accepted, middle }: {
  a: MarkReading;
  b: MarkReading | null;
  grip: Point | null;
  accepted: boolean;
  middle: Point | undefined;
}) {
  const id = useId();
  const lt = baseToPixel({ x: limits.minX, y: limits.maxY }, defaultInputs.scale);
  const rb = baseToPixel({ x: limits.maxX, y: limits.minY }, defaultInputs.scale);

  return (
    <svg className="pick-plot dual-plot" viewBox={`0 0 ${camera.width} ${camera.height}`} role="img"
      aria-label="相机图中示教与当前 A 到 B 方向、中点和抓取位置">
      <defs>
        <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" className="pick-grid" /></pattern>
        <marker id={id + '-arrow'} viewBox="0 0 10 10" refX="18" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0l10 5-10 5z" fill="context-stroke" />
        </marker>
      </defs>
      <rect width={camera.width} height={camera.height} fill={`url(#${id})`} />
      <rect x={lt.x} y={lt.y} width={rb.x - lt.x} height={rb.y - lt.y} rx="3" className="pick-envelope" />
      <text x={lt.x + 10} y={lt.y + 22} className="pick-limit-label">Base XY 允许区</text>
      <g className="pick-axis"><path d="M25 74V25h48m-6-5 6 5-6 5M20 68l5 6 5-6" />
        <text x="80" y="30">+u</text><text x="19" y="96">+v</text></g>
      <g className="dual-teach">
        <line x1={taughtMarks.a.x} y1={taughtMarks.a.y} x2={taughtMarks.b.x} y2={taughtMarks.b.y} markerEnd={`url(#${id}-arrow)`} />
        <line x1={taughtMidpoint.x} y1={taughtMidpoint.y} x2={taughtGrip.x} y2={taughtGrip.y} />
        <circle cx={taughtMidpoint.x} cy={taughtMidpoint.y} r="5" />
        <circle cx={taughtGrip.x} cy={taughtGrip.y} r="7" />
        <text x={taughtMarks.a.x - 6} y={taughtMarks.a.y + 27}>A₀</text>
        <text x={taughtMarks.b.x + 6} y={taughtMarks.b.y + 21}>B₀</text>
      </g>
      <g className={accepted ? 'dual-current' : 'dual-current invalid'}>
        {b && <line x1={a.point.x} y1={a.point.y} x2={b.point.x} y2={b.point.y} markerEnd={`url(#${id}-arrow)`} />}
        <circle cx={a.point.x} cy={a.point.y} r="7" />
        <text x={a.point.x - 4} y={a.point.y - 15}>A</text>
        {b && <><circle cx={b.point.x} cy={b.point.y} r="7" /><text x={b.point.x + 5} y={b.point.y - 13}>B</text></>}
        {middle && <circle cx={middle.x} cy={middle.y} r="5" />}
      </g>
      {grip && middle && (
        <g className={accepted ? 'dual-grip' : 'dual-grip invalid'}>
          <line x1={middle.x} y1={middle.y} x2={grip.x} y2={grip.y} />
          <circle cx={grip.x} cy={grip.y} r="9" />
          <path d={`M${grip.x - 13} ${grip.y}h26M${grip.x} ${grip.y - 13}v26`} />
        </g>
      )}
    </svg>
  );
}

const xy = (point: Point | undefined) => point ? `${point.x.toFixed(2)}, ${point.y.toFixed(2)}` : '—';
const number = (value: number | null | undefined, unit: string) => value == null ? '—' : value.toFixed(2) + unit;

export function DualMarkPractice() {
  const [preset, setPreset] = useState<Preset>('nominal');
  const [center, setCenter] = useState<Point>(defaultInputs.mark);
  const [angle, setAngle] = useState(defaultInputs.mark.angle);
  const [spacing, setSpacing] = useState(taughtSpacing);
  const [ready, setReady] = useState(true);
  const id = useId();

  function load(next: Preset) {
    setPreset(next);
    setCenter(defaultInputs.mark);
    setAngle(defaultInputs.mark.angle);
    setSpacing(next === 'spacing' ? 95 : taughtSpacing);
    setReady(true);
  }
  const points = placeMarks(center, taughtDirection + angle, spacing);
  const markA: MarkReading = { point: points.a, identity: 'A', request, score: 0.95 };
  const markB: MarkReading = { point: points.b, identity: 'B', request: preset === 'stale' ? request - 1 : request, score: 0.93 };
  const a = preset === 'swapped' ? markB : markA;
  const b = preset === 'missing' ? null : preset === 'swapped' ? markA : markB;
  const result = evaluateDualMark(a, b, request, ready);
  useCaseReport([preset === 'nominal' && !!result.output, preset === 'swapped' && !result.output,
    preset === 'spacing' && Math.abs(spacing - taughtSpacing) > spacingTolerance && !result.output],
    result.output ? '相对角 ' + number(result.relative?.angle, '°') : String(result.reason));
  const sliders = [
    { label: '当前中点 u', value: center.x, min: 155, max: 525, unit: 'px', update: (x: number) => setCenter({ ...center, x }) },
    { label: '当前中点 v', value: center.y, min: 115, max: 365, unit: 'px', update: (y: number) => setCenter({ ...center, y }) },
    { label: '相对旋转', value: angle, min: -180, max: 180, unit: '°', update: setAngle },
    { label: '两点间距', value: spacing, min: 0, max: 190, unit: 'px', update: setSpacing },
  ];

  return (
    <section className="pick-workbench dual-workbench" aria-labelledby={id}>
      <h3 id={id}>双 Mark 抓取工位</h3>
      <p className="dual-description">浏览器模拟 · 示教中点固定在 (294, 252)，示教 A→B 为 +12°，间距容差为 {taughtSpacing} ± {spacingTolerance} px。</p>
      <div className="presets" role="group" aria-label="双 Mark 工况">
        {(Object.keys(presets) as Preset[]).map((key) => (
          <button className="button button-small" key={key} type="button" aria-pressed={preset === key} onClick={() => load(key)}>{presets[key]}</button>
        ))}
      </div>
      <div className="lab-grid">
        <div className="lab-panel">
          <div className="panel-head"><h3><Crosshair size={17} /> 相机视野</h3><span>U / V · PIXEL</span></div>
          <PairDrawing a={a} b={b} grip={result.grip} accepted={Boolean(result.output)} middle={result.observed?.middle} />
          <ul className="plot-legend">
            <li><i className="legend-teach" /> 示教 A₀→B₀</li><li><i /> 当前 A→B 槽位</li><li><i className="legend-target" /> 抓取位置</li>
          </ul>
        </div>
        <section className="lab-panel" aria-label="双 Mark 工位参数">
          <div className="panel-head"><h3>本帧参数</h3><span>请求号 {request}</span></div>
          <div className="controls-body">
            {sliders.map(({ label, value, min, max, unit, update }) => (
              <label className="lab-slider" key={label}>
                <span><strong>{label}</strong><small>{value} {unit}</small></span>
                <input type="range" min={min} max={max} value={value} aria-label={label}
                  aria-valuetext={value + ' ' + unit} onChange={(event) => update(event.currentTarget.valueAsNumber)} />
              </label>
            ))}
            <label className="dual-ready"><input type="checkbox" checked={ready}
              onChange={(event) => setReady(event.currentTarget.checked)} /> 工位握手就绪</label>
          </div>
        </section>
      </div>
      <section className="lab-panel dual-readout" aria-label="双 Mark 本轮结果">
        <div className="panel-head"><h3><ShieldCheck size={17} /> 本轮结果</h3></div>
        <dl>
          <div><dt>A 槽 / B 槽身份与请求</dt><dd data-testid="mark-ids">{a.identity} / {a.request} · {b ? b.identity + ' / ' + b.request : '缺失'}</dd></div>
          <div><dt>示教中点 / A→B 角</dt><dd>{xy(taughtMidpoint)} px / {number(taughtDirection, '°')}</dd></div>
          <div><dt>当前槽位中点 / 方向角</dt><dd data-testid="mark-center">{result.observed
            ? xy(result.observed.middle) + ' px / ' + number(result.observed.angle, '°') : '—'}</dd></div>
          <div><dt>实测间距</dt><dd data-testid="mark-spacing">{number(result.observed?.spacing, ' px')}</dd></div>
          <div><dt>相对示教 Δu, Δv / Δθ</dt><dd data-testid="mark-relative">{result.relative ? `${xy(result.relative.translation)} px / ${number(result.relative.angle, '°')}` : '—'}</dd></div>
          <div><dt>抓取点像素</dt><dd>{result.grip ? xy(result.grip) + ' px' : '—'}</dd></div>
        </dl>
        <div className={`decision-banner ${result.output ? 'allowed' : 'blocked'}`} aria-live="polite">
          <div><strong>{result.output ? '模拟输出有效' : '模拟输出已拦截'}</strong>
            {result.output
              ? <p data-testid="dual-output">Base XY {xy(result.output)} mm · 偏航 {number(result.output.angle, '°')}</p>
              : <p>{result.reason}</p>}</div>
        </div>
      </section>
    </section>
  );
}
