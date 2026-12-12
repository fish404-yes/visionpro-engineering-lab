import { useRef, useState } from 'react';
import { transfer } from '../content/training-links';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Download, StepForward } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import csharp from 'highlight.js/lib/languages/csharp';
import { training, type ScriptTask } from '../content/training';
import { lessons } from '../content/lessons';
import { CodeViewer } from '../components/CodeViewer';
import { recordTraining, useProgress } from '../domain/progress-store';
import { nextStage, scriptNumbers, stages, studyPlan } from '../domain/training-track';
import { body, checkBody, quizOptions, startCode, tracesFor } from '../domain/training';
import '../styles/training.css';

hljs.registerLanguage('csharp', csharp);
const download = import.meta.env.BASE_URL + 'visionpro/csharp-training.zip';
const sections = [
  ['把分数变成可靠的输出', 0, 5],
  ['读工具，改参数，取本帧结果', 5, 11],
  ['循环检测与结果汇总', 11, 16],
] as const;

function LocalKit({ id = 'S01' }: { id?: string }) {
  return <details className="train-note">
    <summary>用 Visual Studio 自己改一次</summary>
    <p>解压练习包，打开 {id}/{id}.csproj。准备 .NET 10 SDK，在 Program.cs 找到 Inspect 方法，在 TODO 处打断点。先按 F5，再用 F10 看变量。也可进入 {id} 目录运行 <code>dotnet run</code>。</p>
    <p>先复现失败，只改判断或赋值，目标为 4/4。自己再加一帧。参考文件在 Answers/{id}.cs.txt，独立于学员工程。</p>
    <p>程序会打印 .result.json 的路径。全部通过后，从「学习记录」导入这个文件。只记录本地自测，不会上传代码。</p>
    <a className="text-link" href={download} download><Download size={15}/> 下载 16 个独立 C# 工程和四电芯汇总题</a>
  </details>;
}

export default function Training() {
  const { id } = useParams();
  const { progress: { trainingChecks: checks, trainingMistakes } } = useProgress();
  if (id && scriptNumbers.includes(id)) return <Practice key={id} id={id} task={training[id]} checks={checks}/>;
  const { count, next, review } = studyPlan(checks, trainingMistakes);
  const target = next ?? 'S01';
  return <div className="page training">
    <div className="train-row"><h1>C# 脚本训练室</h1><b>已完成 {count} / 16</b></div>
    <p>先找出一帧错误，再读变量、敲代码、改需求，最后独立判断一组新数据。</p>
    <div className="train-feature">
      <div><small>{review.length ? '先复练错题' : next ? '今天先练这一题' : '全部完成 · 可随时复习'}</small>
        <h2>{target} {training[target].name}</h2>
        <p>{training[target].scene}</p>
      </div>
      <Link className="button button-primary" to={'/scripts/' + target}>{next ? '进入练习' : '从头复练'} <ArrowRight size={16}/></Link>
    </div>
    <LocalKit id={target}/>
    <Link className="text-link" to="/lab/caliper">把 S04～S11 串起来 · 原生卡尺脚本实战 <ArrowRight size={16}/></Link>
    <details className="train-note">
      <summary>四周练习路线与自评 · 已导入 {checks.filter(k => k.startsWith('local-S')).length}/16 份本地结果</summary>
      <ol className="train-weeks">
        {sections.map(([title, start, end]) => <li key={title}>{title} · {scriptNumbers[start]}～{scriptNumbers[end - 1]}
          <small>网页完成 {scriptNumbers.slice(start, end).filter(k => nextStage(k, checks) === -1).length}/{end - start} 题</small></li>)}
        <li><Link className="text-link" to="/assembly">独立搭建与排故</Link> · {checks.filter(k => k.startsWith('flow-')).length}/3 个项目</li>
      </ol>
      <p>能说出输入输出 → 看懂每行 → 跟写 → 独立改需求 → 换一组数据独立实现。网页核对只能反映练习进度，最后两步建议在本地隐藏答案后自测。</p>
    </details>
    {review.length > 0 && <div className="train-row"><strong>待复练</strong>{review.map(key =>
      <Link className="text-link" key={key} to={'/scripts/' + key.slice(0, 3)}>{key.slice(0, 3)} · {stages[Number(key.at(-1))]}</Link>)}</div>}
    <p>每题有五个检查点。这里记录网页练习，下载后的本地运行和真实 VP 工程需分别验证。</p>
    {sections.map(([title, from, to]) => <section key={title} className="train-list">
      <h2>{title}</h2>
      {scriptNumbers.slice(from, to).map(key => {
        const done = stages.filter((_, i) => checks.includes(key + '-' + i)).length;
        return <Link key={key} to={'/scripts/' + key}><code>{key}</code>
          <div><strong>{training[key].name}</strong><small>{training[key].skill}{checks.includes('local-' + key) && ' · 已导入本地通过记录'}</small></div>
          <span>{done}/5</span>{done === 5 ? <Check size={16}/> : <ArrowRight size={16}/>}
        </Link>;
      })}
    </section>)}
    <section className="train-feature">
      <div><small>{checks.includes('local-Final') ? '已导入本地 10/10 记录' : '本地独立考核 · 10 组数据'}</small>
        <h2>Final · 四电芯胶高结果汇总</h2>
        <p>下载工程，打开 Final/Final.csproj，补全 Summarize。按编号整理四个高度值，排查漏件、旧帧、重复编号和无效高度。只练汇总逻辑，不计算整圈胶路。</p>
      </div>
      <a className="button" href={download} download>下载独立考核</a>
    </section>
    <Link className="text-link" to="/assembly">做一次完整流程搭建与排故 <ArrowRight size={16}/></Link>
  </div>;
}

function Listing({ task, fixed, active }: { task: ScriptTask; fixed: boolean; active?: number }) {
  const [copied, setCopied] = useState(false);
  const block = useRef<HTMLPreElement>(null);
  const source = body(task, fixed);
  return <div className="train-source">
    <div className="train-row"><span>Inspect · {fixed ? '修改后' : '原程序'}</span>
      <button onClick={async () => {
        try { await navigator.clipboard.writeText(source); setCopied(true); }
        catch { if (block.current) window.getSelection()?.selectAllChildren(block.current); }
      }}>{copied ? '已复制' : '复制方法体'}</button>
    </div>
    <pre ref={block}>{source.split('\n').map((line,i) => <span key={i} data-active={i === active}>
      <i>{i + 1}</i><code dangerouslySetInnerHTML={{ __html: hljs.highlight(line, { language: 'csharp' }).value }}/>{'\n'}
    </span>)}</pre>
  </div>;
}

function Trace({ task, id, fixed, initial }: { task: ScriptTask; id: string; fixed: boolean; initial: number }) {
  const [sample, select] = useState(initial);
  const [step, go] = useState(0);
  const rows = tracesFor(id)[fixed ? 'after' : 'before'];
  const { steps, output } = rows[sample];
  const entry = steps[step];
  const end = step === steps.length - 1;
  return <div>
    <div className="train-tabs">{task.samples.slice(0,3).map(([,,label], i) =>
      <button key={label} aria-pressed={sample === i} onClick={() => { select(i); go(0); }}>{label}</button>)}</div>
    <p className="train-args">输入 <code>{task.samples[sample][0]}</code></p>
    <div className="train-split">
      <Listing task={task} fixed={fixed} active={entry.line}/>
      <div className="train-watch" aria-live="polite">
        <small>第 {entry.line + 1} 行 · 记录 {step + 1} / {steps.length}</small>
        <strong>{entry.value}</strong><p>{task.lines[entry.line][1]}</p>
        {end && <b>本帧输出 {output}</b>}
      </div>
    </div>
    <div className="train-row controls">
      <button className="button button-small" disabled={!step} onClick={() => go(step - 1)}>上一步</button>
      <button className="button button-small" onClick={() => go(end ? 0 : step + 1)}><StepForward size={14}/>{end ? '重新回放' : '下一步'}</button>
      <button className="text-link" onClick={() => go(steps.length - 1)}>直接看输出</button>
    </div>
    {end && !fixed && <button className="button button-primary" onClick={() => recordTraining(id + '-1', true)}>已读完这帧</button>}
  </div>;
}

function Tests({ id, task, sample, choose, fixed }: {
  id: string; task: ScriptTask; sample?: number; choose?: (i: number) => void; fixed?: boolean;
}) {
  const run = tracesFor(id);
  return <div className="train-data">
    <div><span>工况与输入</span><span>原输出</span><span>{fixed ? '修改后' : '目标'}</span></div>
    {task.samples.slice(0,3).map(([input, expected, label],i) =>
      <button key={label} type="button" disabled={!choose} aria-pressed={i === sample} onClick={() => choose?.(i)}>
        <span>{label}<code>{input}</code></span>
        <span className={run.before[i].output !== expected ? 'train-bad' : ''}>{run.before[i].output}</span>
        <span>{fixed ? run.after[i].output : expected}</span>
      </button>)}
  </div>;
}

function Edit({ task, id, fixed }: { task: ScriptTask; id: string; fixed: boolean }) {
  const starter = fixed ? body(task, false) : startCode(task);
  const [text, edit] = useState(starter);
  const [message, show] = useState('');
  const [hint, reveal] = useState(false);
  const [ok, pass] = useState(false);
  function update(value: string) { edit(value); show(''); pass(false); }
  function check() {
    const error = checkBody(task, fixed, text);
    recordTraining(id + (fixed ? '-3' : '-2'), !error);
    show(error || (fixed ? '写法与目标一致。对比下表的三个样例。' : '原逻辑已复现。下一步亲手修正它。'));
    pass(!error);
  }
  return <>
    <h2>{fixed ? task.change : '看着原程序，把两处注释替换成完整语句。'}</h2>
    <p>只写方法体，每行对应示例一行。网页按指定写法核对，接受缩进和行首注释。其他等价写法可下载工程编译。</p>
    <div className="train-split">
      <div><textarea aria-label="C# 方法体" value={text} spellCheck={false} autoCapitalize="off"
        onChange={e => update(e.target.value)} rows={Math.max(7, task.lines.length + 3)}/>
        <div className="train-row controls"><button className="button button-primary" onClick={check}>核对写法</button>
          <button className="text-link" onClick={() => update(starter)}>还原起始代码</button>
        </div>
      </div>
      {fixed && !hint ? <div className="train-watch"><strong>先试着独立改一次</strong>
        <details><summary>给我一个提示</summary><p>{task.tip}</p></details>
        <button className="text-link" onClick={() => reveal(true)}>展开参考答案</button></div>
        : <Listing task={task} fixed={fixed}/>}
    </div>
    <p role="status" className={ok ? 'train-ok' : 'train-bad'}>{message}</p>
    {ok && fixed && <><Tests id={id} task={task} fixed/><details><summary>单步看修改后的结果</summary><Trace id={id} task={task} initial={1} fixed/></details></>}
  </>;
}

function Practice({ id, task, checks }: { id: string; task: ScriptTask; checks: string[] }) {
  const [step, setStep] = useState(() => Math.max(0, nextStage(id, checks)));
  const [sample, pick] = useState(1);
  const [guess, setGuess] = useState('');
  const [observation, setObservation] = useState('');
  const key = id + '-' + step;
  const passed = checks.includes(key);
  const answer = task.samples[3][1];
  const next = scriptNumbers[scriptNumbers.indexOf(id) + 1];
  const pending = nextStage(id, checks);
  const lesson = lessons[task.lesson];
  const [needle, tip] = transfer[id];
  const excerpt = lesson.snippet.lines.find(([code]) => code.includes(needle));
  function go(i: number) {
    setStep(i);
    window.scrollTo(0, 0);
  }
  function choose(i: number) {
    pick(i);
    const different = tracesFor(id).before[i].output !== task.samples[i][1];
    setObservation(different ? '找对了。单步查看这帧是怎样算出来的。' : '这帧输出符合要求，再比较其他行。');
    recordTraining(key, different);
  }
  return <div className="page training">
    <nav className="train-row"><Link className="text-link" to="/scripts"><ArrowLeft size={16}/> 全部脚本</Link>
      <Link className="text-link" to={'/lessons/' + task.lesson + '?section=code'}>第 {task.lesson} 课脚本</Link>
      <a className="text-link" href={download} download><Download size={15}/> 下载工程</a>
    </nav>
    <h1><code>{id}</code> {task.name}</h1>
    <p>{task.skill} · 纯 C# 教学样例，逐行数据由 .NET 10 工程预先录制。浏览器不执行输入或调用 VP。</p>
    <div className="train-tabs" role="group" aria-label="练习步骤">{stages.map((label,i) =>
      <button key={label} aria-pressed={step === i} onClick={() => go(i)}>{checks.includes(id + '-' + i) ? '✓' : i + 1} {label}</button>)}</div>
    <section className="train-panel">
      <p className="train-args">方法输入 <code>{task.parameters}</code></p>
      {step === 0 && <>
        <h2>{task.scene}</h2>
        <p>点击一行原输出与目标不同的数据。</p>
        <Tests id={id} task={task} choose={choose} sample={observation ? sample : undefined}/>
        <p role="status">{observation}</p>
      </>}
      {step === 1 && <>
        <h2>跟着高亮行，看本帧变量怎样变化</h2>
        <p>每一步对应一处记录点。提前返回时后面的语句不会出现，循环体可能多次出现。</p>
        <Trace task={task} id={id} fixed={false} initial={sample}/>
      </>}
      {(step === 2 || step === 3) && <Edit task={task} id={id} key={step} fixed={step === 3}/>}
      {step === 4 && <>
        <h2>换一组输入，修改后的程序会输出什么？</h2>
        <p>{task.change}</p>
        <p className="train-args">{task.samples[3][2]} <code>{task.samples[3][0]}</code></p>
        <div className="train-row controls">{quizOptions(id).map(option =>
          <button key={option} className="button" aria-pressed={guess === option} onClick={() => {
            setGuess(option);
            recordTraining(key, option === answer);
          }}>{option}</button>)}</div>
        {guess && <div role="status"><b className={guess === answer ? 'train-ok' : 'train-bad'}>{guess === answer ? '预测正确。' : '再试一次。'}</b>{task.tip}
          {guess === answer && <p>第 4 组输出为 <code>{answer}</code>。本地运行目标为 4/4。</p>}
        </div>}
      </>}
      {passed && <div className="train-row train-next"><span><Check size={16}/> 此步已通过</span>
        {step < 4 || pending >= 0 ? <button className="button button-primary" onClick={() => go(step < 4 ? step + 1 : pending)}>
          {step < 4 ? '继续 · ' + stages[step + 1] : '补练 · ' + stages[pending]} <ArrowRight size={16}/></button>
          : <Link className="button button-primary" to={next ? '/scripts/' + next : '/assembly'}>{next ? '下一题 ' + next : '进入工程训练'}</Link>}
      </div>}
    </section>
    {excerpt && <aside className="train-note">
      <small>对应第 {task.lesson} 课 · 工程代码节选，需结合完整上下文</small>
      <code className="train-excerpt">{excerpt[0].trim()}</code>
      <p>{tip}</p>
    </aside>}
    <LocalKit id={id}/>
    {id >= 'S04' && id <= 'S11' && <Link className="text-link" to="/lab/caliper">在原生卡尺脚本里练一遍 <ArrowRight size={16}/></Link>}
    <details className="train-note"><summary>迁移到 VP · 拆解第 {task.lesson} 课的工程脚本</summary>
      <p>对照数据来源、代码和输出。以下沿用原课的验证说明。公司封装层的入口和端子需依据实际工程确认。</p>
      <Link className="text-link" to={'/lessons/' + task.lesson + '?section=setup'}>查看工具配置与原始资料</Link>
      <CodeViewer example={lesson.snippet}/>
      {lesson.extraSnippets?.map(snippet => <CodeViewer key={snippet.title} example={snippet}/>)}
    </details>
  </div>;
}
