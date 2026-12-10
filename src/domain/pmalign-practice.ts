import { rotateOffset, type Point, type Pose } from './pick.ts';

export const matchImage = { width: 520, height: 296, center: { x: 260, y: 148 } };

export const trainRegions = {
  full: { label: '完整特征', x: 179, y: 92, width: 162, height: 112 },
  edge: { label: '只取长边', x: 214, y: 104, width: 82, height: 15 },
  blank: { label: '空白区', x: 37, y: 36, width: 111, height: 66 },
} as const;
export type TrainRegion = keyof typeof trainRegions;
export type Training = 'untrained' | 'no-features' | Exclude<TrainRegion, 'blank'>;

export const patternOrigins = {
  center: { label: '工件中心', offset: { x: 0, y: 0 } },
  hole: { label: '定位孔心', offset: { x: -36, y: 10 } },
} as const;
export type PatternOrigin = keyof typeof patternOrigins;

interface Part extends Pose {
  name: string;
  decoy?: boolean;
  scores: { full: number; edge: number };
}

const samplePart: Part = { name: '工件 A', x: 255, y: 146, angle: 30, scores: { full: 0.96, edge: 0.85 } };
export const matchScenes = {
  normal: { label: '正常工件', parts: [samplePart] },
  weak: { label: '低分样件', parts: [{ ...samplePart, scores: { full: 0.63, edge: 0.56 } }] },
  similar: { label: '相似件', parts: [
    { ...samplePart, scores: { full: 0.94, edge: 0.86 } },
    { name: '相似件 B', x: 390, y: 186, angle: -16, decoy: true, scores: { full: 0.91, edge: 0.90 } },
  ] },
  displaced: { label: '工件偏移', parts: [{ ...samplePart, x: 450, angle: -25 }] },
} satisfies Record<string, { label: string; parts: Part[] }>;
export type MatchScene = keyof typeof matchScenes;

export const defaultSearch = { centerX: 260, width: 280, centerY: 149, height: 184 };
export const toolScoreFloor = 0.55;
export const minimumScoreGap = 0.05;
export const millimetersPerPixel = 0.2;
export type OutputSpace = 'pixel' | 'metric';

export function trainPattern(region: TrainRegion): Training {
  return region === 'blank' ? 'no-features' : region;
}

export function searchBounds(centerX: number, width: number) {
  const x = Math.max(0, centerX - width / 2);
  return {
    x,
    y: defaultSearch.centerY - defaultSearch.height / 2,
    width: Math.min(matchImage.width, centerX + width / 2) - x,
    height: defaultSearch.height,
  };
}

export function insideSearch(point: Point, bounds: ReturnType<typeof searchBounds>) {
  return point.x >= bounds.x && point.x <= bounds.x + bounds.width
    && point.y >= bounds.y && point.y <= bounds.y + bounds.height;
}

export function readPracticePose(part: Pose, origin: PatternOrigin, space: OutputSpace) {
  const offset = rotateOffset(patternOrigins[origin].offset, part.angle);
  const pixel = { x: part.x + offset.x, y: part.y + offset.y };
  const point = space === 'pixel' ? pixel : {
    x: (pixel.x - matchImage.center.x) * millimetersPerPixel,
    y: (pixel.y - matchImage.center.y) * millimetersPerPixel,
  };
  return { ...point, radians: part.angle * Math.PI / 180, degrees: part.angle };
}

export function evaluateMatch({
  training, scene, centerX, width, minScore,
}: { training: Training; scene: MatchScene; centerX: number; width: number; minScore: number }) {
  const bounds = searchBounds(centerX, width);
  const parts: Part[] = matchScenes[scene].parts;
  const inRange = parts.filter((part) => insideSearch(part, bounds));
  const candidates = training === 'full' || training === 'edge'
    ? inRange.map((part) => ({ ...part, score: part.scores[training] }))
        .filter(({ score }) => score >= toolScoreFloor).sort((a, b) => b.score - a.score)
    : [];
  const [best, second] = candidates;
  // All example scores have two decimals. Keep comparisons at the same precision.
  const gap = best && second ? Math.round((best.score - second.score) * 100) / 100 : null;

  if (training === 'untrained') return { bounds, candidates, gap, status: 'untrained', accepted: null } as const;
  if (training === 'no-features') return { bounds, candidates, gap, status: 'no-features', accepted: null } as const;
  if (!best) return { bounds, candidates, gap, status: 'no-candidate', accepted: null } as const;
  if (best.score < minScore) return { bounds, candidates, gap, status: 'low-score', accepted: null } as const;
  if (gap !== null && gap < minimumScoreGap) {
    return { bounds, candidates, gap, status: 'ambiguous', accepted: null } as const;
  }
  return { bounds, candidates, gap, status: 'accepted', accepted: best } as const;
}
