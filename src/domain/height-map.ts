export interface PixelIndex {
  u: number;
  v: number;
}

export const rangeGrid = { width: 144, height: 88 };
export const grayViews = {
  aligned: { ...rangeGrid, u0: 0, v0: 0 },
  cropped: { width: 134, height: 82, u0: 5, v0: 3 },
};
export type GrayView = keyof typeof grayViews;

export const scanCalibration = {
  x0: 10, y0: 20, z0: -1,
  dx: 0.20, dy: 0.30, dz: 0.001,
};

export const missingCode = 65535;
export const heightPresets = {
  bead: { u: 40, v: 13, label: '1 号胶路' },
  substrate: { u: 104, v: 25, label: '2 号基材' },
  missing: { u: 40, v: 51, label: '3 号缺测码' },
  masked: { u: 104, v: 51, label: '4 号掩膜无效' },
  zero: { u: 8, v: 8, label: '原始码 0' },
};

export const cells = [
  { u: 40, v: 25, id: 1 }, { u: 104, v: 25, id: 2 },
  { u: 40, v: 63, id: 3 }, { u: 104, v: 63, id: 4 },
];

export const cellShape = { halfWidth: 5.2, halfHeight: 4.2, radius: 1.4, beadInset: 0.65, beadHalfWidth: 0.28 };

function contains({ width, height }: typeof rangeGrid, { u, v }: PixelIndex) {
  return Number.isInteger(u) && Number.isInteger(v) && u >= 0 && v >= 0 && u < width && v < height;
}

export function grayToRange(pixel: PixelIndex, view: GrayView) {
  const grid = grayViews[view];
  if (!contains(grid, pixel)) return null;
  return { u: pixel.u + grid.u0, v: pixel.v + grid.v0 };
}

export function rangeToGray(pixel: PixelIndex, view: GrayView) {
  const grid = grayViews[view];
  const local = { u: pixel.u - grid.u0, v: pixel.v - grid.v0 };
  return contains(grid, local) ? local : null;
}

function cellDistance({ u, v }: PixelIndex, center: PixelIndex) {
  // Rounded rectangle signed distance, using physical spacing to generate the fixture sample.
  const { halfWidth, halfHeight, radius } = cellShape;
  const x = Math.abs(u - center.u) * scanCalibration.dx - (halfWidth - radius);
  const y = Math.abs(v - center.v) * scanCalibration.dy - (halfHeight - radius);
  return Math.hypot(Math.max(0, x), Math.max(0, y)) + Math.min(Math.max(x, y), 0) - radius;
}

function inPatch(a: PixelIndex, b: PixelIndex, columns: number, rows: number) {
  return Math.abs(a.u - b.u) <= columns && Math.abs(a.v - b.v) <= rows;
}

export function sampleRange(pixel: PixelIndex) {
  if (!contains(rangeGrid, pixel)) return null;
  const cell = cells.find((center) => cellDistance(pixel, center) <= 0);
  const onBead = cell && Math.abs(cellDistance(pixel, cell) + cellShape.beadInset) <= cellShape.beadHalfWidth;
  const fixtureRecess = inPatch(pixel, heightPresets.zero, 2, 1);
  const raw = inPatch(pixel, heightPresets.missing, 3, 1) ? missingCode
    : fixtureRecess ? 0 : onBead ? 1420 : cell ? 1000 : 520;
  const visible = !inPatch(pixel, heightPresets.masked, 3, 1);
  // Gray intensity describes reflectance. An invalid height can still have usable intensity.
  const texture = (pixel.u * 3 + pixel.v * 5) % 13 - 6;
  const gray = (fixtureRecess ? 115 : onBead ? 79 : cell ? 174 : 40) + texture;
  return { raw, visible, gray, cell: cell?.id ?? null };
}

export function inspectHeight(pixel: PixelIndex, calibration = scanCalibration) {
  const sample = sampleRange(pixel);
  if (!sample) return null;
  const { x0, y0, z0, dx, dy, dz } = calibration;
  const x = x0 + pixel.u * dx;
  const y = y0 + pixel.v * dy;
  const missing = !sample.visible ? 'mask' : sample.raw === missingCode ? 'code' : null;
  const z = missing === null ? z0 + sample.raw * dz : null;
  return { ...sample, x, y, z, missing } as const;
}
