import { useCaseReport } from './case-report';
import { ArrowRight, Download, ScanLine } from 'lucide-react';
import { useId, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  checkFixture, fixtureReasons, grayThreshold, makeStationFrame, measureEdge, reportSamples,
  stationFaults, type StationFault, type StationSample,
} from '../domain/inspection-station';
import { captureStationFrame, setStationFault, setStationStep, useStation } from '../domain/inspection-store';
import { matchImage, patternOrigins } from '../domain/pmalign-practice';
import { makeGrayImage } from '../domain/practice-image';
import type { Point } from '../domain/pick';
import { CalibrationReadout } from './CalibrationReadout';
import { GrayCanvas } from './GrayCanvas';
import '../styles/inspection-station.css';
import '../styles/calibration-practice.css';

const samples = Object.keys(reportSamples) as StationSample[];
export const sampleDownload = import.meta.env.BASE_URL + 'visionpro/fixture-caliper-samples.zip';
const xy = (point: Point) => point.x.toFixed(2) + ', ' + point.y.toFixed(2);

function FrameView({ pixels, check, edge, ran }: {
  pixels: Uint8Array;
  check: ReturnType<typeof checkFixture>;
  edge: Point | undefined;
  ran: boolean;
}) {
  const arrow = useId();
  const bounds = ran ? check.bounds : null;
  const { width, height } = matchImage;
  return (
    <figure className="inspection-pane">
      <figcaption><ScanLine size={16} aria-hidden="true" /> 本帧灰度图 <code>{width} × {height} px</code></figcaption>
      <div className="gray-image">
        <GrayCanvas pixels={pixels} />
        <svg className="inspection-image" viewBox={`0 0 ${width} ${height}`} role="img"
          aria-label={edge ? '运行图，叠加卡尺 ROI、取样方向和已测边缘' : '运行图与卡尺 ROI 调试视图'}>
          <defs><marker id={arrow} markerWidth="7" markerHeight="7" refX="5" refY="3"
            orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0l6 3-6 3z" fill="#fff" /></marker></defs>
          <path d="M23 59V25h34m-5-4 5 4-5 4M19 54l4 5 4-5" className="inspection-image-axis" />
          <text x="62" y="30">x</text><text x="18" y="78">y</text>
          {bounds && (
            <g className={check.reason ? 'inspection-roi rejected' : 'inspection-roi'}>
              <polygon points={bounds.corners.map(({ x, y }) => `${x},${y}`).join(' ')} />
              <line x1={bounds.scan[0].x} y1={bounds.scan[0].y} x2={bounds.scan[1].x} y2={bounds.scan[1].y}
                markerEnd={`url(#${arrow})`} />
              <path d={`M${bounds.scan[0].x} ${bounds.scan[0].y}l-18 22h-25`} />
              <text x={bounds.scan[0].x - 47} y={bounds.scan[0].y + 39} textAnchor="middle">
                {check.reason === 'stale-pose' ? '旧帧 ROI' : check.roiSpace + ' ROI'}
              </text>
            </g>
          )}
          {edge && <circle className="inspection-edge" cx={edge.x} cy={edge.y} r="5" />}
        </svg>
      </div>
      <p className="inspection-caption">箭头沿 ROI 的局部 +X，绿色圆点标记已测边缘。</p>
    </figure>
  );
}

function GrayProfile({ profile, edge }: {
  profile: ReturnType<typeof measureEdge>['profile'];
  edge: number | undefined;
}) {
  const first = profile[0].x;
  const last = profile[profile.length - 1].x;
  const x = (value: number) => 35 + (value - first) / (last - first || 1) * 225;
  const y = (gray: number) => 104 - gray / 255 * 88;
  return (
    <svg className="inspection-profile" viewBox="0 0 313 135" role="img" aria-label="沿产品局部 X 的灰度剖面">
      <path className="profile-axis" d="M35 16v88h226" />
      <path className="profile-threshold" d={`M35 ${y(grayThreshold)}H261`} />
      <polyline points={profile.map((point) => `${x(point.x)},${y(point.gray)}`).join(' ')} className="profile-curve" />
      {edge !== undefined && <circle cx={x(edge)} cy={y(grayThreshold)} r="3.4" className="profile-edge" />}
      <text x="31" y="20" textAnchor="end">255</text>
      <text x="31" y={y(grayThreshold) + 4} textAnchor="end">{grayThreshold}</text>
      <text x="31" y="105" textAnchor="end">0</text>
      <text x="35" y="121" textAnchor="middle">{first}</text>
      <text x="260" y="121" textAnchor="middle">{last}</text>
      <text x="307" y="121" textAnchor="end">局部 X</text>
      <text x="305" y="25" textAnchor="end">灰度</text>
    </svg>
  );
}

export function InspectionStation({ mode }: { mode: 'fixture' | 'caliper' | 'calibration' }) {
  const { current, previous, fault, step } = useStation();
  const frame = useMemo(() => makeStationFrame(current), [current]);
  const prior = useMemo(() => previous ? makeStationFrame(previous).pose : null, [previous]);
  const pixels = useMemo(() => makeGrayImage(frame.parts), [frame.parts]);
  const check = useMemo(() => checkFixture(frame, prior, fault), [frame, prior, fault]);
  const ran = step !== 'input';
  const ready = ran && check.reason === null;
  const result = useMemo(() => step === 'caliper' && check.reason === null ? measureEdge(pixels, check) : null, [step, check, pixels]);
  const edge = result?.edge;
  const incoming = check.incoming;
  const moved = current.recipe.kind === 'sample' && current.recipe.sample === 'moved';
  const guided = useCaseReport(mode === 'fixture' ? [
    ready && fault === 'none', ran && check.reason === 'roi-space', ready && moved && fault === 'none',
  ] : [
    !!edge && fault === 'none', ran && check.reason === 'no-match', moved && !!edge && fault === 'none',
  ], '帧 ' + frame.id + ' · ' + (!ran ? '等待检查' : check.reason ? fixtureReasons[check.reason] : edge ? '边缘有效' : 'Fixture 通过'), undefined, mode !== 'calibration');
  const title = mode === 'fixture' ? 'Fixture 同帧排故' : mode === 'caliper' ? '同帧卡尺检测' : '同帧标定测量';
  const titleId = useId();

  return (
    <section className="inspection-station" aria-labelledby={titleId}>
      <header className="inspection-header">
        <h3 id={titleId}>{title}</h3>
        <p>浏览器模拟 · 匹配分数为示例值，卡尺从画面对应的灰度像素取样。</p>
      </header>
      <div className="inspection-controls">
        <div className="inspection-samples" role="group" aria-label="装载验收图">
          {samples.map((sample) => (
            <button key={sample} type="button" className="button button-small"
              aria-pressed={current.recipe.kind === 'sample' && current.recipe.sample === sample}
              onClick={() => captureStationFrame({ kind: 'sample', sample })}>{reportSamples[sample].label}</button>
          ))}
        </div>
        <label className="inspection-select"><span>故障注入</span>
          <select value={fault} onChange={(event) => setStationFault(event.currentTarget.value as StationFault)}>
            {Object.entries(stationFaults).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      <div className="inspection-grid">
        <FrameView pixels={pixels} check={check} edge={mode === 'fixture' ? undefined : edge?.pixel} ran={ran} />
        <div className="inspection-pane inspection-readout">
          <h4>本帧数据与坐标</h4>
          <dl>
            <div><dt>图像请求号</dt><dd data-testid="image-request">{frame.id}</dd></div>
            <div><dt>运行图</dt><dd>{frame.label}</dd></div>
            <div><dt>输入所选空间</dt><dd>{frame.inputSpace}</dd></div>
            <div><dt>位姿请求号</dt><dd data-testid="pose-request">{incoming?.request ?? '—'}</dd></div>
            <div><dt>位姿方向</dt><dd>{incoming ? incoming.from + ' → ' + incoming.to : '—'}</dd></div>
            <div><dt>位姿 X, Y</dt><dd>{incoming ? xy(incoming.translation) + (incoming.to === 'CalibDemo' ? ' mm'
              : incoming.to === '#' ? ' px' : ' 模板单位') : '—'}</dd></div>
            <div><dt>位姿旋转 / 分数</dt><dd>{incoming ? incoming.radians.toFixed(4) + ' rad / ' + incoming.score.toFixed(2) : '—'}</dd></div>
            <div><dt>模板原点</dt><dd>{incoming ? patternOrigins[incoming.origin].label : '—'}</dd></div>
            <div><dt>ROI 绑定空间</dt><dd data-testid="roi-space">{check.roiSpace}</dd></div>
          </dl>
        </div>
      </div>
      <div className={`inspection-decision ${ready ? 'ready' : ran ? 'blocked' : ''}`} aria-live="polite">
        <strong>{ready ? '同帧 Fixture 与 ROI 已通过检查' : ran ? '本帧已拦截' : '待检查本帧 Fixture 与 ROI'}</strong>
        {ran && check.reason && <p>{fixtureReasons[check.reason]}。卡尺禁止运行。</p>}
        {ready && <p>产品局部 ROI 中心 ({xy(check.localCenter)})，窗口 22 × 4，方向 0 rad。</p>}
      </div>
      <div className="inspection-actions">
        <button type="button" className="button button-small" onClick={() => setStationStep('fixture')}>运行 Fixture 检查</button>
        {!guided && mode === 'fixture' && ready && (
          <Link className="button button-primary button-small" to="/lessons/07?bench=1">带本帧进入第 07 课 <ArrowRight size={16} /></Link>
        )}
        {mode !== 'fixture' && (
          <button type="button" className="button button-primary button-small" disabled={!ready}
            onClick={() => setStationStep('caliper')}>运行卡尺</button>
        )}
        {!guided && mode === 'caliper' && <a className="text-link" href={sampleDownload} download><Download size={15} /> 下载 SDK 复验包</a>}
        {!guided && mode === 'caliper' && edge && (
          <Link className="button button-small" to="/lessons/08?bench=1">带本帧边缘进入第 08 课 <ArrowRight size={16} /></Link>
        )}
      </div>
      {mode === 'caliper' && (
        <section className="inspection-measure" aria-label="本帧卡尺输出">
          <div className="inspection-measure-head"><h4>灰度剖面与边缘</h4><code>DarkToLight · 局部 +X</code></div>
          {result ? (
            <div className="inspection-grid">
              {result.profile.length ? <GrayProfile profile={result.profile} edge={edge?.product.x} /> : <p>无完整剖面。</p>}
              <dl aria-live="polite">
                <div><dt>ResultValid</dt><dd>{edge ? 'true' : 'false'}</dd></div>
                <div><dt>边缘请求号</dt><dd data-testid="edge-request">{edge ? frame.id : '—'}</dd></div>
                <div><dt>产品坐标</dt><dd>{edge ? xy(edge.product) : '—'}</dd></div>
                <div><dt>图像坐标 #</dt><dd>{edge ? xy(edge.pixel) + ' px' : '—'}</dd></div>
                <div><dt>逆映射回 Product</dt><dd>{edge ? xy(edge.backMapped) : '—'}</dd></div>
                {result.reason && <div><dt>拒绝原因</dt><dd>{result.reason}</dd></div>}
              </dl>
            </div>
          ) : <p aria-live="polite">等待本帧卡尺结果。ResultValid = false。</p>}
        </section>
      )}
      {mode === 'calibration' && <CalibrationReadout point={edge?.product}
        pixelPose={check.reason === null ? check.pixelPose : undefined}
        usesCalibratedParent={frame.inputSpace === 'CalibDemo'} request={frame.id} />}
    </section>
  );
}
