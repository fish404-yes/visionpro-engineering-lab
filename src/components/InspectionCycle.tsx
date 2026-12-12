import { useCaseReport } from './case-report';
import { useState } from 'react';
import { caliperWindow } from '../domain/inspection-station';
import { cycleLabels, inspectionReplay, inspectReplayFrame } from '../domain/inspection-cycle';
import { matchImage } from '../domain/pmalign-practice';
import type { Point } from '../domain/pick';
import { GrayCanvas } from './GrayCanvas';
import '../styles/inspection-station.css';
import '../styles/inspection-cycle.css';

const points = (corners: Point[]) => corners.map(({ x, y }) => `${x},${y}`).join(' ');
const pair = ({ x, y }: Point) => `(${x.toFixed(2)}, ${y.toFixed(2)})`;

export function InspectionCycle() {
  const [history, setHistory] = useState<ReturnType<typeof inspectReplayFrame>[]>([]);
  const [showReference, setShowReference] = useState(false);
  const current = history.at(-1);
  const reference = history[0]?.roi;
  const publication = current?.publication;
  useCaseReport([history.length === 2 && publication?.frame === 102,
    history.length === 5 && history[2].status === 'no-match' && history[3].status === 'old-image' && current?.status === 'old-pose',
    publication?.frame === 106], current ? '第 ' + history.length + ' 轮 · ' + cycleLabels[current.status] : '等待图像');
  const { width, height } = matchImage;

  function advance() {
    setHistory((past) => {
      const step = inspectionReplay[past.length];
      return step ? [...past, inspectReplayFrame(step, past.at(-1)?.lastFrame ?? 0)] : past;
    });
  }

  return (
    <section className="inspection-station inspection-cycle" aria-label="逐帧循环检测工位">
      <header className="inspection-header">
        <h3>逐帧循环检测</h3>
        <p>浏览器模拟 · 使用灰度工件和卡尺投影。点击下一步逐帧追踪 ROI 与输出。</p>
      </header>
      <div className="inspection-actions">
        <button type="button" className="button button-primary button-small" onClick={advance}
          disabled={history.length === inspectionReplay.length}>处理下一帧</button>
        <button type="button" className="button button-small" disabled={!current} onClick={() => {
          setHistory([]);
          setShowReference(false);
        }}>重置回放</button>
        <label className="cycle-reference"><input type="checkbox" checked={showReference}
          disabled={!reference} onChange={(event) => setShowReference(event.target.checked)} /> 对照固定像素 ROI</label>
      </div>
      <div className="inspection-grid">
        <figure className="inspection-pane">
          <figcaption>{current ? current.step.title : '等待图像'}{current && <code>图像 #{current.step.receivedFrame}</code>}</figcaption>
          <div className="gray-image cycle-image">
            {current && <GrayCanvas pixels={current.pixels} />}
            <svg role="img" aria-label="收到的灰度图与产品 ROI" className="inspection-image" viewBox={`0 0 ${width} ${height}`}>
              {current?.roi && <>
                {showReference && reference && <polygon className="cycle-reference-roi" aria-label="固定像素 ROI"
                  points={points(reference.corners)} />}
                <polygon className="inspection-roi" aria-label="当前帧动态 ROI" points={points(current.roi.corners)} />
                <polyline className="inspection-roi cycle-scan" points={points(current.roi.scan)} />
              </>}
              {publication && <circle className="inspection-edge" cx={publication.pixel.x} cy={publication.pixel.y} r="4" />}
            </svg>
          </div>
          <p className="inspection-caption">青色为 Product ROI，虚线为示教图上的固定像素 ROI，绿色为检测到的边缘。</p>
        </figure>
        <section className="inspection-pane cycle-output" aria-label="本轮输出" aria-live="polite">
          <h4>本轮输出</h4>
          <dl>
            <div><dt>请求号</dt><dd>{current?.step.request ?? '—'}</dd></div>
            <div><dt>预期图像帧</dt><dd>{current?.step.expectedFrame ?? '—'}</dd></div>
            <div><dt>位姿来源帧</dt><dd>{current?.poseFrame ?? '—'}</dd></div>
            <div><dt>最新准入帧</dt><dd>{current?.lastFrame ?? '—'}</dd></div>
            {publication && <>
              <div><dt>发布绑定</dt><dd>请求 {publication.request} / 帧 {publication.frame}</dd></div>
              <div><dt>产品边缘</dt><dd>{pair(publication.product)}</dd></div>
              <div><dt>像素边缘</dt><dd>{pair(publication.pixel)} px</dd></div>
            </>}
          </dl>
          <div className={'inspection-decision' + (current ? publication ? ' ready' : ' blocked' : '')}>
            {current ? cycleLabels[current.status] : '等待第一轮'}
            {current && !publication && <p>本轮无可发布结果</p>}
          </div>
        </section>
      </div>
      <p className="inspection-caption cycle-caption">配方局部 ROI 固定为中心 (32, 14)，尺寸 {caliperWindow.length} × {caliperWindow.height}，局部角 0°。</p>
      {history.length > 0 && <div className="inspection-pane">
        <table className="cycle-history">
          <caption>循环记录</caption>
          <thead><tr><th scope="col">请求</th><th scope="col">收图</th><th scope="col">发布</th><th scope="col">工况</th></tr></thead>
          <tbody>{history.map(({ step, publication, status }) => (
            <tr key={step.request} aria-current={step === current?.step ? 'step' : undefined}>
              <td>{step.request}</td><td>{step.receivedFrame}</td><td>{publication?.frame ?? '—'}</td>
              <td title={cycleLabels[status]}>{step.title}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>}
    </section>
  );
}
