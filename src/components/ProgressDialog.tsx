import { Database, Download, FolderUp, X } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import { parseProgress } from '../domain/progress';
import { importProgress, recordTraining, useProgress } from '../domain/progress-store';
import { localReport } from '../domain/training-track';

export function ProgressDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const { progress, saved } = useProgress();

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'visionpro-lab-progress-' + new Date().toISOString().slice(0, 10) + '.json';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('已导出学习记录。');
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.size > 256 * 1024) {
      setMessage('学习记录文件超过 256 KB。');
      return;
    }
    try {
      const body = (await file.text()).replace(/^\uFEFF/, '');
      const local = localReport(JSON.parse(body));
      if (local) {
        recordTraining('local-' + local, true);
        setMessage(local + ' 本地自测结果已导入。');
        return;
      }
      const persisted = importProgress(parseProgress(body));
      setMessage(persisted ? '已合并并保存学习记录。' : '已合并到本次会话，浏览器存储不可用。');
    } catch (error) {
      setMessage(error instanceof SyntaxError ? '文件不是有效的 JSON。'
        : error instanceof Error ? error.message : '无法读取该学习记录。');
    }
  }

  return (
    <>
      <button type="button" className="button button-small" onClick={() => {
        setMessage('');
        dialog.current?.showModal();
      }}><Database size={15} aria-hidden="true" /> 学习记录</button>
      <dialog className="record-dialog" ref={dialog} aria-labelledby="records-title">
        <div className="dialog-head">
          <div><h2 id="records-title">学习记录</h2><p>{saved ? '已保存在当前浏览器' : '浏览器存储不可用，可导出本次记录'}</p></div>
          <button className="button button-icon" type="button" aria-label="关闭学习记录" onClick={() => dialog.current?.close()}>
            <X size={19} />
          </button>
        </div>
        <p className="dialog-description">可合并网站备份或导入 .NET 练习生成的 .result.json。导入的本地通过记录仅供自评，独立于网页进度。代码不写入备份。</p>
        <div className="dialog-actions">
          <button className="button button-primary" type="button" onClick={download}><Download size={16} /> 导出 JSON</button>
          <button className="button" type="button" onClick={() => input.current?.click()}><FolderUp size={16} /> 导入 JSON</button>
          <input ref={input} type="file" accept=".json,application/json" aria-label="导入学习记录文件" onChange={upload} hidden />
        </div>
        <p className="record-message" aria-live="polite">{message}</p>
      </dialog>
    </>
  );
}
