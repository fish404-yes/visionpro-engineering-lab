import { camera, defaultInputs, inImage, limits, pixelToBase, type Point } from './pick.ts';

export interface CalibrationPair {
  pixel: Point;
  base: Point;
}

interface AffineMap {
  x: [number, number, number];
  y: [number, number, number];
}

export function mapCalibrationPoint(map: AffineMap, pixel: Point): Point {
  return {
    x: map.x[0] * pixel.x + map.x[1] * pixel.y + map.x[2],
    y: map.y[0] * pixel.x + map.y[1] * pixel.y + map.y[2],
  };
}

export function measureCalibrationError(map: AffineMap, pair: CalibrationPair) {
  const predicted = mapCalibrationPoint(map, pair.pixel);
  return Math.hypot(predicted.x - pair.base.x, predicted.y - pair.base.y);
}

export function fitAffine(pairs: readonly CalibrationPair[]) {
  if (pairs.length < 3 || !pairs.every(({ pixel, base }) =>
    [pixel.x, pixel.y, base.x, base.y].every(Number.isFinite))) return null;

  const mean = (space: 'pixel' | 'base', axis: 'x' | 'y') =>
    pairs.reduce((sum, pair) => sum + pair[space][axis], 0) / pairs.length;
  const u0 = mean('pixel', 'x'), v0 = mean('pixel', 'y');
  const x0 = mean('base', 'x'), y0 = mean('base', 'y');
  let uu = 0, uv = 0, vv = 0, ux = 0, vx = 0, uy = 0, vy = 0;
  for (const { pixel, base } of pairs) {
    const u = pixel.x - u0, v = pixel.y - v0;
    const x = base.x - x0, y = base.y - y0;
    uu += u * u; uv += u * v; vv += v * v;
    ux += u * x; vx += v * x; uy += u * y; vy += v * y;
  }
  const determinant = uu * vv - uv * uv;
  if (!(determinant > 1e-10 * (uu + vv) ** 2)) return null;

  const xU = (vv * ux - uv * vx) / determinant;
  const xV = (uu * vx - uv * ux) / determinant;
  const yU = (vv * uy - uv * vy) / determinant;
  const yV = (uu * vy - uv * uy) / determinant;
  const area = xU * yV - xV * yU;
  if (!(Math.abs(area) > 1e-10 * (xU ** 2 + xV ** 2 + yU ** 2 + yV ** 2))) return null;

  const map: AffineMap = { x: [xU, xV, x0 - xU * u0 - xV * v0], y: [yU, yV, y0 - yU * u0 - yV * v0] };
  const residuals = pairs.map((pair) => measureCalibrationError(map, pair));
  if (!residuals.every(Number.isFinite)) return null;
  return { map, residuals, rms: Math.sqrt(residuals.reduce((sum, error) => sum + error ** 2, 0) / residuals.length) };
}

export const calibrationCoverage = { minU: 200, maxU: 440, minV: 145, maxV: 335 };
export const trainingLimitMm = 0.35;
export const independentLimitMm = 0.5;
export const standardProbe = { x: 390, y: 205 };
export const outsideProbe = { x: 455, y: 245 };

export const calibrationScenes = {
  standard: '标准九点', mismatched: '2、8 号点错配', 'plane-shift': '改变工作平面',
  extrapolation: '工作区外推', collinear: '九点共线',
} as const;
export type CalibrationScene = keyof typeof calibrationScenes;

function syntheticBase(pixel: Point): Point {
  const base = pixelToBase(pixel, defaultInputs.scale);
  return { x: base.x + 0.012 * (pixel.y - camera.anchor.y), y: base.y + 0.008 * (pixel.x - camera.anchor.x) };
}

export function calibrationPoints(scene: CalibrationScene) {
  const grid = [145, 240, 335].flatMap((y) => [200, 320, 440].map((x) => ({ x, y })));
  const pixels = scene === 'collinear' ? grid.map((_, index) => ({ x: 180 + index * 35, y: 240 })) : grid;
  const training = pixels.map((pixel, index) => {
    const baseIndex = scene === 'mismatched' && (index === 1 || index === 7) ? 8 - index : index;
    return { pixel, base: syntheticBase(pixels[baseIndex]), baseIndex: baseIndex + 1 };
  });
  const independent = [{ x: 250, y: 185 }, { x: 400, y: 300 }].map((pixel) => {
    const base = syntheticBase(pixel);
    return { pixel, base: scene === 'plane-shift' ? { x: base.x + 1.2, y: base.y - 0.8 } : base };
  });
  return { training, independent };
}

export function judgeCalibration(
  fit: ReturnType<typeof fitAffine>, independent: readonly CalibrationPair[], probe: Point, verified: boolean, fresh: boolean,
) {
  const predicted = fit ? mapCalibrationPoint(fit.map, probe) : null;
  const errors = fit && verified ? independent.map((point) => measureCalibrationError(fit.map, point)) : null;
  const result = { predicted, errors, output: null };
  if (!fit || !predicted) return { ...result, reason: '没有有效的拟合变换' };
  if (fit.residuals.some((error) => error > trainingLimitMm)) return { ...result, reason: '训练点残差超限，检查像素与 Base 点号是否对应' };
  if (!errors?.length) return { ...result, reason: '等待独立检验点验收' };
  if (errors.some((error) => !Number.isFinite(error) || error > independentLimitMm)) {
    return { ...result, reason: '独立检验误差超限，复核测量平面与标定版本' };
  }
  const { minU, maxU, minV, maxV } = calibrationCoverage;
  if (!inImage(probe) || probe.x < minU || probe.x > maxU || probe.y < minV || probe.y > maxV) {
    return { ...result, reason: '试跑点超出已验收的图像工作区，禁止外推发布' };
  }
  if (predicted.x < limits.minX || predicted.x > limits.maxX || predicted.y < limits.minY || predicted.y > limits.maxY) {
    return { ...result, reason: '预测目标超出 Base XY 允许范围' };
  }
  if (!fresh) return { ...result, reason: '当前图像请求或标定版本不匹配' };
  return { predicted, errors, output: predicted, reason: null };
}
