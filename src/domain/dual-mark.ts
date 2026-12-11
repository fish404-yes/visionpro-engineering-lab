import {
  defaultInputs, evaluatePick, inImage, limits, rotateOffset, wrapAngle, type Point, type Pose,
} from './pick.ts';

export const taughtSpacing = 120;
export const spacingTolerance = 6;
export const taughtMidpoint = defaultInputs.taught;
export const taughtDirection = 12;
export const taughtGrip = {
  x: taughtMidpoint.x + defaultInputs.offset.x,
  y: taughtMidpoint.y + defaultInputs.offset.y,
};

export function placeMarks(center: Point, direction: number, spacing: number) {
  const offset = rotateOffset({ x: spacing / 2, y: 0 }, direction);
  return {
    a: { x: center.x - offset.x, y: center.y - offset.y },
    b: { x: center.x + offset.x, y: center.y + offset.y },
  };
}

export const taughtMarks = placeMarks(taughtMidpoint, taughtDirection, taughtSpacing);

export interface MarkReading {
  point: Point;
  identity: 'A' | 'B';
  request: number;
  score: number;
}

interface PairGeometry {
  middle: Point;
  angle: number | null;
  spacing: number;
}

function describePair(a: Point, b: Point): PairGeometry {
  const x = b.x - a.x;
  const y = b.y - a.y;
  const spacing = Math.hypot(x, y);
  return {
    middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    angle: spacing > 0 ? wrapAngle(Math.atan2(y, x) * 180 / Math.PI) : null,
    spacing,
  };
}

const reference = describePair(taughtMarks.a, taughtMarks.b);

interface DualMarkResult {
  observed: PairGeometry | null;
  relative: { translation: Point; angle: number } | null;
  grip: Point | null;
  output: Pose | null;
  reason: string | null;
}

export function evaluateDualMark(
  a: MarkReading | null, b: MarkReading | null, request: number, ready: boolean,
): DualMarkResult {
  const observed = a && b && [a.point.x, a.point.y, b.point.x, b.point.y].every(Number.isFinite)
    ? describePair(a.point, b.point) : null;
  const rejected = { observed, relative: null, grip: null, output: null };
  if (!a || !b) return { ...rejected, reason: '单点漏检，当前帧必须同时取得 A 与 B' };
  if (!Number.isSafeInteger(request) || request < 0 || a.request !== request || b.request !== request) {
    return { ...rejected, reason: 'A、B 必须来自当前同一采集请求' };
  }
  if (a.identity !== 'A' || b.identity !== 'B') return { ...rejected, reason: '点序颠倒或身份不符，无法确认为 A → B' };
  if (!inImage(a.point) || !inImage(b.point)) return { ...rejected, reason: 'Mark 坐标无效或位于视野外' };
  if (![a.score, b.score].every((score) => score >= limits.minScore && score <= 1)) {
    return { ...rejected, reason: '单个 Mark 的分数低于门限或无效' };
  }
  if (!observed || observed.angle === null || Math.abs(observed.spacing - reference.spacing) > spacingTolerance + 1e-9) {
    return { ...rejected, reason: '间距异常，超出示教间距 ±6 px 或两点重合' };
  }

  const angle = wrapAngle(observed.angle - (reference.angle ?? taughtDirection));
  const translation = { x: observed.middle.x - reference.middle.x, y: observed.middle.y - reference.middle.y };
  // The existing pick solver rotates the taught grip offset by the current relative angle.
  const run = evaluatePick({
    ...defaultInputs,
    mark: { ...observed.middle, angle },
    taught: reference.middle,
    score: Math.min(a.score, b.score),
    ready,
  });
  return {
    observed, relative: { translation, angle }, grip: run.candidate?.pixel ?? null, output: run.output,
    reason: run.checks.find(({ passed }) => passed === false)?.error ?? null,
  };
}
