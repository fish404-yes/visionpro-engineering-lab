import { rotateOffset, type Point, type Pose } from './pick.ts';

export const taughtPose: Pose = { x: 255, y: 146, angle: 0 };
export const productRoi = { x: 32, y: 14, width: 34, height: 24 };

export const fixturePresets = {
  taught: { title: '示教位', delta: { x: 0, y: 0, angle: 0 } },
  rotated: { title: '仅旋转', delta: { x: 0, y: 0, angle: 30 } },
  moved: { title: '平移并旋转', delta: { x: 65, y: 24, angle: 30 } },
} as const;

export function productToPixel(point: Point, pose: Pose): Point {
  const rotated = rotateOffset(point, pose.angle);
  return { x: pose.x + rotated.x, y: pose.y + rotated.y };
}

export function pixelToProduct(point: Point, pose: Pose): Point {
  return rotateOffset({ x: point.x - pose.x, y: point.y - pose.y }, -pose.angle);
}

const halfWidth = productRoi.width / 2;
const halfHeight = productRoi.height / 2;
const corners = [
  { x: productRoi.x - halfWidth, y: productRoi.y - halfHeight },
  { x: productRoi.x + halfWidth, y: productRoi.y - halfHeight },
  { x: productRoi.x + halfWidth, y: productRoi.y + halfHeight },
  { x: productRoi.x - halfWidth, y: productRoi.y + halfHeight },
];

const fixedRoi = corners.map((point) => productToPixel(point, taughtPose));
const fixedCenter = productToPixel(productRoi, taughtPose);

export function evaluateFixture(delta: Pose, valid: boolean) {
  const pose = { x: taughtPose.x + delta.x, y: taughtPose.y + delta.y, angle: delta.angle };
  const hole = productToPixel(productRoi, pose);
  const fixedCoversHole = Math.abs(hole.x - fixedCenter.x) <= halfWidth && Math.abs(hole.y - fixedCenter.y) <= halfHeight;
  const followingRoi = valid ? corners.map((point) => productToPixel(point, pose)) : null;
  return { pose, hole, fixedRoi, fixedCoversHole, followingRoi };
}
