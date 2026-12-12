import { useCaseReport } from './case-report';
import { Activity, Check, CircleAlert, Crosshair, RotateCcw, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { defaultInputs, evaluatePick, exercises, getExerciseCredit, type PickInputs } from '../domain/pick';
import { recordExercise, useProgress } from '../domain/progress-store';
import { PickDrawing } from './PickDrawing';

const presets: { title: string; value: PickInputs }[] = [
  { title: '正常匹配', value: defaultInputs },
  { title: '低分匹配', value: { ...defaultInputs, score: 0.57 } },
  { title: '坐标越界', value: { ...defaultInputs, mark: { ...defaultInputs.mark, x: 510 } } },
  { title: '帧号过期', value: { ...defaultInputs, fresh: false } },
  { title: '握手未就绪', value: { ...defaultInputs, ready: false } },
];

function Slider({ label, value, min, max, step = 1, unit, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (value: number) => void;
}) {
  return (
    <label className="lab-slider">
      <span><strong>{label}</strong><output>{value}{unit && ' ' + unit}</output></span>
      <input type="range" min={min} max={max} step={step} value={value}
        aria-label={label} aria-valuetext={value + (unit ? ' ' + unit : '')}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  );
}

function PickControls({ input, onChange, onReset, PanelHeading }: {
  PanelHeading: 'h2' | 'h3';
  input: PickInputs; onChange: (value: PickInputs) => void; onReset: () => void;
}) {
  const { mark, taught, offset } = input;
  const id = useId();
  return (
    <section className="lab-panel lab-controls" aria-labelledby={id}>
      <div className="panel-head"><PanelHeading id={id}><Activity size={17} /> 工位参数</PanelHeading>
        <button type="button" className="reset-lab" onClick={onReset}><RotateCcw size={14} /> 重置参数</button>
      </div>
      <div className="controls-body">
        <Slider label="定位点 u" unit="px" min={36} max={603} value={mark.x} onChange={(x) => onChange({ ...input, mark: { ...mark, x } })} />
        <Slider label="定位点 v" unit="px" min={36} max={443} value={mark.y} onChange={(y) => onChange({ ...input, mark: { ...mark, y } })} />
        <Slider label="工件旋转角" unit="°" min={-180} max={180} value={mark.angle} onChange={(angle) => onChange({ ...input, mark: { ...mark, angle } })} />
        <Slider label="匹配分数" unit="" min={0} max={1} step={0.01} value={input.score} onChange={(score) => onChange({ ...input, score })} />
        <fieldset className="lab-flags">
          <legend>工位状态</legend>
          <label><input type="checkbox" checked={input.found} onChange={(event) => onChange({ ...input, found: event.target.checked })} /> 匹配到模板</label>
          <label><input type="checkbox" checked={input.fresh} onChange={(event) => onChange({ ...input, fresh: event.target.checked })} /> 帧号匹配</label>
          <label><input type="checkbox" checked={input.ready} onChange={(event) => onChange({ ...input, ready: event.target.checked })} /> 工位握手就绪</label>
        </fieldset>
        <details className="lab-details">
          <summary>示教点、抓取偏置与标定</summary>
          <Slider label="示教点 u₀" unit="px" min={80} max={560} value={taught.x} onChange={(x) => onChange({ ...input, taught: { ...taught, x } })} />
          <Slider label="示教点 v₀" unit="px" min={60} max={420} value={taught.y} onChange={(y) => onChange({ ...input, taught: { ...taught, y } })} />
          <Slider label="抓取偏置 Δu" unit="px" min={-100} max={100} value={offset.x} onChange={(x) => onChange({ ...input, offset: { ...offset, x } })} />
          <Slider label="抓取偏置 Δv" unit="px" min={-100} max={100} value={offset.y} onChange={(y) => onChange({ ...input, offset: { ...offset, y } })} />
          <Slider label="标定比例" unit="mm/px" min={0.1} max={0.4} step={0.01} value={input.scale} onChange={(scale) => onChange({ ...input, scale })} />
        </details>
      </div>
    </section>
  );
}

const fixed = (value: number) => value.toFixed(2);
const formatXY = (value: { x: number; y: number } | undefined, unit: string) =>
  value ? fixed(value.x) + ',  ' + fixed(value.y) + ' ' + unit : '—';

function PickResults({ run, PanelHeading }: { run: ReturnType<typeof evaluatePick>; PanelHeading: 'h2' | 'h3' }) {
  const id = useId();
  return (
    <section className="lab-panel result-panel" aria-labelledby={id}>
      <div className="panel-head"><PanelHeading id={id}><ShieldCheck size={17} /> 本轮决策</PanelHeading></div>
      <div className={'decision-banner ' + (run.output ? 'allowed' : 'blocked')}>
        {run.output ? <ShieldCheck size={21} /> : <CircleAlert size={21} />}
        <div aria-live="polite">
          <strong>{run.output ? '模拟输出有效' : '模拟输出已拦截'}</strong>
          <p>{run.output
            ? 'Base 目标  X ' + fixed(run.output.x) + ' mm · Y ' + fixed(run.output.y) + ' mm · 偏航 ' + fixed(run.output.angle) + '°'
            : run.checks.filter(({ passed }) => passed === false).map(({ error }) => error).join('；')}</p>
        </div>
      </div>
      <dl className="lab-metrics">
        <div><dt>抓取点像素 u, v</dt><dd>{formatXY(run.candidate?.pixel, 'px')}</dd></div>
        <div><dt>相对示教 Δu, Δv</dt><dd>{formatXY(run.candidate?.fromTeach, 'px')}</dd></div>
        <div><dt>Base XY 候选</dt><dd>{formatXY(run.candidate?.base, 'mm')}</dd></div>
      </dl>
      <details className="result-details">
        <summary>查看逐项校验</summary>
        <ul>{run.checks.map(({ id, label, passed }) => (
          <li key={id}><span>{label}</span><strong className={passed === true ? 'test-pass' : passed === false ? 'test-fail' : ''}>
            {passed === true ? '通过' : passed === false ? '失败' : '无候选'}
          </strong></li>
        ))}</ul>
      </details>
    </section>
  );
}

export function PickWorkbench({ embedded = false }: { embedded?: boolean }) {
  const PanelHeading = embedded ? 'h3' : 'h2';
  const id = useId();
  const [input, setInput] = useState(defaultInputs);
  const [activePreset, setActivePreset] = useState<string | null>(presets[0].title);
  const [feedback, setFeedback] = useState('');
  const { progress } = useProgress();
  const run = evaluatePick(input);
  const creditNow = getExerciseCredit(run);
  useCaseReport([creditNow === 'nominal', creditNow === 'bounds', creditNow === 'stale'],
    run.output ? 'Base ' + formatXY(run.output, 'mm') : run.checks.filter(c => c.passed === false).map(c => c.error).join(' · '));

  function change(next: PickInputs, preset: string | null = null) {
    setInput(next);
    setActivePreset(preset);
    setFeedback('');
  }

  function verify() {
    const credit = getExerciseCredit(run);
    if (credit) {
      recordExercise(credit);
      setFeedback('本轮已记录为' + exercises.find(({ id }) => id === credit)?.title + '。');
    } else {
      setFeedback('请让本轮全部通过，或仅保留 Base XY 越界、帧号过期中的一项失败。');
    }
  }

  return (
    <section className="pick-workbench" aria-label="固定相机单点抓取练习">
      <div className="preset-bar">
        <div className="presets" aria-label="实验工况">
          {presets.map(({ title, value }) => (
            <button type="button" key={title} className="button button-small" aria-pressed={activePreset === title}
              onClick={() => change(value, title)}>{title}</button>
          ))}
        </div>
      </div>
      <div className="lab-grid">
        <section className="lab-panel lab-viewport" aria-labelledby={id + '-viewport'}>
          <div className="panel-head"><PanelHeading id={id + '-viewport'}><Crosshair size={17} /> 相机视野</PanelHeading><span>U / V · PIXEL</span></div>
          <PickDrawing input={input} run={run} />
          <ul className="plot-legend">
            <li><i className="legend-teach" /> 示教轮廓</li><li><i className="legend-current" /> 当前轮廓</li>
            <li><i className="legend-target" /> 抓取点候选</li><li><i className="legend-envelope" /> Base XY 允许区</li>
          </ul>
        </section>
        <div className="lab-side">
          <PickControls PanelHeading={PanelHeading} input={input} onChange={change} onReset={() => change(defaultInputs, presets[0].title)} />
          <PickResults PanelHeading={PanelHeading} run={run} />
        </div>
      </div>
      <div className="lab-results">
        <section className="lab-panel check-panel" aria-labelledby={id + '-checks'}>
          <div className="panel-head"><PanelHeading id={id + '-checks'}>实战验证</PanelHeading><span>{progress.labChecks.length} / {exercises.length}</span></div>
          <ul>{exercises.map(({ id, title, description }) => (
            <li key={id}>
              <span className={'check-icon ' + (progress.labChecks.includes(id) ? 'verified' : '')}>{progress.labChecks.includes(id) && <Check size={13} />}</span>
              <div><strong>{title}</strong><p>{description}</p></div>
            </li>
          ))}</ul>
          <div className="lab-check-actions">
            <button type="button" className="button button-primary button-small" onClick={verify}>记录本轮验证</button>
            <p aria-live="polite">{feedback}</p>
          </div>
        </section>
      </div>

    </section>
  );
}
