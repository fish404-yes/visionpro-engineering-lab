import { CircleAlert, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { caliperScenarios, replayCaliper, type CaliperReplayRound } from '../domain/caliper-replay';
import '../styles/caliper-replay.css';

const faultNotes = {
  NO_CANDIDATE: '卡尺已运行，结果集合没有候选。本轮保持无效。',
  TOOL_DISABLED: '本轮跳过卡尺。即使工具结果槽仍有上一轮的坐标，也不会交给下游。',
  STALE_IMAGE: '采集号与本次请求号不同，入站检查拦截图像，卡尺未执行。',
  STALE_RESULT: '这次工具执行有效。结果到达时接收端已切到另一个请求，本次坐标因此被拒收。',
};

function coordinate(point: { x: number; y: number } | null | undefined) {
  return point ? point.x.toFixed(2) + ', ' + point.y.toFixed(2) + ' px' : '—';
}

function ReplayTrace({ round }: { round: CaliperReplayRound }) {
  const { requestId, imageRequestId, expectedRequestId, ran, toolSlot, output, delivered, receiveFault } = round;

  return (
    <>
      <dl className="replay-ids">
        <div><dt>本轮请求 <code>RequestId</code></dt><dd>{requestId}</dd></div>
        <div><dt>图像采集号 <code>ImageRequestId</code></dt>
          <dd className={imageRequestId !== requestId ? 'replay-mismatch' : undefined}>{imageRequestId}</dd>
        </div>
        <div><dt>下游等待号</dt>
          <dd className={expectedRequestId !== requestId ? 'replay-mismatch' : undefined}>{expectedRequestId}</dd>
        </div>
      </dl>
      <div className="replay-slots">
        <section className="replay-slot" aria-labelledby="caliper-raw-title">
          <h4 id="caliper-raw-title">工具内部 Results</h4>
          <p className="replay-run-state">{ran ? '本轮已执行' : '本轮未执行'}</p>
          <dl>
            <div><dt>最近执行请求号</dt><dd>{toolSlot?.requestId ?? '—'}</dd></div>
            <div><dt>原始候选数</dt><dd>{toolSlot ? Number(Boolean(toolSlot.point)) : '—'}</dd></div>
            <div><dt>结果槽坐标</dt><dd>{coordinate(toolSlot?.point)}</dd></div>
          </dl>
        </section>
        <section className="replay-slot" aria-labelledby="caliper-output-title">
          <h4 id="caliper-output-title">ToolBlock 本轮输出</h4>
          <p className="replay-run-state">{output.status}</p>
          <dl>
            <div><dt>ResultRequestId</dt><dd>{output.requestId}</dd></div>
            <div><dt>CandidateCount</dt><dd>{Number(output.hasCandidate)}</dd></div>
            <div><dt>HasCandidate</dt><dd>{String(output.hasCandidate)}</dd></div>
            <div><dt>当前输出坐标</dt><dd>{coordinate(output.point)}</dd></div>
          </dl>
        </section>
      </div>
      <div className={'replay-outcome ' + (delivered ? 'allowed' : 'blocked')} aria-live="polite">
        {delivered ? <ShieldCheck size={20} aria-hidden="true" /> : <CircleAlert size={20} aria-hidden="true" />}
        <div>
          <strong>{delivered ? '下游已接收' : '下游已拦截'}</strong>
          {receiveFault ? <p><code>{receiveFault}</code> {faultNotes[receiveFault]}</p>
            : <p>请求 {expectedRequestId} 收到本轮位置 {coordinate(delivered)}。</p>}
        </div>
      </div>
    </>
  );
}

export function CaliperReplay() {
  const [round, setRound] = useState<CaliperReplayRound | null>(null);

  return (
    <section className="caliper-replay" aria-labelledby="caliper-replay-title">
      <div className="replay-head">
        <div>
          <h3 id="caliper-replay-title">卡尺结果回放</h3>
          <p>浏览器模拟 · 先回放正常帧，再试工具禁用。</p>
        </div>
        <button type="button" className="button button-small" disabled={!round} onClick={() => setRound(null)}>
          <RotateCcw size={15} aria-hidden="true" /> 清空回放
        </button>
      </div>
      <div className="replay-controls" role="group" aria-label="回放工况">
        {caliperScenarios.map(({ id, title }) => (
          <button type="button" className="button button-small" key={id}
            aria-pressed={round?.scenario === id} onClick={() => setRound((previous) => replayCaliper(previous, id))}>
            {title}
          </button>
        ))}
      </div>
      {round && <ReplayTrace round={round} />}
    </section>
  );
}
