import { useId, useMemo, type ReactNode } from 'react';
import {
  matchImage, patternOrigins, type PatternOrigin, type TrainRegion, trainRegions, matchScenes, type MatchScene,
  type evaluateMatch, insideSearch,
} from '../domain/pmalign-practice';
import type { Pose } from '../domain/pick';
import { GrayCanvas } from './GrayCanvas';
import {
  decoyWorkpieceOutline, locatorHole, makeGrayImage, testHole, workpieceOutline,
} from '../domain/practice-image';
import '../styles/pmalign-practice.css';

function Frame({ label, children, pixels }: { label: string; children: ReactNode; pixels?: Uint8Array }) {
  const grid = useId();
  const { width, height } = matchImage;

  const drawing = (
    <svg className={'pma-frame' + (pixels ? ' pma-gray-frame' : '')} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <defs><pattern id={grid} width="26" height="26" patternUnits="userSpaceOnUse">
        <path className="pma-grid-line" d="M26 0H0V26" />
        <circle className="pma-grid-point" cx="0" cy="0" r="1" />
      </pattern></defs>
      {!pixels && <>
        <rect width={width} height={height} className="pma-frame-bg" />
        <rect width={width} height={height} fill={`url(#${grid})`} />
        <path className="pma-frame-cross" d="M260 0v296M0 148h520" />
      </>}
      <path className="pma-image-axes" d="M23 56V25h37m-5-4 5 4-5 4M19 51l4 5 4-5" />
      <text x="66" y="30">u</text><text x="15" y="76">v</text>
      {children}
    </svg>
  );
  return pixels ? <div className="gray-image"><GrayCanvas pixels={pixels} />{drawing}</div> : drawing;
}

export function PartOutline({ part, origin, faint, decoy, rasterOverlay }: {
  part: Pose; origin?: PatternOrigin; faint?: boolean; decoy?: boolean; rasterOverlay?: boolean;
}) {
  const offset = origin ? patternOrigins[origin].offset : undefined;
  return (
    <g className={faint ? 'pma-part faint' : 'pma-part'} transform={`translate(${part.x} ${part.y}) rotate(${part.angle})`}>
      {!rasterOverlay && <>
        <polygon className="pma-part-edge" points={decoy ? decoyWorkpieceOutline : workpieceOutline} />
        <path d="M-47-27h62m-68 13v38l7 7h88l8-8v-26" className="pma-part-inset" />
        <circle className="pma-hole" cx={locatorHole.x} cy={locatorHole.y} r={locatorHole.radius} />
        <circle className="pma-hole" cx={testHole.x} cy={testHole.y} r={decoy ? 9 : testHole.radius} />
      </>}
      {offset && (
        <g className="pma-origin-mark" transform={`translate(${offset.x} ${offset.y})`}>
          <circle r="5" />
          <path d="M-10 0H35m-6-4 6 4-6 4M0-10v31m-4-5 4 5 4-5" />
        </g>
      )}
    </g>
  );
}

export function TrainingFrame({ region, origin }: { region: TrainRegion; origin: PatternOrigin }) {
  const bounds = trainRegions[region];
  return (
    <Frame label={`训练图，训练区域为${bounds.label}，模板原点为${patternOrigins[origin].label}`}>
      <rect x={bounds.x} y={bounds.y} width={bounds.width} height={bounds.height} rx="3" className="pma-train-border" />
      <text x={bounds.x + 3} y={bounds.y - 7} className="pma-train-label">TrainRegion</text>
      <PartOutline part={{ ...matchImage.center, angle: 0 }} origin={origin} />
    </Frame>
  );
}

export function SearchFrame({ scene, origin, match }: { scene: MatchScene; origin: PatternOrigin; match: ReturnType<typeof evaluateMatch> }) {
  const { bounds, accepted } = match;
  const parts: (Pose & { name: string; decoy?: boolean })[] = matchScenes[scene].parts;
  const pixels = useMemo(() => makeGrayImage(parts), [parts]);
  return (
    <Frame label={`运行图，${matchScenes[scene].label}，显示搜索窗口和候选工件`} pixels={pixels}>
      <rect x={bounds.x} y={bounds.y} width={bounds.width} height={bounds.height} rx="3" className="pma-search-border" />
      <text x={bounds.x + 4} y={bounds.y - 7} className="pma-search-label">SearchRegion</text>
      {parts.map((part) => (
        <PartOutline key={part.name} part={part} rasterOverlay faint={!insideSearch(part, bounds)}
          origin={accepted?.name === part.name ? origin : undefined} />
      ))}
    </Frame>
  );
}
