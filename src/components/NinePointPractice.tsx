import { useCaseReport } from './case-report';
import { Crosshair, ScanLine, ShieldCheck } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import {
  calibrationCoverage, calibrationPoints, calibrationScenes, fitAffine, independentLimitMm,
  judgeCalibration, outsideProbe, standardProbe, trainingLimitMm, type CalibrationScene,
} from '../domain/nine-point';
import { camera, type Point } from '../domain/pick';
import '../styles/nine-point.css';

const xy = (p: Point) => `${p.x.toFixed(2)}, ${p.y.toFixed(2)}`;

function CalibrationGrid({ pairs, scene, selected, probe }: {
  pairs: ReturnType<typeof calibrationPoints>;
  scene: CalibrationScene;
  selected: number;
  probe: Point;
}) {
  const id = useId();
  const { minU, maxU, minV, maxV } = calibrationCoverage;
  return (
    <svg className="pick-plot nine-plot" role="img" aria-label="图像中的九个训练点、两个独立检验点及试跑点"
      viewBox={`0 0 ${camera.width} ${camera.height}`}>
      <defs>
        <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" className="pick-grid" /></pattern>
      </defs>
      <rect width={camera.width} height={camera.height} fill={`url(#${id})`} />
      <g className="pick-axis"><path d="M25 74V25h48m-6-5 6 5-6 5M20 68l5 6 5-6" />
        <text x="80" y="30">+u</text><text x="19" y="96">+v</text></g>
      {scene !== 'collinear' && (
        <>
          <rect x={minU} y={minV} width={maxU - minU} height={maxV - minV} rx="3" className="pick-envelope" />
          <text x={minU} y={minV - 18} className="pick-limit-label">示例工作区</text>
        </>
      )}
      {pairs.training.map(({ pixel, baseIndex }, i) => (
        <g key={i} className={selected === i ? 'nine-sample selected' : 'nine-sample'}>
          <circle cx={pixel.x} cy={pixel.y} r="7" />
          <text x={pixel.x + 9} y={pixel.y + 19}>{baseIndex === i + 1 ? i + 1 : `${i + 1}→${baseIndex}`}</text>
        </g>
      ))}
      {pairs.independent.map(({ pixel }, i) => (
        <g key={i} className="nine-check" transform={`translate(${pixel.x} ${pixel.y})`}>
          <path d="M0 -7l7 7-7 7-7-7z" /><text x="12" y="-7">V{i + 1}</text>
        </g>
      ))}
      <g className="nine-probe" transform={`translate(${probe.x} ${probe.y})`}>
        <path d="M-10 0h20M0-10v20" /><text x="12" y="16">P</text>
      </g>
    </svg>
  );
}

export function NinePointPractice() {
  const [scene, setScene] = useState<CalibrationScene>('standard');
  const [selected, setSelected] = useState(0);
  const [probe, setProbe] = useState(standardProbe);
  const [fitted, setFitted] = useState(false);
  const [verified, setVerified] = useState(false);
  const [fresh, setFresh] = useState(true);
  const id = useId();
  const pairs = useMemo(() => calibrationPoints(scene), [scene]);
  const fit = useMemo(() => fitted ? fitAffine(pairs.training) : null, [fitted, pairs]);
  const result = judgeCalibration(fit, pairs.independent, probe, verified, fresh);
  const passed = scene === 'standard' && !!result.output;
  useCaseReport([passed, scene === 'plane-shift' && verified && !!result.errors && !result.output, passed],
    result.output ? '独立点通过' : !fitted ? '等待拟合' : String(result.reason ?? '检查点表'));
  const selectedPair = pairs.training[selected];

  function selectScene(next: CalibrationScene) {
    setScene(next);
    setProbe(next === 'extrapolation' ? outsideProbe : standardProbe);
    setSelected(0);
    setFitted(false);
    setVerified(false);
    setFresh(true);
  }

  return (
    <section className="pick-workbench nine-workbench" aria-labelledby={id}>
      <h3 id={id}>九点标定工位</h3>
      <p className="nine-description">浏览器模拟 · 九组像素与 Base 点用于拟合。V1、V2 单独验收，P 只用于试跑。</p>
      <div className="presets" role="group" aria-label="标定工况">
        {(Object.keys(calibrationScenes) as CalibrationScene[]).map((key) => (
          <button className="button button-small" key={key} type="button" aria-pressed={scene === key}
            onClick={() => selectScene(key)}>{calibrationScenes[key]}</button>
        ))}
      </div>
      <div className="lab-grid">
        <div className="lab-panel">
          <div className="panel-head"><h3><Crosshair size={17} /> 标定视野</h3><span>U / V · PX</span></div>
          <CalibrationGrid pairs={pairs} scene={scene} selected={selected} probe={probe} />
          <ul className="plot-legend">
            <li><i /> 训练点 1–9</li><li><i className="nine-verify-swatch" /> 独立点 V1、V2</li><li><i className="legend-target" /> 试跑点 P</li>
          </ul>
        </div>
        <section className="lab-panel" aria-label="点表与试跑">
          <div className="panel-head"><h3><ScanLine size={17} /> 点表与试跑</h3><span>PX → MM</span></div>
          <div className="controls-body">
            <label className="inspection-select"><span id={id + '-pair'}>查看训练点对</span>
              <select aria-labelledby={id + '-pair'} value={selected} onChange={(event) => setSelected(Number(event.currentTarget.value))}>
                {pairs.training.map(({ baseIndex }, index) => <option key={index} value={index}>像素 {index + 1} → Base {baseIndex}</option>)}
              </select>
            </label>
            <p className="nine-pair" data-testid="calibration-pair">{xy(selectedPair.pixel)} px → {xy(selectedPair.base)} mm</p>
            <button className="button button-small" type="button" onClick={() => { setFitted(true); setVerified(false); }}>拟合九点</button>
            <button className="button button-small nine-verify-button" type="button" disabled={!fit}
              onClick={() => setVerified(true)}>验证独立点</button>
            <label className="lab-slider">
              <span><strong>试跑点 u</strong><small>{probe.x} px</small></span>
              <input type="range" min="165" max="480" value={probe.x} aria-label="试跑点 u"
                aria-valuetext={probe.x + ' px'} onChange={(event) => setProbe({ ...probe, x: event.currentTarget.valueAsNumber })} />
            </label>
            <label className="lab-slider">
              <span><strong>试跑点 v</strong><small>{probe.y} px</small></span>
              <input type="range" min="115" max="365" value={probe.y} aria-label="试跑点 v"
                aria-valuetext={probe.y + ' px'} onChange={(event) => setProbe({ ...probe, y: event.currentTarget.valueAsNumber })} />
            </label>
            <label className="nine-option"><input type="checkbox" checked={fresh}
              onChange={(event) => setFresh(event.currentTarget.checked)} /> 图像请求与标定版本一致</label>
          </div>
        </section>
      </div>
      <section className="lab-panel nine-result" aria-label="标定本轮结果">
        <div className="panel-head"><h3><ShieldCheck size={17} /> 拟合与验收</h3></div>
        <dl>
          <div><dt>训练 RMS / 最大单点误差</dt><dd data-testid="calibration-training">
            {fit ? `${fit.rms.toFixed(2)} / ${Math.max(...fit.residuals).toFixed(2)} mm` : '—'}</dd></div>
          <div><dt>所选训练点残差</dt><dd>{fit ? fit.residuals[selected].toFixed(2) + ' mm' : '—'}</dd></div>
          <div><dt>独立点 V1 / V2</dt><dd data-testid="calibration-independent">
            {result.errors ? result.errors.map((error) => error.toFixed(2)).join(' / ') + ' mm' : '—'}</dd></div>
          <div><dt>试跑点预测 Base XY</dt><dd data-testid="calibration-prediction">
            {result.predicted ? xy(result.predicted) + ' mm' : '—'}</dd></div>
        </dl>
        <div className={`decision-banner ${result.output ? 'allowed' : 'blocked'}`} aria-live="polite">
          <div><strong>{result.output ? '模拟输出有效' : '模拟输出已拦截'}</strong>
            {result.output ? <p data-testid="calibration-output">Base XY {xy(result.output)} mm</p>
              : <p>{!fitted ? '等待九点拟合' : fit ? result.reason : '点表退化，无法求出有效仿射变换'}</p>}</div>
        </div>
        <p className="nine-thresholds">示例门限为训练单点最大 {trainingLimitMm} mm、独立单点最大 {independentLimitMm} mm。</p>
      </section>
    </section>
  );
}
