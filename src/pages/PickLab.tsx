import { Activity, ArrowUpRight, Check, CircleAlert, Crosshair, RotateCcw, ShieldCheck, Workflow } from 'lucide-react';
import { useState } from 'react';
import { CodeViewer } from '../components/CodeViewer';
import { TechText } from '../components/Format';
import { MathBlock } from '../components/MathBlock';
import { PickDrawing } from '../components/PickDrawing';
import { SourceList } from '../components/SourceList';
import { StepDiagram } from '../components/StepDiagram';
import { pickCode, pickSteps } from '../content/single-pick';
import { defaultInputs, evaluatePick, exercises, getExerciseCredit, type PickInputs } from '../domain/pick';
import { recordExercise, useProgress } from '../domain/progress-store';

const presets: { title: string; value: PickInputs }[] = [
  { title: '正常匹配', value: defaultInputs },
  { title: '低分匹配', value: { ...defaultInputs, score: 0.57 } },
  { title: '坐标越界', value: { ...defaultInputs, mark: { ...defaultInputs.mark, x: 510 } } },
  { title: '帧号过期', value: { ...defaultInputs, fresh: false } },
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

function PickControls({ input, onChange, onReset }: {
  input: PickInputs; onChange: (value: PickInputs) => void; onReset: () => void;
}) {
  const { mark, taught, offset } = input;
  return (
    <section className="lab-panel lab-controls" aria-labelledby="controls-title">
      <div className="panel-head"><h2 id="controls-title"><Activity size={17} /> 工位参数</h2>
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

function PickResults({ run }: { run: ReturnType<typeof evaluatePick> }) {
  return (
    <section className="lab-panel result-panel" aria-labelledby="results-title">
      <div className="panel-head"><h2 id="results-title"><ShieldCheck size={17} /> 本轮决策</h2></div>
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

export default function PickLab() {
  const [input, setInput] = useState(defaultInputs);
  const [activePreset, setActivePreset] = useState<string | null>(presets[0].title);
  const [feedback, setFeedback] = useState('');
  const { progress } = useProgress();
  const run = evaluatePick(input);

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
    <div className="page lab-page">
      <header className="page-heading lab-heading">
        <div>
          <div className="label-pill"><Crosshair size={14} /> 实战项目 01</div>
          <h1>单点抓取定位</h1>
          <p>移动工件、旋转抓取偏置，再观察从图像像素到机器人 Base 的变化。</p>
        </div>
        <span className="simulation-tag"><span /> 浏览器模拟</span>
      </header>

      <div className="preset-bar">
        <div className="presets" aria-label="实验工况">
          {presets.map(({ title, value }) => (
            <button type="button" key={title} className="button button-small" aria-pressed={activePreset === title}
              onClick={() => change(value, title)}>{title}</button>
          ))}
        </div>
      </div>
      <div className="lab-grid">
        <section className="lab-panel lab-viewport" aria-labelledby="viewport-title">
          <div className="panel-head"><h2 id="viewport-title"><Crosshair size={17} /> 相机视野</h2><span>U / V · PIXEL</span></div>
          <PickDrawing input={input} run={run} />
          <ul className="plot-legend">
            <li><i className="legend-teach" /> 示教轮廓</li><li><i className="legend-current" /> 当前轮廓</li>
            <li><i className="legend-target" /> 抓取点候选</li><li><i className="legend-envelope" /> Base XY 允许区</li>
          </ul>
        </section>
        <div className="lab-side">
          <PickControls input={input} onChange={change} onReset={() => change(defaultInputs, presets[0].title)} />
          <PickResults run={run} />
        </div>
      </div>
      <div className="lab-results">
        <section className="lab-panel check-panel" aria-labelledby="checks-title">
          <div className="panel-head"><h2 id="checks-title">实战验证</h2><span>{progress.labChecks.length} / {exercises.length}</span></div>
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

      <article className="lab-tutorial">
        <section className="lesson-section">
          <h2>需求与工具选型</h2>
          <p>固定相机在同一测量平面内拍摄工件，用一个具有方向特征的模板输出定位原点、角度和分数。抓取中心与模板原点有固定偏置。视觉在当前工位请求内给出平面 Base 候选，控制端再核对独立的运动条件。</p>
          <dl className="pitfall-list">
            <div><dt>CogPMAlignTool · 输出姿态</dt><dd><TechText text="取本轮有效匹配。[[GetPose()]] 从模板空间映射到运行输入图的所选空间。标定前先确认该空间及单位，并区分模板原点与抓取点。" /></dd></div>
            <div><dt>Calibration · 建立映射</dt><dd>现场使用站点标定关系映射到机器人 Base，并用独立点验证残差。重复测量若用产品坐标系，可在定位之后增加 Fixture。</dd></div>
          </dl>
          <StepDiagram title="固定相机单点抓取流程" steps={pickSteps} />
          <a className="text-link standalone-flow" href={import.meta.env.BASE_URL + 'diagrams/single-pick-flow.html'} target="_blank" rel="noreferrer">
            <Workflow size={16} /> 打开工位流程图 <ArrowUpRight size={15} />
          </a>
        </section>
        <section className="lesson-section">
          <h2>数学原理与坐标方向</h2>
          <p>示教姿态角设为 0°。将示教抓取点减去示教模板原点，得到局部向量 d。当前模板原点为 m，图像横向 u 向右，纵向 v 向下，因此图中正角顺时针。</p>
          <MathBlock expression={String.raw`p_{uv}=m+R(\theta)d,\quad R(\theta)=\begin{bmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{bmatrix}`} />
          <p>本实验采用等比例、无透视的平面映射。图像 (320, 240) px 对应 Base (500, 200) mm，比例 s 以 mm/px 计。这里 Base Y 与像素 v 方向相反，因此 Base 偏航角为 −θ，再归一化到 [−180°, 180°)。</p>
          <MathBlock expression={String.raw`X=500+s(u_p-320),\qquad Y=200-s(v_p-240)`} />
          <div className="notice"><p>60° 试验可看到角度越界。把示教点挪动但保持局部偏置固定，当前抓取候选保持相同，相对示教差量会随示教点变化。</p></div>
        </section>
        <section className="lesson-section"><h2>C# 数学案例</h2><CodeViewer example={pickCode} /></section>
        <section className="lesson-section">
          <h2>现场调试与验收</h2>
          <ol className="process-list">
            <li><div><h3>坐标与标定核对</h3><p>检查 Base、工具 TCP、单位、角度正方向、模板原点和标定版本。用标定区域内的独立校验点分别移动 X、Y 和旋转，记录残差与重复性。</p></div></li>
            <li><div><h3>按节拍复现故障</h3><p>按成功帧 → 低分或漏匹配 → 旧帧 → 恢复的顺序验证。按请求号关联图像和结果，失败轮清坐标有效标志，禁止 PLC 或机器人复用上一轮位置。</p></div></li>
            <li><div><h3>确认工站运动限值</h3><p>此实验的 Base X 为 470–530 mm，Y 为 175–225 mm，偏航 ±45°，分数至少 0.75。现场按工艺和控制器设定实际安全区、Z 高度、接近和退出路径，核对姿态、权限和安全互锁。</p></div></li>
            <li><div><h3>按工艺验收与归档</h3><p>按现场授权流程在安全条件下低速空跑。按工艺公差验收偏差和重复性，记录版本、基准、样本与极限位测试。验证越界、超时、握手失败均不会触发运动。</p></div></li>
          </ol>
        </section>
        <section className="lesson-section"><h2>官方引用</h2><SourceList ids={['pose', 'rotation']} /></section>
      </article>
    </div>
  );
}
