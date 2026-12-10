import { Crosshair, Move, ScanLine } from 'lucide-react';
import { useId, useState } from 'react';
import { evaluateFixture, fixturePresets, pixelToProduct, productRoi, productToPixel } from '../domain/fixture-practice';
import { matchImage } from '../domain/pmalign-practice';
import type { Point, Pose } from '../domain/pick';
import { PartOutline } from './PmAlignFrames';
import '../styles/fixture-practice.css';

function formatted(value: number) {
  const rounded = value.toFixed(2);
  return rounded === '-0.00' ? '0.00' : rounded;
}
const polygon = (points: Point[]) => points.map(({ x, y }) => `${x},${y}`).join(' ');
type Direction = 'to-pixel' | 'to-product';

function FixtureDrawing({ fixture, probe }: { fixture: ReturnType<typeof evaluateFixture>; probe: Point | null }) {
  const grid = useId();
  const { width, height } = matchImage;
  const { pose, hole, fixedRoi, followingRoi } = fixture;

  return (
    <svg className="fixture-drawing" viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label="像素图上固定 ROI、产品 ROI、工件孔心与产品坐标轴的对照">
      <defs><pattern id={grid} width="26" height="26" patternUnits="userSpaceOnUse">
        <path className="fixture-grid-line" d="M26 0H0V26" />
        <circle className="fixture-grid-dot" cx="0" cy="0" r="1" />
      </pattern></defs>
      <rect className="fixture-image" width={width} height={height} />
      <rect width={width} height={height} fill={`url(#${grid})`} />
      <path className="fixture-image-axes" d="M23 63V25h44m-6-4 6 4-6 4M19 57l4 6 4-6" />
      <text x="72" y="30">u</text><text x="17" y="79">v</text>
      <PartOutline part={pose} />
      <polygon className="fixture-roi-fixed" points={polygon(fixedRoi)} />
      {followingRoi && (
        <>
          <polygon className="fixture-roi-follow" points={polygon(followingRoi)} />
          <g className="fixture-product-axes" transform={`translate(${pose.x} ${pose.y}) rotate(${pose.angle})`}>
            <path d="M0 0h56m-6-5 6 5-6 5M0 0v45m-5-6 5 6 5-6" />
            <circle r="4" />
            <text x="58" y="-5">X</text><text x="-18" y="48">Y</text>
          </g>
        </>
      )}
      <circle className="fixture-hole-dot" cx={hole.x} cy={hole.y} r="3.5" />
      {probe && <path className="fixture-probe-mark" transform={`translate(${probe.x} ${probe.y})`}
        d="M-9 0h5m8 0h5M0-9v5m0 8v5" />}
    </svg>
  );
}

function MotionControl({ label, value, min, max, unit, onChange }: {
  label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void;
}) {
  return (
    <label className="fixture-range">
      <span>{label}<strong>{value} {unit}</strong></span>
      <input type="range" min={min} max={max} step={1} value={value} aria-label={label}
        aria-valuetext={value + ' ' + unit} onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  );
}

const initialProbe = { x: String(productRoi.x), y: String(productRoi.y) };

export function FixturePractice() {
  const [delta, setDelta] = useState<Pose>(fixturePresets.moved.delta);
  const [valid, setValid] = useState(true);
  const [direction, setDirection] = useState<Direction>('to-pixel');
  const [point, setPoint] = useState(initialProbe);
  const fixture = evaluateFixture(delta, valid);
  const rawPoint = { x: Number(point.x), y: Number(point.y) };
  const hasPoint = point.x.trim() !== '' && point.y.trim() !== ''
    && Number.isFinite(rawPoint.x) && Number.isFinite(rawPoint.y);
  const result = !valid || !hasPoint ? null : direction === 'to-pixel'
    ? productToPixel(rawPoint, fixture.pose) : pixelToProduct(rawPoint, fixture.pose);
  const pixelProbe = result ? (direction === 'to-pixel' ? result : rawPoint) : null;

  function changeDirection(next: Direction) {
    if (result) {
      setPoint({ x: formatted(result.x), y: formatted(result.y) });
    } else if (next === 'to-pixel') {
      setPoint(initialProbe);
    } else {
      setPoint({ x: formatted(fixture.hole.x), y: formatted(fixture.hole.y) });
    }
    setDirection(next);
  }

  return (
    <section className="fixture-practice" aria-labelledby="fixture-practice-title">
      <header>
        <h3 id="fixture-practice-title">Fixture 与 ROI 跟随练习</h3>
        <p>浏览器模拟 · 图像 u 轴向右、v 轴向下，正角顺时针。使用像素尺度的二维刚体变换。</p>
      </header>
      <div className="fixture-presets" role="group" aria-label="工件预设姿态">
        {Object.entries(fixturePresets).map(([id, preset]) => (
          <button type="button" key={id} className="button button-small"
            aria-pressed={delta.x === preset.delta.x && delta.y === preset.delta.y && delta.angle === preset.delta.angle}
            onClick={() => setDelta(preset.delta)}>{preset.title}</button>
        ))}
      </div>
      <div className="fixture-workbench">
        <figure className="fixture-pane">
          <header className="fixture-pane-head"><h4><Crosshair size={17} aria-hidden="true" /> 同一幅运行图</h4><code>像素空间 #</code></header>
          <FixtureDrawing fixture={fixture} probe={pixelProbe} />
          <figcaption className="fixture-legend">
            <span><i className="fixed-swatch" /> 固定 ROI</span>
            <span><i className="follow-swatch" /> Product ROI</span>
            <span><i className="target-swatch" /> 目标孔心</span>
            <span><i className="probe-swatch" /> 转换探针</span>
          </figcaption>
        </figure>
        <section className="fixture-pane" aria-labelledby="fixture-motion-title">
          <header className="fixture-pane-head"><h4 id="fixture-motion-title"><Move size={17} aria-hidden="true" /> 工件位姿</h4></header>
          <div className="fixture-motion">
            <MotionControl label="平移 X" value={delta.x} min={-115} max={115} unit="px" onChange={(x) => setDelta({ ...delta, x })} />
            <MotionControl label="平移 Y" value={delta.y} min={-64} max={64} unit="px" onChange={(y) => setDelta({ ...delta, y })} />
            <MotionControl label="旋转" value={delta.angle} min={-90} max={90} unit="°" onChange={(angle) => setDelta({ ...delta, angle })} />
            <label className="fixture-checkbox"><input type="checkbox" checked={valid} onChange={(event) => setValid(event.currentTarget.checked)} /> 本帧定位有效</label>
            <dl className="fixture-coordinate-list">
              <div><dt>Product 原点像素位置</dt><dd>{valid ? `${fixture.pose.x}, ${fixture.pose.y}` : '—'}</dd></div>
              <div><dt>局部 ROI 中心</dt><dd>32, 14</dd></div>
              <div><dt>局部 ROI 宽 × 高</dt><dd>34 × 24</dd></div>
            </dl>
          </div>
        </section>
      </div>

      <div className="fixture-comparison" aria-live="polite">
        <div className="fixture-result">
          <strong>固定 ROI</strong>
          <p>{fixture.fixedCoversHole ? '目标孔心仍在固定框内' : '目标孔心已离开固定框'}</p>
        </div>
        <div className={'fixture-result ' + (valid ? 'available' : 'unavailable')}>
          <strong>Product ROI</strong>
          <p>{valid ? '局部位置固定，框随工件' : '本轮拦截 · 等待有效定位'}</p>
        </div>
      </div>

      <section className="fixture-pane" aria-labelledby="fixture-probe-title">
        <header className="fixture-pane-head"><h4 id="fixture-probe-title"><ScanLine size={17} aria-hidden="true" /> 坐标探针</h4></header>
        <div className="fixture-convert">
          <label className="fixture-field">
            <span id="fixture-direction-label">映射方向</span>
            <select aria-labelledby="fixture-direction-label" value={direction}
              onChange={(event) => changeDirection(event.currentTarget.value as Direction)}>
              <option value="to-pixel">产品坐标 → 图像像素</option>
              <option value="to-product">图像像素 → 产品坐标</option>
            </select>
          </label>
          <label className="fixture-field">输入 X
            <input type="number" step="any" value={point.x} onChange={(event) => setPoint({ ...point, x: event.currentTarget.value })} />
          </label>
          <label className="fixture-field">输入 Y
            <input type="number" step="any" value={point.y} onChange={(event) => setPoint({ ...point, y: event.currentTarget.value })} />
          </label>
          <div className="fixture-readout" aria-live="polite">
            <span>{direction === 'to-pixel' ? '图像像素 (u, v)' : '产品坐标 (X, Y)'}</span>
            <strong>{result ? `${formatted(result.x)}, ${formatted(result.y)}` : '—'}</strong>
            {!valid ? <small>定位无效，坐标转换暂停。</small> : !hasPoint && <small>请输入有效的 X、Y 数值。</small>}
          </div>
        </div>
      </section>
    </section>
  );
}
