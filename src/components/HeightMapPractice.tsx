import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  cells, grayToRange, grayViews, heightPresets, inspectHeight, missingCode,
  rangeGrid, rangeToGray, sampleRange, scanCalibration, type GrayView, type PixelIndex,
} from '../domain/height-map';
import '../styles/inspection-station.css';
import '../styles/height-map.css';

type Channel = 'gray' | 'height';
type Calibration = typeof scanCalibration;
const scales = [
  { key: 'dx', label: 'X 列距', unit: 'mm/列', options: [0.20, 0.40], precision: 2 },
  { key: 'dy', label: 'Y 行距', unit: 'mm/行', options: [0.30, 0.60], precision: 2 },
  { key: 'dz', label: 'Z 比例', unit: 'mm/计数', options: [0.001, 0.002, -0.001], precision: 3 },
] as const;

function rangeColor(raw: number, visible: boolean) {
  if (!visible || raw === missingCode) return [255, 176, 82];
  if (raw > 1000) return [71, 226, 205];
  if (raw === 1000) return [62, 111, 154];
  if (raw === 0) return [27, 40, 61];
  return [39, 59, 80];
}

function ScanImage({ channel, view, pixel, onPick }: {
  channel: Channel;
  view: GrayView;
  pixel: PixelIndex;
  onPick: (pixel: PixelIndex) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gray = channel === 'gray';
  const { width, height, u0, v0 } = grayViews[gray ? view : 'aligned'];
  const local = gray ? rangeToGray(pixel, view) : pixel;
  const title = gray ? '2D 灰度图' : '3D 高度图';

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(width, height);
    for (let v = 0; v < height; v++) {
      for (let u = 0; u < width; u++) {
        const sample = sampleRange({ u: u + u0, v: v + v0 });
        if (!sample) continue;
        const { gray: intensity, raw, visible } = sample;
        const [r, g, b] = gray ? [intensity, intensity, intensity] : rangeColor(raw, visible);
        const i = (v * width + u) * 4;
        image.data.set([r, g, b, 255], i);
      }
    }
    context.putImageData(image, 0, 0);
  }, [gray, height, u0, v0, width]);

  function pick(event: MouseEvent<SVGSVGElement>) {
    const toScreen = event.currentTarget.getScreenCTM();
    if (!toScreen) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(toScreen.inverse());
    const u = Math.floor(point.x);
    const v = Math.floor(point.y);
    if (u < 0 || v < 0 || u >= width || v >= height) return;
    const index = { u, v };
    const rangePixel = gray ? grayToRange(index, view) : index;
    if (rangePixel) onPick(rangePixel);
  }

  return (
    <figure className="inspection-pane">
      <figcaption>{title}<code>{width} × {height}</code></figcaption>
      <div className="height-image">
        <canvas ref={canvas} width={width} height={height} aria-hidden="true" />
        <svg className="height-overlay" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`点选${title}的像素`} onClick={pick}>
          {cells.map(({ u, v, id }) => <text key={id} x={u - u0} y={v - v0 + 2}>{id}</text>)}
          {local && <g className="height-crosshair" aria-label="当前采样点" transform={`translate(${local.u + 0.5} ${local.v + 0.5})`}>
            <path d="M-6 0h3 M3 0h3 M0 -6v3 M0 3v3" />
            <circle r="2" />
          </g>}
        </svg>
      </div>
      <p className="inspection-caption">{gray ? '亮度为反射强度，灰度范围 0–255。' : '青色标示胶路高度，橙色为无效高度点。'}</p>
    </figure>
  );
}

export function HeightMapPractice() {
  const [pixel, setPixel] = useState<PixelIndex>(heightPresets.bead);
  const [view, setView] = useState<GrayView>('aligned');
  const [calibration, setCalibration] = useState<Calibration>(scanCalibration);
  const sample = inspectHeight(pixel, calibration);
  const grayPixel = rangeToGray(pixel, view);
  const describe = (point: PixelIndex) => `(${point.u}, ${point.v})`;

  return (
    <section className="inspection-station height-practice" aria-label="四电芯高度图工位">
      <header className="inspection-header">
        <h3>一次扫描 · 四个电芯</h3>
        <p>浏览器模拟。同一次扫描展示两个通道，点选任一图中的像素，或用下方行列滑块选点。</p>
      </header>
      <div className="height-controls">
        <label className="inspection-select">灰度通道对齐
          <select value={view} onChange={(event) => setView(event.target.value === 'cropped' ? 'cropped' : 'aligned')}>
            <option value="aligned">共用高度图网格</option>
            <option value="cropped">灰度图裁切 (+5 列, +3 行)</option>
          </select>
        </label>
        <div className="inspection-samples" aria-label="采样预设">
          {Object.values(heightPresets).map(({ u, v, label }) => (
            <button key={label} type="button" className="button button-small" aria-pressed={u === pixel.u && v === pixel.v}
              onClick={() => setPixel({ u, v })}>{label}</button>
          ))}
        </div>
      </div>
      <div className="inspection-grid height-images">
        <ScanImage channel="gray" view={view} pixel={pixel} onPick={setPixel} />
        <ScanImage channel="height" view={view} pixel={pixel} onPick={setPixel} />
      </div>
      <div className="height-indices">
        <label><span>高度图列 u <output>{pixel.u}</output></span>
          <input type="range" aria-label="高度图列 u" min="0" max={rangeGrid.width - 1} value={pixel.u}
            onChange={(event) => setPixel({ ...pixel, u: event.target.valueAsNumber })} />
        </label>
        <label><span>高度图行 v <output>{pixel.v}</output></span>
          <input type="range" aria-label="高度图行 v" min="0" max={rangeGrid.height - 1} value={pixel.v}
            onChange={(event) => setPixel({ ...pixel, v: event.target.valueAsNumber })} />
        </label>
      </div>
      <div className="inspection-grid height-readout">
        <fieldset className="height-calibration">
          <legend>换算参数</legend>
          <div className="height-scales">
            {scales.map(({ key, label, unit, options, precision }) => (
              <label key={key} className="inspection-select">{label}
                <select value={calibration[key]} onChange={(event) => setCalibration({ ...calibration, [key]: Number(event.target.value) })}>
                  {options.map((value) => <option key={value} value={value}>{value.toFixed(precision)} {unit}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="inspection-caption">此处调整解码系数，同一像素的原始值保持不变。X₀ {calibration.x0}、Y₀ {calibration.y0}、Z₀ {calibration.z0} mm。</p>
          <button type="button" className="button button-small" onClick={() => setCalibration(scanCalibration)}>恢复解码参数</button>
        </fieldset>
        {sample && <section className="inspection-pane height-sample" aria-label="当前样点" aria-live="polite">
          <h4>当前样点 <span>{sample.cell ? `${sample.cell} 号电芯` : '载具'}</span></h4>
          <dl>
            <div><dt>灰度图索引 · 强度</dt><dd>{grayPixel ? `${describe(grayPixel)} · ${sample.gray}` : '裁切范围外'}</dd></div>
            <div><dt>高度图索引</dt><dd>{describe(pixel)}</dd></div>
            <div><dt>原始码 · 可见掩膜</dt><dd>{sample.raw} · {sample.visible ? '可见' : '无效'}</dd></div>
            <div><dt>网格 X / Y</dt><dd>{sample.x.toFixed(3)} / {sample.y.toFixed(3)} mm</dd></div>
            <div><dt>物理 Z</dt><dd>{sample.z === null ? '—' : `${sample.z.toFixed(3)} mm`}</dd></div>
          </dl>
          <div className={'inspection-decision ' + (sample.missing ? 'blocked' : 'ready')}>
            {sample.missing === 'mask' ? '掩膜无效，跳过高度' : sample.missing === 'code' ? '设备保留缺测码，跳过高度' : '有效高度，可生成 XYZ 点'}
          </div>
        </section>}
      </div>
    </section>
  );
}
