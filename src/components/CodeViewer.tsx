import { Check, Code2, Copy } from 'lucide-react';
import { useState } from 'react';
import hljs from 'highlight.js/lib/core';
import csharp from 'highlight.js/lib/languages/csharp';
import type { CodeExample } from '../content/types';

hljs.registerLanguage('csharp', csharp);

export function CodeViewer({ example }: { example: CodeExample }) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'error'>('idle');
  const [mode, setMode] = useState<'code' | 'annotated'>('code');

  async function copy() {
    try {
      await navigator.clipboard.writeText(example.lines.map(([line]) => line).join('\n'));
      setCopyState('done');
    } catch {
      setCopyState('error');
    }
  }

  return (
    <div role="region" aria-label={example.title}>
      <p className="code-scope"><Code2 size={16} aria-hidden="true" /> <strong>{example.category}</strong> · {example.setup}</p>
      <div className="code-frame">
        <div className="code-top">
          <span>{example.title}</span>
          <button className="code-copy" type="button" onClick={copy}>
            {copyState === 'done' ? <Check size={15} /> : <Copy size={15} />}
            {copyState === 'done' ? '已复制' : '复制代码'}
          </button>
        </div>
        <div className="code-mode" aria-label="代码阅读模式">
          <button type="button" aria-pressed={mode === 'code'} onClick={() => setMode('code')}>代码</button>
          <button type="button" aria-pressed={mode === 'annotated'} onClick={() => setMode('annotated')}>逐行讲解</button>
        </div>
        <div className="code-scroll" tabIndex={0} aria-label={example.title}>
          {mode === 'code' ? (
            <pre><code>{example.lines.map(([line], index) => (
              <span className="code-line" key={index}>
                <span className="line-number" aria-hidden="true">{index + 1}</span>
                <span dangerouslySetInnerHTML={{ __html: hljs.highlight(line, { language: 'csharp' }).value }} />
              </span>
            ))}</code></pre>
          ) : (
            <ol className="code-annotations">{example.lines.map(([line, note], index) => (
              <li key={index}>
                <code dangerouslySetInnerHTML={{ __html: hljs.highlight(line, { language: 'csharp' }).value }} />
                <p>{note}</p>
              </li>
            ))}</ol>
          )}
        </div>
      </div>
      <div className="copy-notice" aria-live="polite">
        {copyState === 'error' && '浏览器未允许复制，请选中代码后手动复制。'}
      </div>
      <div className="code-notes">
        <div><h3>数据流向</h3><ul>{example.flow.map((item) => <li key={item}>{item}</li>)}</ul></div>
        <div><h3>常见错误</h3><ul>{example.errors.map((item) => <li key={item}>{item}</li>)}</ul></div>
      </div>
    </div>
  );
}
