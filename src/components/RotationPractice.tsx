import { useCaseReport } from './case-report';
import { Crosshair, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { placeMarks, taughtDirection, taughtGrip, taughtMidpoint, taughtSpacing } from '../domain/dual-mark';
import { camera, defaultInputs, type Point } from '../domain/pick';
import { eccentricPivot, evaluateRotation } from '../domain/rotation-compensation';
import '../styles/rotation-practice.css';

const scenarios = [
  { name: '第 10 课样例', taught: taughtDirection, current: taughtDirection + defaultInputs.mark.angle },
  { name: '正向跨界', taught: 179, current: -179 },
  { name: '反向跨界', taught: -179, current: 179 },
  { name: '半圈临界', taught: 0, current: 180 },
];
const initial = scenarios[0];
const degrees = (value: number) => value.toFixed(2) + '°';
const xy = (point: Point) => point.x.toFixed(2) + ', ' + point.y.toFixed(2);

function RotationDrawing({ taught, current, result, compare }: {
  taught: number; current: number; result: ReturnType<typeof evaluateRotation>; compare: boolean;
}) {
  const id = useId();
  const first = placeMarks(taughtMidpoint, taught, taughtSpacing);
  const second = placeMarks(defaultInputs.mark, current, taughtSpacing);
  const { grip, pivot, pivot0, wrongGrip } = result;
  return (
    <svg className="pick-plot rotation-plot" viewBox={`0 0 ${camera.width} ${camera.height}`}
      role="img" aria-label="示教和当前双 Mark、随动旋转中心、抓取点与误差对照">
      <defs>
        <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" className="pick-grid" /></pattern>
      </defs>
      <rect width={camera.width} height={camera.height} fill={`url(#${id})`} />
      <g className="pick-axis"><path d="M25 74V25h48m-6-5 6 5-6 5M20 68l5 6 5-6" />
        <text x="80" y="30">+u</text><text x="19" y="96">+v</text></g>
      <g className="rotation-teach">
        <line x1={first.a.x} y1={first.a.y} x2={first.b.x} y2={first.b.y} />
        <circle cx={first.a.x} cy={first.a.y} r="6" /><circle cx={first.b.x} cy={first.b.y} r="6" />
        <circle cx={taughtMidpoint.x} cy={taughtMidpoint.y} r="5" />
        <path d={`M${pivot0.x} ${pivot0.y}L${taughtGrip.x} ${taughtGrip.y}`} />
        <circle cx={pivot0.x} cy={pivot0.y} r="7" />
      </g>
      <g className="rotation-current">
        <line x1={second.a.x} y1={second.a.y} x2={second.b.x} y2={second.b.y} />
        <circle cx={second.a.x} cy={second.a.y} r="7" /><circle cx={second.b.x} cy={second.b.y} r="7" />
        <text x={second.a.x - 6} y={second.a.y - 14}>A</text><text x={second.b.x + 5} y={second.b.y - 12}>B</text>
        <circle cx={defaultInputs.mark.x} cy={defaultInputs.mark.y} r="5" />
        <line x1={defaultInputs.mark.x} y1={defaultInputs.mark.y} x2={pivot.x} y2={pivot.y} className="rotation-pivot-link" />
        <circle cx={pivot.x} cy={pivot.y} r="7" />
        <text x={pivot.x + 8} y={pivot.y + 22}>C</text>
      </g>
      {grip && (
        <g className="rotation-grip">
          <line x1={pivot.x} y1={pivot.y} x2={grip.x} y2={grip.y} />
          <circle cx={grip.x} cy={grip.y} r="9" />
          <path d={`M${grip.x - 14} ${grip.y}h28M${grip.x} ${grip.y - 14}v28`} />
          <text x={grip.x + 15} y={grip.y + 19}>G</text>
        </g>
      )}
      {grip && wrongGrip && compare && (
        <g className="rotation-wrong">
          <line x1={grip.x} y1={grip.y} x2={wrongGrip.x} y2={wrongGrip.y} />
          <circle cx={wrongGrip.x} cy={wrongGrip.y} r="8" />
        </g>
      )}
    </svg>
  );
}

export function RotationPractice() {
  const [taught, setTaught] = useState(initial.taught);
  const [current, setCurrent] = useState(initial.current);
  const [centerType, setCenterType] = useState<'offset' | 'midpoint'>('offset');
  const [compare, setCompare] = useState(true);
  const [fresh, setFresh] = useState(true);
  const id = useId();
  const result = evaluateRotation(taught, current, centerType === 'offset' ? eccentricPivot : { x: 0, y: 0 }, fresh);
  useCaseReport([!!result.output && result.raw === -358, !fresh && !result.output, !!result.output && result.raw === 358],
    result.output ? '相对角 ' + degrees(result.delta) : String(result.reason));

  return (
    <section className="pick-workbench rotation-workbench" aria-labelledby={id}>
      <h3 id={id}>角度与补偿工位</h3>
      <p className="rotation-description">浏览器模拟 · 沿用第 10 课的两个中点、示教抓取点和 Base 标定关系。</p>
      <div className="presets" role="group" aria-label="角度工况">
        {scenarios.map((scenario) => (
          <button className="button button-small" key={scenario.name} type="button"
            aria-pressed={taught === scenario.taught && current === scenario.current}
            onClick={() => { setTaught(scenario.taught); setCurrent(scenario.current); }}>{scenario.name}</button>
        ))}
      </div>
      <div className="lab-grid">
        <div className="lab-panel">
          <div className="panel-head"><h3><Crosshair size={17} /> 旋转中心与抓取点</h3><span>U / V · PX</span></div>
          <RotationDrawing taught={taught} current={current} result={result} compare={compare} />
          <ul className="plot-legend">
            <li><i className="legend-teach" /> 示教</li><li><i /> 当前双 Mark 与中心 C</li>
            <li><i className="legend-target" /> 补偿点 G</li>
            {compare && <li><i className="rotation-error-swatch" /> 仅平移中心的误差</li>}
          </ul>
        </div>
        <section className="lab-panel" aria-label="旋转补偿参数">
          <div className="panel-head"><h3>示教与本帧</h3><span>A → B</span></div>
          <div className="controls-body">
            {([{ label: '示教方向角', value: taught, update: setTaught }, { label: '当前方向角', value: current, update: setCurrent }]).map(({ label, value, update }) => (
              <label className="lab-slider" key={label}>
                <span><strong>{label}</strong><small>{value}°</small></span>
                <input type="range" min={-180} max={180} value={value} aria-label={label}
                  aria-valuetext={value + '°'} onChange={(event) => update(event.currentTarget.valueAsNumber)} />
              </label>
            ))}
            <label className="inspection-select rotation-center"><span id={id + '-center'}>旋转中心</span>
              <select aria-labelledby={id + '-center'} value={centerType}
                onChange={(event) => setCenterType(event.currentTarget.value as 'offset' | 'midpoint')}>
                <option value="offset">偏心工装点（+65, −42）px</option>
                <option value="midpoint">双 Mark 中点</option>
              </select>
            </label>
            <label className="rotation-option"><input type="checkbox" checked={compare}
              onChange={(event) => setCompare(event.currentTarget.checked)} /> 显示仅平移中心的误差</label>
            <label className="rotation-option"><input type="checkbox" checked={fresh}
              onChange={(event) => setFresh(event.currentTarget.checked)} /> 双 Mark 属于当前请求</label>
          </div>
        </section>
      </div>
      <section className="lab-panel rotation-result" aria-label="旋转补偿本轮结果">
        <div className="panel-head"><h3><ShieldCheck size={17} /> 本轮结果</h3></div>
        <dl>
          <div><dt>角度直接相减</dt><dd data-testid="rotation-raw">{degrees(result.raw)}</dd></div>
          <div><dt>归一化相对角</dt><dd data-testid="rotation-delta">{degrees(result.delta)}</dd></div>
          <div><dt>示教中心 C₀ / 本帧中心 C</dt><dd>{xy(result.pivot0)} / {xy(result.pivot)} px</dd></div>
          <div><dt>补偿后的图像抓取点</dt><dd data-testid="rotation-grip">{result.grip ? xy(result.grip) + ' px' : '—'}</dd></div>
          {compare && <div><dt>仅平移中心产生的误差</dt><dd data-testid="rotation-error">{result.error?.toFixed(2) ?? '—'} px</dd></div>}
        </dl>
        <div className={`decision-banner ${result.output ? 'allowed' : 'blocked'}`} aria-live="polite">
          <div><strong>{result.output ? '模拟输出有效' : '模拟输出已拦截'}</strong>
            {result.output ? <p data-testid="rotation-output">Base XY {xy(result.output)} mm · 偏航 {degrees(result.output.angle)}</p> : <p>{result.reason}</p>}</div>
        </div>
      </section>
    </section>
  );
}
