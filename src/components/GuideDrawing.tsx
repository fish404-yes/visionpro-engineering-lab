import { useId } from 'react';
import { productRoi, productToPixel, taughtPose } from '../domain/fixture-practice';
import { insideView } from '../domain/fixture-guide';
import { workpieceOutline, locatorHole } from '../domain/practice-image';
import type { Point, Pose } from '../domain/pick';

interface GuideDrawingProps {
  pose: Pose;
  target?: Point;
  window?: Point | null;
  angle?: number;
  preview?: boolean;
}

const fixed = productToPixel(productRoi, taughtPose);

export function GuideDrawing({ pose, target = productRoi, window, angle, preview }: GuideDrawingProps) {
  const grid = useId();
  const training = window === undefined;
  const center = training ? productToPixel(target, pose) : window;
  const windowAngle = angle ?? pose.angle;
  return (
    <svg className="guide-drawing" role="img" viewBox="153 69 278 182"
      aria-label={training ? '工件上的右孔、固定像素框与随动产品框' : '新工件的目标孔和当前配方窗口'}>
      <defs>
        <pattern id={grid} width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 14V0H14" fill="none" stroke="#2b465e" strokeWidth=".55" />
          <circle r=".8" fill="#56718a" />
        </pattern>
      </defs>
      <rect x="153" y="69" width="278" height="182" fill="#11263b" />
      <rect x="153" y="69" width="278" height="182" fill={'url(#' + grid + ')'} />
      <path d="M165 91V81H175M165 229v10h10M419 91V81h-10M419 229v10h-10" stroke="#7797b1" strokeWidth=".8" fill="none" />
      <g fontFamily="var(--mono)" fontSize="7.2" fill="#b3d2eb">
        <text x="180" y="89">{preview ? 'FIXTURE   /   06' : 'X   ' + pose.x.toFixed(1) + '    Y   ' + pose.y.toFixed(1) + '   px'}</text>
        <text x="403" y="89" textAnchor="end" fill="#73e5d2">{Number(pose.angle.toFixed(1))}°</text>
        <path d="M181 228v4m0-2h20m0-2v4" stroke="#b3d2eb" />
        <text x="206" y="232">20 px</text>
      </g>
      {training && pose.angle > 0 && <g transform="translate(255 146)" fill="none" stroke="#7b96ae" strokeDasharray="3 2" strokeWidth=".85">
        <polygon points={workpieceOutline} />
        <circle cx={locatorHole.x} cy={locatorHole.y} r={locatorHole.radius} />
        <path d="M-5 0H5M0-5V5" />
      </g>}
      <g transform={'translate(' + pose.x + ' ' + pose.y + ') rotate(' + pose.angle + ')'}>
        <polygon points={workpieceOutline} fill="#253c51" stroke="#58758d" strokeWidth="1.2" transform="translate(1 3)" />
        <polygon points={workpieceOutline} fill="#90acbf" stroke="#d5e6ef" strokeWidth="1" />
        <path d="M-47-27h62m-68 13v38l7 7h88l8-8v-26" stroke="#66839a" strokeWidth="1.6" fill="none" />
        <g fill="#122a40">
          <circle cx={locatorHole.x} cy={locatorHole.y} r={locatorHole.radius + 3} fill="#53728c" stroke="#aec5d4" />
          <circle cx={locatorHole.x} cy={locatorHole.y} r={locatorHole.radius} />
          <circle cx={target.x} cy={target.y} r="5.5" stroke="#eff8ff" />
        </g>
        <path d="M0 0H19l-3-2m3 2-3 2M0 0V17l-2-3m2 3 2-3" stroke="#163d61" fill="none" strokeWidth="1.2" />
        <circle r="2.2" fill="#133b5b" />
        <circle cx={target.x} cy={target.y} r="1.55" fill="#ffe794" />
      </g>
      {training && <rect x={fixed.x - 17} y={fixed.y - 12} width="34" height="24" stroke="#ffab74"
        strokeDasharray="3 2" fill="#fca463" fillOpacity=".06" strokeWidth="1.5" />}
      {center && insideView(center) && <g transform={'translate(' + center.x + ' ' + center.y + ') rotate(' + windowAngle + ')'}>
        <rect x="-17" y="-12" width="34" height="24" stroke="#064838" fill="none" strokeWidth="2.6" />
        <rect x="-17" y="-12" width="34" height="24" stroke="#50f4c5" fill="#29e4b0" fillOpacity=".11" strokeWidth="1.3" />
        <path d="M-8 0H-3M3 0H8M0-8V-3M0 3V8" stroke="#36f4bd" />
      </g>}
    </svg>
  );
}
