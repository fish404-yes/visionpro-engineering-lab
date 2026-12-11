export interface Point {
  x: number;
  y: number;
}
export interface Pose extends Point {
  angle: number;
}

export interface PickInputs {
  mark: Pose;
  taught: Point;
  offset: Point;
  scale: number;
  score: number;
  found: boolean;
  fresh: boolean;
  ready: boolean;
}

export const camera = { width: 640, height: 480, anchor: { x: 320, y: 240 } };
export const baseAnchor = { x: 500, y: 200 };
export const limits = { minX: 470, maxX: 530, minY: 175, maxY: 225, maxAngle: 45, minScore: 0.75 };

export const defaultInputs: PickInputs = {
  mark: { x: 356, y: 219, angle: 24 },
  taught: { x: 294, y: 252 },
  offset: { x: 57, y: 22 },
  scale: 0.2,
  score: 0.93,
  found: true,
  fresh: true,
  ready: true,
};

export function wrapAngle(degrees: number): number {
  return (((degrees + 180) % 360 + 360) % 360) - 180;
}

export function rotateOffset(offset: Point, angle: number): Point {
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { x: cos * offset.x - sin * offset.y, y: sin * offset.x + cos * offset.y };
}

export function pixelToBase(pixel: Point, scale: number): Point {
  return {
    x: baseAnchor.x + (pixel.x - camera.anchor.x) * scale,
    y: baseAnchor.y - (pixel.y - camera.anchor.y) * scale,
  };
}

export function baseToPixel(base: Point, scale: number): Point {
  return {
    x: camera.anchor.x + (base.x - baseAnchor.x) / scale,
    y: camera.anchor.y - (base.y - baseAnchor.y) / scale,
  };
}

export function inImage(point: Point): boolean {
  return point.x >= 0 && point.x < camera.width && point.y >= 0 && point.y < camera.height;
}

interface Candidate {
  rotated: Point;
  pixel: Point;
  fromTeach: Point;
  base: Pose;
}

function computeCandidate({ mark, taught, offset, scale }: PickInputs): Candidate {
  const rotated = rotateOffset(offset, mark.angle);
  const pixel = { x: mark.x + rotated.x, y: mark.y + rotated.y };
  const taughtPick = { x: taught.x + offset.x, y: taught.y + offset.y };
  return {
    rotated,
    pixel,
    fromTeach: { x: pixel.x - taughtPick.x, y: pixel.y - taughtPick.y },
    base: { ...pixelToBase(pixel, scale), angle: wrapAngle(-mark.angle) },
  };
}

export function evaluatePick(input: PickInputs) {
  const { mark, taught, offset, scale, score } = input;
  const finite = [mark.x, mark.y, mark.angle, taught.x, taught.y, offset.x, offset.y, scale].every(Number.isFinite);
  const calibrated = finite && scale > 0;
  const candidate = calibrated && input.found ? computeCandidate(input) : null;
  const base = candidate?.base;
  const checks = [
    { id: 'pose', passed: input.found, label: '当前帧有匹配姿态', error: '未定位到模板' },
    { id: 'frame', passed: input.fresh, label: '帧号与请求一致', error: '帧号不匹配或结果过期' },
    { id: 'score', passed: Number.isFinite(score) && score >= limits.minScore && score <= 1,
      label: '匹配分数 ≥ 0.75', error: '分数低于门限或无效' },
    { id: 'calibration', passed: calibrated, label: '标定比例与输入有效', error: '标定比例或输入无效' },
    { id: 'image', passed: candidate ? inImage(mark) && inImage(candidate.pixel) : null,
      label: '定位点与抓取点位于视野内', error: '定位点或抓取点超出视野' },
    { id: 'workspace',
      passed: base ? base.x >= limits.minX && base.x <= limits.maxX && base.y >= limits.minY && base.y <= limits.maxY : null,
      label: 'Base XY 位于允许范围', error: '抓取位置超出 Base XY 允许范围' },
    { id: 'yaw', passed: base ? Math.abs(base.angle) <= limits.maxAngle : null,
      label: 'Base 偏航角在 ±45° 内', error: '偏航角超出 ±45°' },
    { id: 'ready', passed: input.ready, label: '工位请求已就绪', error: '工位握手未就绪' },
  ];

  const output = candidate && checks.every(({ passed }) => passed === true) ? candidate.base : null;
  return { candidate, checks, output };
}

export const exercises = [
  { id: 'nominal', title: '正常抓取', description: '使所有校验通过，生成一组模拟 Base 坐标。' },
  { id: 'bounds', title: '拦截越界', description: '保持抓取点在相机视野中，单独触发 Base XY 越界。' },
  { id: 'stale', title: '拦截旧帧', description: '保留一个正常姿态，模拟视觉帧与 PLC 请求不匹配。' },
] as const;
export type ExerciseId = typeof exercises[number]['id'];

export function getExerciseCredit(run: ReturnType<typeof evaluatePick>): ExerciseId | null {
  if (run.output) return 'nominal';

  const failed = run.checks.filter(({ passed }) => passed !== true);
  if (failed.length === 1 && failed[0].id === 'workspace') return 'bounds';
  if (failed.length === 1 && failed[0].id === 'frame') return 'stale';
  return null;
}
