import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { firstScript, frames, scoreCondition, scoreOutput } from '../content/first-script';
import { guideUrl } from '../content/quick-start';
import { CodeViewer } from './CodeViewer';

export function FirstScript() {
  const [current, setCurrent] = useState(0);
  const [minimum, setMinimum] = useState(0.9);
  const [expanded, setExpanded] = useState(false);
  const { score, found } = frames[current];
  const ok = scoreOutput(found, score, minimum);
  return (
    <section className="lesson-section first-script" id="first-script" aria-label="第一个 ToolBlock 脚本" tabIndex={-1}>
      <h2>第一个小脚本 · 把匹配分数变成开关</h2>
      <p>先用两个输入和一个输出练习，不接相机。依次切换四帧，最后一帧故意保留 0.91，看看漏检时输出会不会还亮着。</p>
      <div className="first-lab">
        <div className="first-controls" role="group" aria-label="切换匹配样例">
          {frames.map(({ label }, i) => <button key={label} type="button" className="button button-small"
            aria-pressed={current === i} onClick={() => setCurrent(i)}>{i + 1} · {label}</button>)}
        </div>
        <div className="first-io" aria-live="polite">
          <div><span>输入 · 有本帧候选</span><code>HasMatch = {String(found)}</code></div>
          <div><span>输入 · 分数</span><code>Score = {score.toFixed(2)}</code></div>
          <div className={ok ? 'pass' : 'reject'}><span>输出 · 分数检查</span><code>ScoreOK = {String(ok)}</code></div>
        </div>
        <label>最低分 {minimum.toFixed(2)}
          <input aria-label="最低分" type="range" min="80" max="98" step="1" value={Math.round(minimum * 100)}
            aria-valuetext={minimum.toFixed(2)} onChange={(event) => setMinimum(event.currentTarget.valueAsNumber / 100)} />
        </label>
        <code className="first-condition">{scoreCondition(minimum)}</code>
        <p>{!found ? '本帧没有候选，即使分数端子仍是 0.91，HasMatch 也会让输出变为 false。' :
          ok ? '本帧有候选，并且分数达到下限。试着把最低分调高，看输出什么时候变为 false。' :
            '本帧有候选，但分数低于下限。试着降低门槛。'}</p>
      </div>
      <p>浏览器模拟 · matched 取自 HasMatch，score 取自 Score。&amp;&amp; 要求每个条件都满足。ScoreOK 只表示分数检查通过，接真实工具时还需核对状态、帧号和候选唯一性。</p>
      <div className="quick-jumps">
        <button type="button" className="button button-primary button-small" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? '收起脚本' : '在 VP 里搭一遍'}
        </button>
        <Link className="text-link" to={guideUrl('limit')}>用 if 练习分数边界 <ArrowRight size={14} /></Link>
      </div>
      {expanded && <div className="first-native">
        <h3>在独立练习工程里操作</h3>
        <ol>
          <li>在 QuickBuild 新建一个空 CogToolBlock，不放子工具。进入 Inputs/Outputs 添加 HasMatch（System.Boolean）、Score（System.Double）两个输入和 ScoreOK（System.Boolean）一个输出。</li>
          <li>打开 Create/Edit Script，选择 C# Advanced。先保存副本，再把下面的字段和两个方法合入生成的类。编译前检查端子名称和大小写。</li>
          <li>按上方样例手动设置输入并单次运行。下限 0.90 时，四次输出依次为 true、false、true、false。再对照下方原课程学习怎样取出卡尺对象。</li>
        </ol>
        <CodeViewer key={minimum} example={firstScript(minimum)} />
      </div>}
    </section>
  );
}
