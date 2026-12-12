import { useCaseReport } from './case-report';
import { useId, useState } from 'react';
import { calibratedSpace, projectCalibration, type MappingDirection } from '../domain/calibration-practice';
import { matchImage, millimetersPerPixel } from '../domain/pmalign-practice';
import type { Point, Pose } from '../domain/pick';

const coordinates = (point?: Point | null) => point ? `${point.x.toFixed(2)}, ${point.y.toFixed(2)}` : '—';

export function CalibrationReadout({ point, pixelPose, usesCalibratedParent, request }: {
  point: Point | undefined;
  pixelPose: Pose | undefined;
  usesCalibratedParent: boolean;
  request: number;
}) {
  const [halfGrid, setHalfGrid] = useState(false);
  const [calibrated, setCalibrated] = useState(true);
  const [direction, setDirection] = useState<MappingDirection>('to-mm');
  const titleId = useId();
  const result = projectCalibration(point, pixelPose, halfGrid ? 0.5 : 1, calibrated, direction);
  const from = direction === 'to-mm' ? 'Product' : calibratedSpace;
  useCaseReport([!!result?.mm && !halfGrid, !!point && calibrated && direction === 'reversed' && !result?.mm, !!result?.mm && halfGrid],
    result?.mm ? coordinates(result.mm) + ' mm' : point ? '毫米输出已拦截' : '等待卡尺边缘');
  const to = direction === 'to-mm' ? calibratedSpace : 'Product';

  const product = <li><div><strong>产品空间 <code>Product</code></strong><span>随工件 · 模板单位</span></div>
    <span className="calibration-point" data-testid="tree-product">{coordinates(point)}</span></li>;
  const metric = <li>
    <div><strong>标定空间 <code>{calibratedSpace}</code></strong><span>固定工位 · mm</span></div>
    <span className="calibration-point" data-testid="tree-metric">{coordinates(result?.mm)}</span>
    {usesCalibratedParent && <ul>{product}</ul>}
  </li>;

  return (
    <section className="inspection-measure calibration-readout" aria-labelledby={titleId}>
      <div className="inspection-measure-head"><h4 id={titleId}>同一边缘点的坐标空间树</h4></div>
      <p>示例标定把根坐标 ({matchImage.center.x}, {matchImage.center.y}) 设为毫米原点，X 向右、Y 向下，两个方向均为 {millimetersPerPixel} mm/原图像素。</p>
      <div className="calibration-controls">
        <label className="inspection-select"><span id={titleId + '-pixel-grid'}>像素网格</span>
          <select aria-labelledby={titleId + '-pixel-grid'} value={halfGrid ? 'half' : 'original'}
            onChange={(event) => setHalfGrid(event.currentTarget.value === 'half')}>
            <option value="original">原图网格 · 520 × 296</option>
            <option value="half">半分辨率网格 · 260 × 148</option>
          </select>
        </label>
        <label className="inspection-select"><span id={titleId + '-direction'}>变换参数顺序</span>
          <select aria-labelledby={titleId + '-direction'} value={direction}
            onChange={(event) => setDirection(event.currentTarget.value as MappingDirection)}>
            <option value="to-mm">目标为标定，源为 Product</option>
            <option value="reversed">目标为 Product，源为标定</option>
          </select>
        </label>
        <label className="calibration-toggle"><input type="checkbox" checked={calibrated}
          onChange={(event) => setCalibrated(event.currentTarget.checked)} /> 本帧标定已通过校验</label>
      </div>
      <ul className="calibration-tree" aria-label="空间关系及当前边缘坐标">
        <li className="calibration-pixel"><div><strong>像素空间 <code>#</code></strong><span>当前图像网格 · px</span></div>
          <span className="calibration-point" data-testid="tree-pixel">{coordinates(result?.pixel)}</span></li>
        <li>
          <div><strong>根空间 <code>@</code></strong><span>原采集坐标</span></div>
          <span className="calibration-point" data-testid="tree-root">{coordinates(result?.root)}</span>
          <ul>{metric}{!usesCalibratedParent && product}</ul>
        </li>
      </ul>
      <p className="calibration-grid-note">半分辨率选项只模拟连续坐标的 2:1 网格映射。上方原图与卡尺取样保持原分辨率。</p>
      <div className={`inspection-decision ${result?.mm ? 'ready' : result?.reason ? 'blocked' : ''}`} aria-live="polite">
        <code className="calibration-call">{`GetTransform("${to}", "${from}")`}</code>
        {result?.mm ? (
          <p><strong data-testid="calibrated-point">{coordinates(result.mm)} mm</strong> · 输出请求号 <strong data-testid="calibrated-request">{request}</strong></p>
        ) : <p>{result?.reason ? `毫米输出已拦截。 ${result.reason}。` : '等待本帧有效边缘，毫米输出无效。'}</p>}
      </div>
    </section>
  );
}
