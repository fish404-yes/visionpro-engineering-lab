import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Lightbulb, RotateCcw } from 'lucide-react';
import { guideIds, guideStages, guideUrl, quickStarts, scriptIds, scriptTasks, type GuideId } from '../content/quick-start';
import { evaluateFixture, productRoi } from '../domain/fixture-practice';
import { challengePoses, checkRepair, insideView, motionAt, readCenter, target, type RepairRecipe } from '../domain/fixture-guide';
import { recordGuideCheck, useProgress } from '../domain/progress-store';
import { GuideDrawing } from './GuideDrawing';
import { FixtureSetup } from './FixtureSetup';
import { ScriptPractice } from './ScriptPractice';
import '../styles/fixture-guide.css';

function Observe() {
  const [percent, setPercent] = useState(0);
  const { pose, hole, fixedCoversHole } = evaluateFixture(motionAt(percent), true);
  function move(next: number) {
    setPercent(next);
    if (next === 100) recordGuideCheck('observe');
  }

  return (
    <div className="guide-pair">
      <figure className="guide-scene">
        <GuideDrawing pose={pose} />
        <figcaption><span>固定像素框</span><span>随动产品框</span></figcaption>
      </figure>
      <div>
        <h3>{quickStarts['06'][0]}</h3>
        <p>盯住右侧小孔。拖到最右边，看看哪一个框还包着它。</p>
        <div className="guide-motion">
          <button type="button" aria-pressed={percent === 0} onClick={() => move(0)}>回示教位</button>
          <input type="range" min={0} max={100} value={percent} aria-label="移动并旋转工件"
            onChange={(event) => move(event.currentTarget.valueAsNumber)} />
          <button type="button" aria-pressed={percent === 100} onClick={() => move(100)}>移动到 30°</button>
        </div>
        <dl className="guide-coordinates">
          <div><dt>孔心在图像里</dt><dd>{hole.x.toFixed(2)}, {hole.y.toFixed(2)} px</dd></div>
          <div><dt>孔心在工件上</dt><dd>{productRoi.x}, {productRoi.y}</dd></div>
        </dl>
        <div className={'guide-message ' + (fixedCoversHole ? '' : 'ok')} aria-live="polite">
          {fixedCoversHole ? (percent === 0 ? '示教时两框重合。点击「移动到 30°」试试。' : '孔心还在旧框里，继续移动。') :
            '孔心移出了固定框。Fixture 把坐标尺放到工件上，框按 (32, 14) 找孔，就能一直跟着它。'}
        </div>
        <p className="guide-small">这组样图按像素尺度演示，向右为 X 正向，向下为 Y 正向。图上的旋转角度用度，代码里的角度用弧度。</p>
      </div>
    </div>
  );
}

const initialRecipe: RepairRecipe = { space: '#', x: '287', y: '160', onMiss: '' };
const tips = [
  '先看孔心在两张图里是否相同。一个固定像素点能同时对准它们吗？',
  '检测框要跟随工件，空间就选 Product。此时 X 和 Y 应填写相对工件原点的数值。',
  '试试 Product、X = 50、Y = 20。定位失败时本轮没有可用位姿，需要清空结果并停止检测。',
];

function Repair() {
  const [recipe, setRecipe] = useState(initialRecipe);
  const [index, setIndex] = useState(1);
  const [report, setReport] = useState<ReturnType<typeof checkRepair> | null>(null);
  const [level, setLevel] = useState(0);
  const pose = challengePoses[index];
  const center = readCenter(recipe, pose);
  function update(change: Partial<RepairRecipe>) {
    setRecipe({ ...recipe, ...change });
    setReport(null);
  }
  function test() {
    const result = checkRepair(recipe);
    setReport(result);
    if (result.passed) recordGuideCheck('repair');
  }

  return (
    <div className="guide-pair">
      <div>
        <h3>换了产品，旧检测框偏了</h3>
        <p>新孔心在工件原点右侧 50、下方 20。修好配方，让绿框中心在两张图上都对准右孔，并处理一次漏检。</p>
        <div className="guide-actions repair-views">
          {challengePoses.map(({ angle }, i) => <button key={angle} type="button" className="button button-small"
            onClick={() => setIndex(i)} aria-pressed={i === index}>{i ? '换件后 45°' : '示教时 0°'}</button>)}
        </div>
        <figure className="guide-scene">
          <GuideDrawing pose={pose} target={target} window={center} angle={recipe.space === '#' ? 0 : pose.angle} />
          <figcaption>{insideView(center) ? '黄点是目标孔心，绿框是当前配方。' : '当前框中心在视野外或坐标不完整。'}</figcaption>
        </figure>
      </div>
      <div className="repair-fields">
        <label>检测框绑定空间
          <select value={recipe.space} onChange={(event) => update({ space: event.target.value })}>
            <option value="#"># · 图像像素</option>
            <option value="Product">Product · 产品坐标</option>
          </select>
        </label>
        <div className="repair-xy">
          <label>中心 X<input type="number" step="any" value={recipe.x} onChange={(event) => update({ x: event.target.value })} /></label>
          <label>中心 Y<input type="number" step="any" value={recipe.y} onChange={(event) => update({ y: event.target.value })} /></label>
        </div>
        <label>第三帧没有定位结果
          <select value={recipe.onMiss} onChange={(event) => update({ onMiss: event.target.value })}>
            <option value="">选择处理方式</option>
            <option value="reuse">沿用上一帧的位置</option>
            <option value="stop">清空本轮输出，跳过卡尺</option>
            <option value="zero">把原点当成有效结果</option>
          </select>
        </label>
        <div className="guide-actions">
          <button type="button" className="button button-small button-primary" onClick={test}>验证三帧</button>
          <button className="text-link" type="button" disabled={level === tips.length} onClick={() => setLevel(level + 1)}>
            <Lightbulb size={15} />提示 {level}/3
          </button>
          <button className="text-link" type="button" onClick={() => { update(initialRecipe); setLevel(0); setIndex(1); }}>
            <RotateCcw size={14} />重来
          </button>
        </div>
        {level > 0 && <p className="guide-help">{tips[level - 1]}</p>}
        {report && <div className={'guide-message ' + (report.passed ? 'ok' : 'warn')} aria-live="polite">
          <b>{report.passed ? '三帧验证通过' : '再检查一次配方'}</b>
          <p>两帧中心偏差依次为 {report.positions.map((value) => value === null ? '缺值' : value.toFixed(3) + ' px').join('、')}。</p>
          {!report.aligned && <p>目标是两次都准确对准孔心。检查区域的空间和局部中心。</p>}
          <p>{report.blocked ? '漏检帧已拦截。' : '漏检帧应清空结果并停止后续检测。'}</p>
        </div>}
        <Link className="text-link" to="/lessons/06?bench=1">继续排查旧帧与位姿方向 <ArrowRight size={14} /></Link>
      </div>
    </div>
  );
}

export function FixtureGuide({ step }: { step: GuideId }) {
  const { progress } = useProgress();
  const done = progress.guideChecks;
  const index = guideIds.indexOf(step);
  const previous = guideIds[index - 1];
  const next = guideIds[index + 1] ?? guideIds.find((id) => !done.includes(id));
  const script = scriptIds.find((id) => step === id);
  const nextScript = scriptIds.find((id) => id === next);
  const nextName = nextScript ? nextScript === 'score' ? '写第一行 C#' : scriptTasks[nextScript].label :
    guideStages.find((stage) => stage.tasks.includes(next))?.label;
  return (
    <section className="fixture-guide" id="guide" tabIndex={-1} aria-label="VP 快速上手">
      <nav className="guide-tabs" aria-label="跟练步骤">
        {guideStages.map(({ label, tasks }, i) => {
          const active = tasks.includes(step);
          const link = active ? step : tasks.find((id) => !done.includes(id)) ?? tasks[0];
          const complete = tasks.every((id) => done.includes(id));
          return <Link to={guideUrl(link)} key={label} aria-current={active ? 'step' : undefined}>
            {complete ? <Check size={16} aria-label="已通过" /> : <span>0{i + 1}</span>}
            {label}
          </Link>;
        })}
      </nav>
      <div className="guide-body">
        {step === 'observe' && <Observe />}
        {step === 'wire' && <FixtureSetup />}
        {script && <ScriptPractice id={script} />}
        {step === 'repair' && <Repair />}
      </div>
      <footer>
        <span>浏览器跟练 · 已通过 {done.length}/{guideIds.length} 项</span>
        <div className="guide-actions">
          {previous && <Link className="text-link" to={guideUrl(previous)}><ArrowLeft size={14} />上一步</Link>}
          {next ? <Link className="button button-small" to={guideUrl(next)}>
            {step === 'repair' ? '补练' : '下一步'} · {nextName}<ArrowRight size={14} />
          </Link> : <Link className="button button-small button-primary" to="/lessons/06?section=quiz">完成跟练，去测验 <ArrowRight size={14} /></Link>}
        </div>
      </footer>
    </section>
  );
}
