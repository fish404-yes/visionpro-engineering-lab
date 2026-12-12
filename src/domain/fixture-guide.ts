import { fixturePresets, productToPixel, taughtPose } from './fixture-practice.ts';
import type { Point, Pose } from './pick.ts';

export function motionAt(percent: number): Pose {
  const { x, y, angle } = fixturePresets.moved.delta;
  const t = percent / 100;
  return { x: t * x, y: t * y, angle: t * angle };
}

export const target = { x: 50, y: 20 };
export const challengePoses = [
  taughtPose,
  { x: 320, y: 170, angle: 45 },
] as const;

export interface RepairRecipe {
  x: string;
  y: string;
  space: string;
  onMiss: string;
}

export function readCenter(recipe: RepairRecipe, pose: Pose) {
  const point = { x: Number(recipe.x), y: Number(recipe.y) };
  if (!recipe.x.trim() || !recipe.y.trim() || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  return recipe.space === 'Product' ? productToPixel(point, pose) : point;
}

export function checkRepair(recipe: RepairRecipe) {
  const positions = challengePoses.map((pose) => {
    const center = readCenter(recipe, pose);
    const hole = productToPixel(target, pose);
    return center ? Math.hypot(hole.x - center.x, hole.y - center.y) : null;
  });
  const aligned = positions.every((error) => error !== null && error < 1e-6);
  const blocked = recipe.onMiss === 'stop';
  return { positions, aligned, blocked, passed: aligned && blocked };
}

export function insideView(point: Point | null) {
  return point && point.x >= 155 && point.x <= 429 && point.y >= 72 && point.y <= 249;
}
