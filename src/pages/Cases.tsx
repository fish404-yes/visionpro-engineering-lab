import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { CaseContext, type Report } from '../components/case-report';
import { PmAlignPractice } from '../components/PmAlignPractice';
import { InspectionStation, sampleDownload } from '../components/InspectionStation';
import { PickWorkbench } from '../components/PickWorkbench';
import { DualMarkPractice } from '../components/DualMarkPractice';
import { RotationPractice } from '../components/RotationPractice';
import { NinePointPractice } from '../components/NinePointPractice';
import { EyeInHandPractice } from '../components/EyeInHandPractice';
import { BondAlignmentPractice } from '../components/BondAlignmentPractice';
import { InspectionCycle } from '../components/InspectionCycle';
import { caseIds, drills, checkBlank, isCase, type CaseId } from '../content/cases';
import { lessonById } from '../content/catalog';
import { quickStarts } from '../content/quick-start';
import { recordCaseCheck, useProgress } from '../domain/progress-store';
import '../styles/cases.css';

const labs = {
  '05': <PmAlignPractice />, '06': <InspectionStation mode="fixture" />,
  '07': <InspectionStation mode="caliper" />, '08': <InspectionStation mode="calibration" />,
  '09': <PickWorkbench embedded />, '10': <DualMarkPractice />, '11': <RotationPractice />,
  '12': <NinePointPractice />, '13': <EyeInHandPractice />, '14': <BondAlignmentPractice />,
  '15': <InspectionCycle />,
};

const groups = [
  { title: '定位与测量', ids: caseIds.slice(0, 4), desc: '从一张灰度图开始，把匹配位姿交给 Fixture，再把卡尺边缘换算成毫米。' },
  { title: '抓取与标定', ids: caseIds.slice(4, 8), desc: '先找抓取点，再检查方向、旋转中心和独立点误差。' },
  { title: '手眼、贴合与循环', ids: caseIds.slice(8), desc: '辨认曝光时刻、配对周期和帧号，拦住不属于本轮的数据。' },
];
const labels = ['看结果', '造故障', '再验证', '写 C#'];
const keys = (id: CaseId) => labels.map((_, i) => id + '-' + (i + 1));

export default function Cases() {
  const { id } = useParams();
  const { progress: { caseChecks } } = useProgress();
  if (isCase(id)) return <Runner key={id} id={id} checks={caseChecks} />;
  const count = (key: CaseId) => keys(key).filter(k => caseChecks.includes(k)).length;
  const next = caseIds.find(key => count(key) < 4);
  return <div className="page case-page">
    <div className="case-line"><h1>2D 案例跟练</h1><span>{caseChecks.length} / {caseIds.length * 4} 项通过</span></div>
    <p>选一个现场问题。跑通一次，故意出错，验证拦截，最后亲手补一行 C#。</p>
    <Link className="button button-primary" to={'/cases/' + (next ?? '05')}>
      {next ? (caseChecks.length ? '继续案例 ' : '开始案例 ') + next : '从头复练'} <ArrowRight size={16}/></Link>
    {groups.map(group => <section className="case-group" key={group.title}>
      <h2>{group.title}</h2><p>{group.desc}</p>
      {group.ids.map(key => <Link className="case-row" key={key} to={'/cases/' + key}>
        <code>{key}</code><div><strong>{drills[key].title}</strong><small>{lessonById.get(key)?.title}</small></div>
        <span>{count(key)}/4</span>{count(key) === 4 ? <Check size={16}/> : <ArrowRight size={16}/>}
      </Link>)}
    </section>)}
  </div>;
}

function Runner({ id, checks }: { id: CaseId; checks: string[] }) {
  const task = drills[id];
  const ids = keys(id);
  const done = ids.map(k => checks.includes(k));
  const [step, select] = useState(() => Math.max(0, done.indexOf(false)));
  const [report, setReport] = useState<Report>();
  const [answer, edit] = useState('');
  const [attempt, setAttempt] = useState(false);
  const [passed, setPassed] = useState(false);
  const next = caseIds[caseIds.indexOf(id) + 1];
  const script = step === 3;
  const valid = script ? checkBlank(id, answer) : report?.flags[step];
  const lesson = '/lessons/' + id;
  const [prefix, suffix] = task.code.split('___');

  function change(i: number) {
    select(i);
    setAttempt(false);
    setPassed(false);
    window.scrollTo(0, 0);
  }
  function verify() {
    if (!valid) { setAttempt(true); return; }
    if (step === 2) report?.capture?.();
    recordCaseCheck(ids[step]);
    if (script) setPassed(true);
    else change(step + 1);
  }
  return <div className="page case-page">
    <nav className="case-line">
      <Link className="text-link" to="/cases"><ArrowLeft size={15}/> 全部案例</Link>
      <Link className="text-link" to={lesson + '?section=setup'}>VP 配置</Link>
      <Link className="text-link" to={lesson + '?section=code'}>C# 逐行讲解</Link>
      {id <= '08' && <a className="text-link" href={sampleDownload} download>下载练习图</a>}
    </nav>
    <h1><code>{id}</code> {task.title}</h1>
    <p>{quickStarts[id][1]}</p>
    <div className="case-tabs">{labels.map((label, i) =>
      <button key={label} aria-pressed={step === i} onClick={() => change(i)}>
        {done[i] ? '✓' : i + 1} {label}
      </button>)}</div>
    <section className="case-task">
      <strong>{script ? task.prompt : task.steps[step]}</strong>
      {script ? <form onSubmit={e => { e.preventDefault(); verify(); }}>
        <div className="case-code"><code>{prefix}</code><input autoComplete="off" autoCapitalize="off" spellCheck={false}
          aria-label="补全 C# 代码" value={answer} onChange={e => { edit(e.target.value); setAttempt(false); setPassed(false); }} /><code>{suffix}</code></div>
        <small>填空核对 · 区分大小写 · 浏览器不执行 C# 或 VisionPro SDK</small>
        <details><summary>查看参考答案</summary><code>{prefix}{task.answer}{suffix}</code><p>{task.explain}</p></details>
      </form> : <details key={step}><summary>为什么这样做{step > 0 && ' · 回看前面操作'}</summary><p>{task.why}</p>
        {step > 0 && <ol>{task.steps.slice(0, step).map(line => <li key={line}>{line}</li>)}</ol>}
      </details>}
    </section>
    <div className="case-result" data-ok={!!valid}>
      <div role="status">{script ? passed ? '填写正确。' + task.explain : attempt ? '请检查拼写、大小写或运算符，只填空缺部分。' : '填好后核对代码'
        : (valid ? '符合预期 · ' : attempt ? '尚未符合本步要求 · ' : '') + (report?.detail ?? '等待运行')}</div>
      {!passed && <button className="button button-small button-primary" onClick={verify}>{script ? '核对代码' : '核对本步'}</button>}
      {passed && (done.includes(false) ? <button className="button button-small" onClick={() => change(done.indexOf(false))}>补练未完成项</button>
        : <Link className="button button-small button-primary" to={next ? '/cases/' + next : '/cases'}>{next ? '下一案例 ' + next : '返回案例列表'}</Link>)}
    </div>
    {id >= '09' && id <= '14' && <p className="case-limit">仅模拟，无运动指令。{id === '14' ? 'Base 补偿限值为平移 15 mm、转角 ±15°。' :
      'Base 示例范围 X 470–530、Y 175–225 mm。' + (id <= '11' ? '偏航限值 ±45°。' : '')}异常时禁止使用候选值触发运动。</p>}
    <div hidden={script}><CaseContext.Provider value={setReport}>{labs[id]}</CaseContext.Provider></div>
    {script && <p>{task.why}</p>}
  </div>;
}
