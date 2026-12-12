import { useMemo, useState } from 'react';
import { ArrowRight, Check, Download, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CodeViewer } from '../components/CodeViewer';
import { GrayCanvas } from '../components/GrayCanvas';
import { SourceList } from '../components/SourceList';
import { acceptCaliper } from '../content/caliper-result-code';
import { matchRepair, nativeBlock, nativeKeys, nativeSteps, ports, repairs, wiring } from '../content/native-toolblock';
import { benchCases, decisions, grayStrip, roi, runBench, sampleIds, samples, scanStrip, type Sample } from '../domain/native-caliper';
import { recordTraining, useProgress } from '../domain/progress-store';
import '../styles/training.css';
import '../styles/native-caliper.css';

const archive = import.meta.env.BASE_URL + 'visionpro/native-caliper.zip';
const sections = [nativeKeys.slice(0, 1), nativeKeys.slice(1, 2), nativeKeys.filter(k => k.startsWith('vp-edit-')), nativeKeys.filter(k => k.startsWith('vp-case-'))];

function Signal({ sample, threshold }: { sample: Sample; threshold: number }) {
  const pixels = useMemo(() => grayStrip(sample), [sample]);
  const scan = useMemo(() => scanStrip(pixels, threshold), [pixels, threshold]);
  const path = scan.profile.map((v,i) => (i ? 'L' : 'M') + (roi.x + i) + ',' + (392 - v * 0.34)).join(' ');
  return <figure className="vp-signal">
    <div className="gray-image">
      <GrayCanvas pixels={pixels}/>
      <svg viewBox="0 0 520 296" role="img" aria-label="灰度样件，青色矩形内从左向右扫描">
        <rect {...roi} stroke="#65dffd" strokeWidth="2" fill="#11c6f51a"/>
        <path d="M80 148 H440 l-10 -6 M440 148 l-10 6" fill="none" stroke="#65dffd" strokeWidth="1.5"/>
        <text x="80" y="105" fill="#a1eeff">ROI →</text>
        {scan.edges.map(e => <g key={e.x} fill={e.kept ? '#70ffb1' : '#ffda83'}>
          <path d={'M' + e.x + ' 116v65'} stroke="currentColor" color={e.kept ? '#70ffb1' : '#ffda83'} strokeWidth="3" strokeDasharray={e.kept ? undefined : '5 4'}/>
          <text x={e.x} y="207" textAnchor="middle">Δ{e.contrast}</text>
        </g>)}
      </svg>
    </div>
    <svg viewBox="0 296 520 120" role="img" aria-label="沿扫描方向投影的平均灰度曲线">
      <path d="M80 305 V392 H440" stroke="#698098" strokeWidth="1.5" fill="none"/>
      <g fill="#b2c5dc"><text x="30" y="318">255</text><text x="51" y="396">0</text><text x="450" y="396">px</text></g>
      <path d={path} stroke="#77dbff" strokeWidth="2.5" fill="none"/>
      {scan.edges.map(e => <text key={e.x} x={e.x} y="411" textAnchor="middle" fill="#daeaff">{e.x}</text>)}
    </svg>
    <figcaption>绿实线为入选边，黄虚线为被过滤的边。下图是 ROI 内逐列平均灰度。</figcaption>
  </figure>;
}

function Tune({ next }: { next: () => void }) {
  const [sample, choose] = useState<Sample>('weak');
  const [threshold, setThreshold] = useState(60);
  const [feedback, setFeedback] = useState('');
  const gray = useMemo(() => grayStrip(sample), [sample]);
  const scan = scanStrip(gray, threshold);
  const correct = sample === 'weak' && scan.candidates.length === 1 && scan.candidates[0].x === 318;
  function verify() {
    if (sample !== 'weak') { setFeedback('换回「弱边与干扰」进行核对。'); return; }
    recordTraining('vp-contrast', correct);
    setFeedback(correct ? '通过。20 ≤ 阈值 < 48 都可以。后续验收统一使用 30。'
      : scan.candidates.length ? '两条都入选。提高阈值，先排除 Δ20。' : '目标也被过滤了。阈值降到 48 以下再试。');
  }
  return <>
    <h2>换了低对比度工件，卡尺为什么找不到边？</h2>
    <p>在「弱边与干扰」里，只保留 X = 318 px 的目标边，排除左侧干扰。像在 VM 里调卡尺一样，先看灰度变化，再动阈值。</p>
    <div className="train-split">
      <Signal sample={sample} threshold={threshold}/>
      <div>
        <div className="vp-options">{sampleIds.map(key => <button key={key} className="button button-small" aria-pressed={key === sample}
          onClick={() => { choose(key); setFeedback(''); }}>{samples[key].label}</button>)}</div>
        <div className="vp-slider">
          <label htmlFor="contrast">MinContrast <b>{threshold}</b></label>
          <input id="contrast" type="range" min="0" max="160" value={threshold}
            onChange={e => { setThreshold(e.target.valueAsNumber); setFeedback(''); }}/>
          <small>单边 · 暗到亮 · 对比度必须严格大于阈值</small>
        </div>
        <div className="train-watch" aria-live="polite">
          <small>模拟候选数 {scan.candidates.length}</small>
          <strong>{scan.candidates.length === 1 ? 'EdgeX = ' + scan.candidates[0].x + ' px' : scan.candidates.length ? '多条候选，拒绝取第一条' : '本帧无候选'}</strong>
        </div>
        <div className="train-row controls"><button className="button button-primary" onClick={verify}>核对阈值</button>
          <button className="text-link" onClick={() => { choose('weak'); setThreshold(60); setFeedback(''); }}><RotateCcw size={14}/> 恢复故障</button></div>
        <p role="status">{feedback}</p>
        {feedback && correct && <button className="text-link" onClick={next}>下一步 · 配端子 <ArrowRight size={15}/></button>}
      </div>
    </div>
    <details><summary>为什么设为 48 还找不到？</summary>
      <p>两处阶跃分别是 76 − 56 = 20 和 124 − 76 = 48。相等时仍会被过滤。这里只对理想阶跃做相邻列差分，实际卡尺还受滤波、极性和评分影响。阈值 30 是练习配方。</p>
    </details>
  </>;
}

function Wiring({ next }: { next: () => void }) {
  const [selected, setSelected] = useState(() => wiring.map(item => 1 - item.answer));
  const [checked, show] = useState(false);
  const wrong = wiring.filter((item,i) => item.answer !== selected[i]);
  return <>
    <h2>接手一份旧配方，修正五处配置</h2>
    <p>在独立的 ToolBlock 副本中添加一个 CogCaliperTool。原脚本按实例名 CogCaliperTool1 查找。用下方端子表核对旧配方。</p>
    <div className="train-split">
      <div>
        {wiring.map((item,i) => <div key={item.label}>
          <label className="train-port">{item.label}
            <select value={selected[i]} onChange={e => {
              setSelected(selected.map((v,j) => j === i ? Number(e.target.value) : v));
              show(false);
            }}>
              {item.options.map((option,n) => <option key={option} value={n}>{option}</option>)}
            </select>
          </label>
          {checked && selected[i] !== item.answer && <small className="train-bad">{item.hint}</small>}
        </div>)}
        <button className="button button-primary" onClick={() => { show(true); recordTraining('vp-wiring', !wrong.length); }}>检查配置</button>
        {checked && <p role="status">{wrong.length ? '还有 ' + wrong.length + ' 项需修改。' : '配置通过。脚本拥有参数写入权，图像和采集号由上游绑定。'}</p>}
        {checked && !wrong.length && <button className="text-link" onClick={next}>下一步 · 改脚本 <ArrowRight size={15}/></button>}
      </div>
      <div className="vp-ports">
        {ports.map(([direction,name,type,note]) => <div key={name}>
          <small>{direction}</small><code>{name}</code><b>{type}</b><span>{note}</span>
        </div>)}
      </div>
    </div>
  </>;
}

function Fixes({ done, next }: { done: boolean[]; next: () => void }) {
  const [index, pick] = useState(Math.max(0,done.indexOf(false)));
  const [drafts, update] = useState(() => repairs.map(x => x.starter));
  const [checked, show] = useState(false);
  const fix = repairs[index];
  const ok = matchRepair(index, drafts[index]);
  const lineNumbers = [fix.first + 1, fix.first + fix.lines.length];
  function change(i: number) { pick(i); show(false); }
  function edit(code: string) { update(drafts.map((s,i) => i === index ? code : s)); show(false); }
  return <>
    <h2>只改当前这几行，其他代码保持原样</h2>
    <p>按原生脚本的指定写法核对，允许空格和换行变化。网页不执行输入。对照完整代码时可按行号查找。</p>
    <div className="vp-options">{repairs.map((f,i) => <button key={f.name} className="button button-small" aria-pressed={index === i}
      onClick={() => change(i)}>{done[i] ? '✓' : i+1} {f.name}</button>)}</div>
    <div className="train-split">
      <div>
        <small>第 {lineNumbers[0]}{lineNumbers[1] !== lineNumbers[0] && '～' + lineNumbers[1]} 行 · {fix.name}</small>
        <h3>{fix.goal}</h3>
        <textarea aria-label="修改原生脚本" spellCheck={false} autoCapitalize="off" value={drafts[index]} onChange={e => edit(e.target.value)} />
        <div className="train-row controls">
          <button className="button button-primary" onClick={() => { show(true); recordTraining('vp-edit-' + index, ok); }}>检查改动</button>
          <button className="text-link" onClick={() => edit(fix.starter)}>恢复原题</button>
        </div>
        {checked && <p role="status" className={ok ? 'train-ok' : 'train-bad'}>{ok ? '通过。' + fix.lines.map(row => row[1]).join('') : fix.hint}</p>}
        {checked && ok && <button className="text-link" onClick={() => done.includes(false) ? change(done.indexOf(false)) : next()}>
          {done.includes(false) ? '下一处修改' : '去验收'} <ArrowRight size={15}/></button>}
      </div>
      <div className="train-watch" key={index}>
        <small>上一行</small><code>{nativeBlock.lines[fix.first - 1][0].trim()}</code>
        <small>下一行</small><code>{nativeBlock.lines[fix.first + fix.lines.length][0].trim()}</code>
        <details><summary>提示</summary>{fix.hint}</details>
        <details><summary>参考写法与逐行解释</summary>
          {fix.lines.map(([line,note]) => <div key={line}><code>{line.trim()}</code><p>{note}</p></div>)}
        </details>
        <Link className="text-link" to={'/scripts/' + fix.lesson}>回到 {fix.lesson} 练纯 C#</Link>
      </div>
    </div>
  </>;
}

function Verify({ done }: { done: boolean[] }) {
  const [index, pick] = useState(Math.max(0, done.indexOf(false)));
  const [previous, save] = useState(() => runBench(0, 101, null));
  const [choice, select] = useState('');
  const [submitted, show] = useState(false);
  const run = submitted ? previous : runBench(index, previous.waiting + 1, previous.cache);
  function change(i: number) { pick(i); select(''); show(false); }
  function submit() {
    save(run);
    show(true);
    recordTraining('vp-case-' + index, choice === run.decision);
  }
  return <>
    <h2>先判断本帧能走到哪里，再看输出</h2>
    <p>按修正后的参考脚本模拟，阈值固定为 30。已预跑正常帧 #101。试试先选工具禁用，留意工具结果槽和本轮输出的区别。</p>
    <div className="vp-options">{benchCases.map((c,i) =>
      <button className="button button-small" key={c.title} aria-pressed={index === i} onClick={() => change(i)}>
        {done[i] && '✓ '}{c.title}
      </button>)}</div>
    <div className="train-split">
      <div>
        <Signal sample={run.sample} threshold={30}/>
        <p>图像仅说明输入。若未执行或未验收，图上的模拟边缘不能作为输出。</p>
      </div>
      <div>
        <div className="vp-ids">
          <span>请求 <b>#{run.request}</b></span><span>采集 <b>#{run.captured}</b></span><span>等待 <b>#{run.waiting}</b></span>
        </div>
        <label className="train-port">预计结果
          <select disabled={submitted} value={choice} onChange={e => select(e.target.value)}>
            <option value="">选择本轮停在哪一步</option>
            {decisions.map(d => <option key={d}>{d}</option>)}
          </select>
        </label>
        {!submitted && <button className="button button-primary" disabled={!choice} onClick={submit}>运行并核对</button>}
        {submitted && <div className="vp-receipt" role="status">
          <strong className={choice === run.decision ? 'train-ok' : 'train-bad'}>{choice === run.decision ? '判断正确' : '再试一次'} · {run.decision}</strong>
          <p><code>{run.reason}</code> {run.help}</p>
          <dl>
            <div><dt>RunTool</dt><dd>{run.ran ? '已调用' : '跳过'}</dd></div>
            <div><dt>工具 Results</dt><dd>{run.cache ? '#' + run.cache.request + ' · ' + run.cache.count + ' 条' : '未读取'}</dd></div>
            <div><dt>块状态</dt><dd>{run.status}</dd></div>
            <div><dt>HasCandidate</dt><dd>{String(run.valid)}</dd></div>
            <div><dt>CandidateCount</dt><dd>{run.output.count}</dd></div>
            <div><dt>ResultRequestId</dt><dd>{run.output.request}</dd></div>
            <div><dt>EdgeX / EdgeY</dt><dd>{run.valid ? run.output.x + ' / ' + run.output.y + ' px' : 'NaN / NaN'}</dd></div>
            <div><dt>接收端</dt><dd>{run.delivered ? '可用' : '拒收'}</dd></div>
          </dl>
          {choice !== run.decision ? <button className="button" onClick={() => change(index)}>重做本工况</button>
            : done.includes(false) ? <button className="button" onClick={() => change(done.indexOf(false))}>下一个工况</button>
              : <strong>八种工况已通过。下载样图，到独立工程复验。</strong>}
        </div>}
      </div>
    </div>
  </>;
}

export default function NativeCaliper() {
  const { progress: { trainingChecks: checks } } = useProgress();
  const progress = sections.map(group => group.map(key => checks.includes(key)));
  const pending = progress.findIndex(items => items.includes(false));
  const [step, navigate] = useState(Math.max(0, pending));
  const count = nativeKeys.filter(key => checks.includes(key)).length;
  function go(i: number) { navigate(i); window.scrollTo(0,0); }
  const next = () => go(step + 1);
  return <div className="page training vp-native">
    <nav className="train-row">
      <Link className="text-link" to="/scripts">C# 脚本训练室</Link>
      <b>{count} / {nativeKeys.length} 项通过</b>
      <a className="text-link" href={archive} download><Download size={16}/> QuickBuild 复验包</a>
    </nav>
    <h1>一把卡尺，从配方到本帧输出</h1>
    <p>第 02～04 课综合 · 浏览器教学模拟。对照 VisionPro 9.20 原生 ToolBlock 高级脚本，未在目标 SDK 编译或运行。</p>
    <div className="train-tabs">{nativeSteps.map((name,i) =>
      <button key={name} aria-pressed={step === i} onClick={() => go(i)}>{progress[i].every(Boolean) ? '✓' : i+1} {name}</button>)}</div>
    <section className="train-panel">
      {step === 0 && <Tune next={next}/>}
      {step === 1 && <Wiring next={next}/>}
      {step === 2 && <Fixes done={progress[2]} next={next}/>}
      {step === 3 && <Verify done={progress[3]}/>}
    </section>
    {step === 3 && pending !== -1 && pending < step && <button className="button" onClick={() => go(pending)}>补练 · {nativeSteps[pending]}</button>}
    {pending < 0 && <p className="train-ok"><Check size={16}/> 已完成网页跟练。实际工程的编译、工具状态和边缘坐标仍需单独复验。</p>}
    <details className="train-note"><summary>在 QuickBuild 中搭一遍</summary>
      <ol className="train-weeks">
        <li>在空白 ToolBlock 里添加一把 CogCaliperTool，实例名为 CogCaliperTool1。按「配端子」建好四个输入和五个输出。</li>
        <li>打开复验包的 01-strong.bmp，使用 8 位灰度原图。选择像素空间，ROI 中心 (260, 148)，沿 X 长 360、投影高 60，方向向右。</li>
        <li>设单边、暗到亮，最多返回 2 个结果。把示例成员合入原生高级脚本，保留版本模板的其他成员。编译通过后将阈值设为 30.0。</li>
        <li>先用相同的正整数请求号离线跑通，再换图、禁用工具、故意填错采集号。按复验表核对。接收端拒绝晚到结果另行验证。</li>
      </ol>
      <p>本例 GroupRun 返回 false 表示脚本已接管调度。检测是否有效要读块状态、有效位和结果请求号。公司封装入口需另查实际工程。</p>
      <a className="text-link" href={archive} download>下载脚本、四张 BMP 与验收表</a>
    </details>
    <details className="train-note"><summary>完整原生脚本 · 复制与逐行讲解</summary><CodeViewer example={nativeBlock}/></details>
    <details className="train-note"><summary>上位机怎样拒收晚到结果</summary><CodeViewer example={acceptCaliper}/></details>
    <details className="train-note"><summary>官方资料与版本依据</summary><SourceList ids={['quickbuild','initialize','groupRun','collection','disabled','contrast','caliperMode','caliperPolarity','caliperMaxResults','runTool','results','caliperPositionX','caliperPositionY']}/></details>
  </div>;
}
