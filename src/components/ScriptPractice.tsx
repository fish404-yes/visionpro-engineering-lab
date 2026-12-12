import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Code2, Download, Lightbulb, RotateCcw } from 'lucide-react';
import { guideUrl, scriptIds, scriptTasks, type ScriptId } from '../content/quick-start';
import { checkScript, type ScriptReport } from '../domain/quick-script';
import { recordGuideCheck, useProgress } from '../domain/progress-store';

interface Draft {
  line: string;
  report?: ScriptReport;
  reveal?: 'hint' | 'answer';
}

export function ScriptPractice({ id }: { id: ScriptId }) {
  const { progress } = useProgress();
  const [drafts, setDrafts] = useState<Partial<Record<ScriptId, Draft>>>({});
  const task = scriptTasks[id];
  const draft = drafts[id] ?? { line: task.starter };
  const { line, report, reveal } = draft;
  const edit = (next: Draft) => setDrafts((previous) => ({ ...previous, [id]: next }));

  function verify() {
    const result = checkScript(id, line);
    edit({ ...draft, report: result });
    if (result.passed) recordGuideCheck(id);
  }

  return (
    <div className="guide-script">
      <nav className="script-list" aria-label="五个 C# 练习">
        {scriptIds.map((key, index) => (
          <Link key={key} aria-current={key === id ? 'step' : undefined} to={guideUrl(key)}>
            {progress.guideChecks.includes(key) ? <Check size={15} aria-label="曾通过" /> : index + 1}
            <span>{scriptTasks[key].label}</span>
          </Link>
        ))}
      </nav>
      <div className="script-main">
        <h3>{task.title}</h3>
        <p>{task.context}</p>
        <label className="guide-instruction" htmlFor="quick-line">{task.instruction}</label>
        <div className="line-editor">
          <div><Code2 size={16} /> C# · 单句练习
            <button type="button" onClick={() => edit({ line: task.starter })}><RotateCcw size={13} />重置代码</button>
          </div>
          <textarea id="quick-line" aria-label="修改这一行 C#" value={line} autoCapitalize="off" autoCorrect="off"
            spellCheck={false} rows={2} maxLength={240} onChange={(event) => edit({ ...draft, line: event.target.value, report: undefined })}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault();
                verify();
              }
            }} />
        </div>
        <div className="guide-actions">
          <button type="button" className="button button-primary button-small" onClick={verify}>检查代码</button>
          <button type="button" className="text-link" onClick={() => edit({ ...draft, reveal: reveal === 'hint' ? undefined : 'hint' })}>
            <Lightbulb size={15} />{reveal === 'hint' ? '收起提示' : '提示'}
          </button>
          <button type="button" className="text-link" onClick={() => edit({ ...draft, reveal: reveal === 'answer' ? undefined : 'answer' })}>
            {reveal === 'answer' ? '收起参考' : '看参考写法'}
          </button>
        </div>
        {reveal && <div className="guide-help">
          {reveal === 'hint' ? task.hint : <><code>{task.answer}</code><p>{task.explanation}</p></>}
        </div>}
        <div aria-live="polite">
          {report && <>
            <p className={'guide-message ' + (report.passed ? 'ok' : 'warn')}>{report.message} {report.passed && task.explanation}</p>
            {!!report.trials.length && <table className="trial-table">
              <thead><tr><th>样例输入</th><th>你的结果</th><th>目标</th></tr></thead>
              <tbody>{report.trials.map(({ input, actual, expected }) => (
                <tr key={input}><td>{input}</td><td className={actual === expected ? 'correct' : 'wrong'}>{actual}</td><td>{expected}</td></tr>
              ))}</tbody>
            </table>}
            <p className="guide-small">{task.followUp}</p>
          </>}
        </div>
        <p className="guide-small">按本题指定写法检查并模拟样例。浏览器不会编译代码或运行 VP。各题独立，原生接口需在目标 SDK 验证。</p>
        <div className="guide-actions guide-sources">
          <Link className="text-link" to={'/lessons/' + task.lesson + '?section=code'}>第 {task.lesson} 课完整代码与逐行讲解</Link>
          <Link className="text-link" to="/lessons/02?section=first-script">搭第一个 ToolBlock 脚本</Link>
          {(id === 'score' || id === 'limit') && (
            <a className="text-link" download href={import.meta.env.BASE_URL + 'visionpro/ScoreCheck.cs'}>
              <Download size={14} /> 纯 C# 控制台练习
            </a>
          )}
        </div>
        {id === 'limit' && <p className="guide-small">在 Visual Studio 新建 C# 控制台项目，用下载的文件内容替换 Program.cs，先运行，再改标记的那行。无需 VP。</p>}
      </div>
    </div>
  );
}
