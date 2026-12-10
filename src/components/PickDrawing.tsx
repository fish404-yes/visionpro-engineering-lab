import { useId } from 'react';
import { baseToPixel, camera, limits, type PickInputs, type evaluatePick } from '../domain/pick';

function Plate({ ghost = false }: { ghost?: boolean }) {
  return (
    <g className={ghost ? 'plate-ghost' : 'plate-current'}>
      <path className="plate-body" d="M-48-43h120l13 13v63l-13 13H-48l-12-12v-65z" />
      <path className="plate-inner" d="M-44-34H67l9 9v53l-9 9H-44l-8-8v-55z" />
      <circle cx="-36" cy="-20" r="6" /><circle cx="63" cy="20" r="6" />
      <path d="M0 0h41m-5-4 5 4-5 4M0 0v-25m-4 5 4-5 4 5" fill="none" />
    </g>
  );
}

export function PickDrawing({ input, run }: { input: PickInputs; run: ReturnType<typeof evaluatePick> }) {
  const grid = useId();
  const arrow = useId();
  const { mark, taught, offset, scale } = input;
  const topLeft = baseToPixel({ x: limits.minX, y: limits.maxY }, scale);
  const bottomRight = baseToPixel({ x: limits.maxX, y: limits.minY }, scale);
  const point = run.candidate?.pixel;

  return (
    <svg className="pick-plot" viewBox={`0 0 ${camera.width} ${camera.height}`} role="img"
      aria-label="相机视野内的示教与当前姿态、抓取偏置向量及 Base 允许区">
      <title>相机像素坐标中的单点抓取</title>
      <defs>
        <pattern id={grid} width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" className="pick-grid" />
          <circle cx="0" cy="0" r="1" className="pick-grid-dot" />
        </pattern>
        <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0l10 5-10 5z" className="pick-arrow" />
        </marker>
      </defs>
      <rect x="0" y="0" width="640" height="480" className="pick-background" />
      <rect x="0" y="0" width="640" height="480" fill={'url(#' + grid + ')'} />
      <path d="M320 0v480M0 240h640" className="pick-centerline" />
      <rect x={topLeft.x} y={topLeft.y} width={bottomRight.x - topLeft.x} height={bottomRight.y - topLeft.y}
        rx="3" className="pick-envelope" />
      {topLeft.x >= 0 && topLeft.y >= 0 && <text x={topLeft.x + 10} y={topLeft.y + 21} className="pick-limit-label">Base XY 允许区</text>}
      <g className="pick-axis">
        <path d="M26 75V25h54m-6-5 6 5-6 5M21 69l5 6 5-6" />
        <text x="86" y="31">+u</text><text x="17" y="96">+v</text>
        <text x="489" y="29">640 × 480 px</text>
        <path d="M34 448h46m-46 0v-43m40 38 6 5-6 5m-45-42 5-6 5 6" />
        <text x="86" y="453">+X</text><text x="22" y="400">+Y</text>
      </g>
      <g transform={`translate(${taught.x} ${taught.y})`}><Plate ghost /></g>
      <path d={`M${taught.x} ${taught.y}l${offset.x} ${offset.y}`} className="teach-line" />
      <circle cx={taught.x + offset.x} cy={taught.y + offset.y} r="5" className="teach-pick" />
      {point && (
        <>
          <g transform={`translate(${mark.x} ${mark.y}) rotate(${mark.angle})`}><Plate /></g>
          <path d={`M${mark.x} ${mark.y}L${point.x} ${point.y}`} markerEnd={'url(#' + arrow + ')'} className="pick-vector" />
          <circle cx={mark.x} cy={mark.y} r="5" className="current-origin" />
          <g transform={`translate(${point.x} ${point.y})`} className={run.output ? 'pick-target' : 'pick-target invalid'}>
            <circle r="10" /><path d="M-16 0h32m-16-16v32" />
          </g>
        </>
      )}
    </svg>
  );
}
