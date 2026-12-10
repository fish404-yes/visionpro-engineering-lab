import { productRoi } from './fixture-practice.ts';
import { matchImage, patternOrigins } from './pmalign-practice.ts';
import type { Point, Pose } from './pick.ts';

export type ImagePart = Pose & { decoy?: boolean };

const start = [[-53, -37]] as const;
const notch = [[23, -37], [23, -24], [45, -24], [59, -10]] as const;
const straight = [[45, -37], [59, -23]] as const;
const end = [[59, 25], [46, 39], [-52, 39], [-64, 27], [-64, -25]] as const;
const partOutline = [...start, ...notch, ...end];
const decoyOutline = [...start, ...straight, ...end];

export const workpieceOutline = partOutline.map((point) => point.join(',')).join(' ');
export const decoyWorkpieceOutline = decoyOutline.map((point) => point.join(',')).join(' ');
export const locatorHole = { ...patternOrigins.hole.offset, radius: 9 };
export const testHole = { x: productRoi.x, y: productRoi.y, radius: 5 };

function contains(outline: ReadonlyArray<readonly [number, number]>, x: number, y: number) {
  let inside = false;
  for (let i = 0; i < outline.length; i++) {
    const [ax, ay] = outline[i];
    const [bx, by] = outline[(i + 1) % outline.length];
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside;
}

export function makeGrayImage(parts: readonly ImagePart[]) {
  const { width, height } = matchImage;
  const pixels = new Uint8Array(width * height).fill(56);
  for (const part of parts) {
    const radians = part.angle * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const outline = part.decoy ? decoyOutline : partOutline;
    const holeRadius = part.decoy ? 9 : testHole.radius;
    const minX = Math.max(0, Math.floor(part.x - 80));
    const minY = Math.max(0, Math.floor(part.y - 80));
    const maxX = Math.min(width, Math.ceil(part.x + 80));
    const maxY = Math.min(height, Math.ceil(part.y + 80));
    for (let row = minY; row < maxY; row++) {
      for (let col = minX; col < maxX; col++) {
        const dx = col + 0.5 - part.x;
        const dy = row + 0.5 - part.y;
        const x = cos * dx + sin * dy;
        const y = -sin * dx + cos * dy;
        if (!contains(outline, x, y)) continue;
        const inLocator = (x - locatorHole.x) ** 2 + (y - locatorHole.y) ** 2 < locatorHole.radius ** 2;
        const inTestHole = (x - testHole.x) ** 2 + (y - testHole.y) ** 2 < holeRadius ** 2;
        pixels[row * width + col] = inLocator || inTestHole ? 40 : 208;
      }
    }
  }
  return pixels;
}

export function readGray(pixels: Uint8Array, point: Point): number | null {
  const col = point.x - 0.5;
  const row = point.y - 0.5;
  const { width, height } = matchImage;
  if (col < 0 || row < 0 || col >= width - 1 || row >= height - 1) return null;

  const x = Math.floor(col);
  const y = Math.floor(row);
  const fx = col - x;
  const fy = row - y;
  const index = y * width + x;
  const top = pixels[index] * (1 - fx) + pixels[index + 1] * fx;
  const bottom = pixels[index + width] * (1 - fx) + pixels[index + width + 1] * fx;
  return top * (1 - fy) + bottom * fy;
}
