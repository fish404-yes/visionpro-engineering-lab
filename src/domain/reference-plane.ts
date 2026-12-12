import { cells, inspectHeight, scanCalibration } from './height-map.ts';

interface Sample {
  x: number;
  y: number;
  z: number;
}

interface Plane {
  a: number;
  b: number;
  c: number;
}

export function planeZ(plane: Plane, point: { x: number; y: number }) {
  return plane.a * point.x + plane.b * point.y + plane.c;
}

// Minimize vertical residuals in an axis-aligned height grid, with a normal pointing towards +Z.
export function fitReferencePlane(points: readonly Sample[]) {
  if (points.length < 3) return null;
  const mean = (axis: keyof Sample) => points.reduce((sum, point) => sum + point[axis], 0) / points.length;
  const meanX = mean('x'), meanY = mean('y'), meanZ = mean('z');
  let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0;
  for (const point of points) {
    const x = point.x - meanX;
    const y = point.y - meanY;
    const z = point.z - meanZ;
    xx += x * x;
    xy += x * y;
    yy += y * y;
    xz += x * z;
    yz += y * z;
  }
  const determinant = xx * yy - xy * xy;
  if (!(determinant > 1e-10 * (xx + yy) ** 2)) return null;
  const a = (yy * xz - xy * yz) / determinant;
  const b = (xx * yz - xy * xz) / determinant;
  const plane = { a, b, c: meanZ - a * meanX - b * meanY };
  const sumSquares = points.reduce((sum, point) => sum + (point.z - planeZ(plane, point)) ** 2, 0);
  const rms = Math.sqrt(sumSquares / points.length);
  return Number.isFinite(rms) ? { ...plane, rms } : null;
}

export const samplingPatterns = {
  distributed: { label: '分散取基材', rows: [-8, 0, 8], columns: [-16, -8, 0, 8, 16] },
  mixed: { label: '范围过大，混入胶路', rows: [-12, -8, 0, 8, 12], columns: [-16, -8, 0, 8, 16] },
  bead: { label: '只取胶顶', rows: [-12, 12], columns: [-16, -8, 0, 8, 16] },
  narrow: { label: '集中在小块基材', rows: [-4, 0, 4], columns: [-8, -4, 0, 4, 8] },
  line: { label: '仅取单行', rows: [0], columns: [-16, -8, 0, 8, 16] },
};

export interface PlaneSettings {
  cell: typeof cells[number];
  pattern: keyof typeof samplingPatterns;
  slopeX: number;
  slopeY: number;
  probeColumn: number;
  spike: boolean;
  excludeCenter: boolean;
}

export const initialPlaneSettings: PlaneSettings = {
  cell: cells[0], pattern: 'distributed', slopeX: 0, slopeY: -10,
  probeColumn: 0, spike: false, excludeCenter: false,
};

export const planeLimits = { count: 6, spanX: 5, spanY: 4, rms: 0.03, checkError: 0.04 };

function sampleCell(settings: PlaneSettings, column: number, row: number) {
  const u = settings.cell.u + column;
  const v = settings.cell.v + row;
  const source = inspectHeight({ u, v });
  const x = column * scanCalibration.dx;
  const y = row * scanCalibration.dy;
  const center = column === 0 && row === 0;
  const tilt = (settings.slopeX * x + settings.slopeY * y) / 100;
  const spike = settings.spike && center ? 0.25 : 0;
  const z = source?.z == null ? null : source.z + tilt + spike;
  return { x, y, z, u, v, center, missing: source?.missing };
}

type GridSample = ReturnType<typeof sampleCell>;

function validSample(point: GridSample): point is GridSample & Sample {
  return point.z !== null && Number.isFinite(point.z);
}

function span(points: Sample[], axis: 'x' | 'y') {
  if (!points.length) return 0;
  const coordinates = points.map((point) => point[axis]);
  return Math.max(...coordinates) - Math.min(...coordinates);
}

export function inspectPlane(settings: PlaneSettings) {
  const { rows, columns } = samplingPatterns[settings.pattern];
  const sites = rows.flatMap((row) => columns.map((column) => sampleCell(settings, column, row)));
  const used = sites.filter(validSample).filter((point) => !(settings.excludeCenter && point.center));
  const checks = [-10, 10].flatMap((row) => [-12, 12].map((column) => sampleCell(settings, column, row)));
  const profile = Array.from({ length: 27 }, (_, i) => sampleCell(settings, settings.probeColumn, i - 13));
  const probe = profile[1]; // Upper straight bead, twelve rows above the cell center.
  const spanX = span(used, 'x'), spanY = span(used, 'y');
  const fit = fitReferencePlane(used);
  const checkError = fit && checks.every(validSample)
    ? Math.max(...checks.map((point) => Math.abs(point.z - planeZ(fit, point)))) : null;
  const diagnostic = { sites, used, checks, profile, probe, fit, spanX, spanY, checkError };

  let reason = '';
  if (!fit) reason = '取样不足或 XY 共线，无法确定平面';
  else if (used.length < planeLimits.count) reason = '有效取样点不足';
  else if (spanX < planeLimits.spanX || spanY < planeLimits.spanY) reason = '基材取样跨度不足，扩大 X、Y 覆盖范围';
  else if (fit.rms > planeLimits.rms) reason = '拟合残差超限，检查胶路或毛刺是否混入';
  else if (checkError === null || checkError > planeLimits.checkError) reason = '独立基材点复核失败，检查是否选错表面';

  if (reason || !fit) return { ...diagnostic, reason, baseZ: null, height: null };
  const baseZ = planeZ(fit, probe);
  if (probe.z === null) {
    const fault = probe.missing === 'code' ? '缺测码' : '掩膜无效';
    return { ...diagnostic, baseZ, reason: '基准通过，胶顶' + fault + '，请换列取样', height: null };
  }
  const deltaZ = probe.z - baseZ;
  const normal = deltaZ / Math.hypot(fit.a, fit.b, 1);
  return { ...diagnostic, baseZ, reason, height: { deltaZ, normal } };
}

export type PlaneReport = ReturnType<typeof inspectPlane>;
