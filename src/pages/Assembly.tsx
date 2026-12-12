import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Check, Plus, X } from 'lucide-react';
import { GrayCanvas } from '../components/GrayCanvas';
import { flows } from '../domain/training-track';
import { inspectSetup, plans, trial, type Project } from '../domain/assembly';
import { recordTraining, useProgress } from '../domain/progress-store';
import '../styles/training.css';

const mapping = [
  ['模块组合', 'ToolBlock', '01'], ['模板匹配', 'PMAlign', '05'], ['位置修正', 'Fixture', '06'],
  ['卡尺与几何查找', 'Caliper / FindLine / FindCircle', '07'], ['坐标转换', 'GetTransform', '08'],
  ['多点标定', 'CalibNPointToNPoint', '12'], ['流程脚本', 'ToolBlock 高级脚本', '02'],
];

export default function Assembly() {
  const { id } = useParams();
  const project = flows.find(item => id === item) ?? 'measure';
  const { progress: { trainingChecks } } = useProgress();
  return <div className="page training">
    <h1>流程搭建与排故</h1>
    <p>从空流程开始，或载入一条接错的流程。按输入、处理、输出检查每个步骤。浏览器模拟，使用预设定位数据，无设备连接。</p>
    <details className="train-note">
      <summary>用 VM 经验找 VP 工具 · 点击查看 QuickBuild 配置</summary>
      <p>按功能对照，具体接口和参数以原课资料为准。</p>
      {mapping.map(([vm,vp,lesson]) => <Link className="train-map" key={vm} to={'/lessons/' + lesson + '?section=setup'}>{vm} → {vp}</Link>)}
    </details>
    <nav className="train-projects">{flows.map(key => <Link key={key} aria-current={key === project ? 'page' : undefined} to={'/assembly/' + key}>
      {trainingChecks.includes('flow-' + key) && <Check size={14}/>}{plans[key].title}</Link>)}</nav>
    <Builder project={project} key={project}/>
  </div>;
}

function Builder({ project }: { project: Project }) {
  const plan = plans[project];
  const [order, setOrder] = useState<string[]>([]);
  const [port, setPort] = useState(-1);
  const [sample, setSample] = useState(0);
  const [step, setStep] = useState(0);
  const [passed, setPassed] = useState<number[]>([]);
  const [message, notify] = useState('');
  const test = useMemo(() => trial(project, sample), [project, sample]);
  const tools = plan.nodes.map(([tool]) => tool);
  const ended = step === test.log.length;
  const shown = step >= (project === 'marks' ? 3 : 4);
  const credit = 'flow-' + project;

  function reset(next: string[], portIndex = port) {
    setOrder(next);
    setPort(portIndex);
    setStep(0);
    setPassed([]);
    notify('');
  }
  function move(i: number, delta: number) {
    const next = order.slice();
    next.splice(i + delta, 0, ...next.splice(i, 1));
    reset(next);
  }
  function run(all: boolean) {
    const fault = inspectSetup(project, order, port);
    if (fault) {
      recordTraining(credit, false);
      notify(port < 0 && order.join() === tools.join() ? '先选择数据来源。' : fault);
      return;
    }
    notify('');
    const target = all ? test.log.length : ended ? 1 : step + 1;
    setStep(target);
    if (target === test.log.length && test.status === plan.expected[sample] && !passed.includes(sample)) {
      const next = [...passed, sample];
      setPassed(next);
      if (next.length === plan.samples.length) recordTraining(credit, true);
    }
  }

  return <>
    <p>{plan.task}</p>
    <div className="train-row">
      <button className="button button-small" onClick={() => reset([], -1)}>清空流程</button>
      <button className="button button-small" onClick={() => reset(tools, 1 - plan.correct)}>载入故障流程</button>
      <Link className="text-link" to={'/cases/' + plan.lesson}>回到 2D 案例</Link>
      <Link className="text-link" to={'/scripts/' + plan.script}>练脚本 {plan.script}</Link>
    </div>
    <div className="train-split flow-build">
      <section className="train-panel">
        <h2>1 排列工具</h2>
        <div className="train-row controls">{tools.slice().sort().map(tool => <button className="button button-small"
          key={tool} disabled={order.includes(tool)} onClick={() => reset([...order, tool])}><Plus size={14}/>{tool}</button>)}</div>
        {!order.length && <p>先添加输入图像，再按处理顺序添加工具。</p>}
        {order.map((tool,i) => <div key={tool} className="flow-node"><code>{i + 1}</code>
          <span>{tool}</span>
          <button aria-label={'上移' + tool} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={15}/></button>
          <button aria-label={'下移' + tool} disabled={i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15}/></button>
          <button aria-label={'删除' + tool} onClick={() => reset(order.filter(x => x !== tool))}><X size={15}/></button>
        </div>)}
        <label className="train-port">{plan.port}
          <select value={port} onChange={e => reset(order, Number(e.target.value))}>
            <option value={-1}>选择数据来源</option>
            {plan.options.map((option,i) => <option key={option} value={i}>{option}</option>)}
          </select>
        </label>
        <details><summary>对照工具用途</summary>{plan.nodes.map(([name,tip]) => <p key={name}><b>{name}</b> {tip}</p>)}</details>
      </section>
      <section className="train-panel">
        <h2>2 选工况，逐步验收</h2>
        <div className="train-tabs">{plan.samples.map((title, i) => <button key={title} aria-pressed={sample === i} onClick={() => {
          setSample(i);
          setStep(0);
          notify('');
        }}>{passed.includes(i) && '✓ '}{title}</button>)}</div>
        <div className="gray-image flow-image">
          {test.pixels && <GrayCanvas pixels={test.pixels}/>}
          <svg viewBox={test.pixels ? '0 0 520 296' : '0 0 640 480'} role="img" aria-label="模拟工件与测量位置">
            {!test.pixels && test.points.map((p,i) => <g key={i}>
              <circle cx={p.x} cy={p.y} r={10} fill="#f5f7fa"/>
              <text x={p.x} y={p.y - 22} textAnchor="middle" fill="white" fontSize={24}>{i ? 'B' : 'A'}</text>
            </g>)}
            {shown && test.points.map((p,i) => <circle key={i} cx={p.x} cy={p.y} r={test.pixels ? 9 : 17} stroke="#16e2ca" strokeWidth={2} fill="none"/>)}
          </svg>
        </div>
        <p>目标 {plan.expected[sample]} · OK 合格，NG 超差，BLOCK 拦截</p>
        <div className="train-row controls">
          <button className="button" onClick={() => run(false)}>{ended ? '从头单步' : '单步运行'}</button>
          <button className="button button-primary" onClick={() => run(true)}>运行本帧</button>
          <b>{passed.length}/4</b>
        </div>
        <div role="status">
          {message && <p className="train-bad">{message}</p>}
          {step > 0 && <ol>{test.log.slice(0,step).map(line => <li key={line}>{line}</li>)}</ol>}
          {ended && <p><b>{test.status} {test.result}</b></p>}
          {passed.length === 4 && <strong className="train-ok">本项目四组验收通过</strong>}
        </div>
      </section>
    </div>
    <p>修改接线或顺序后重新验收四组工况。已获得的项目通过记录保留。</p>
  </>;
}
