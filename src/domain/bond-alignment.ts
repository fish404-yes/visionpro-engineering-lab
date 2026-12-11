import { cameraInFlange, firstPose, movedPose, toLocal, toParent } from './eye-in-hand.ts';
import { camera, limits, wrapAngle, type Point, type Pose } from './pick.ts';

export const lowerFlange: Pose = { x: 478, y: 192, angle: -10 };
export const nominalFlange: Pose = { x: 492, y: 190, angle: 8 };
export const defaultBondTarget: Pose = { x: 515, y: 209, angle: 22 };
const partInFlange: Pose = { x: 26, y: 9, angle: 6 };
const lowerOrigin = { x: 505, y: 195 };
const lowerScale = 0.2;
const directionLength = 12;
export const bondLimit = { xy: 15, angle: 15 };
export const currentCycle = 42;

export const bondModes = {
  normal: '正常配对', 'lower-old': '下相机旧批次', 'upper-live': '上相机错用实时位姿', mirror: '下相机镜像未处理',
} as const;
export type BondMode = keyof typeof bondModes;

type Feature = { origin: Point; axis: Point };

function feature(pose: Pose): Feature {
  return { origin: { x: pose.x, y: pose.y }, axis: toParent(pose, { x: directionLength, y: 0 }) };
}

function mapFeature(f: Feature, convert: (point: Point) => Point) {
  return { origin: convert(f.origin), axis: convert(f.axis) };
}

function featurePose(f: Feature): Pose {
  return { ...f.origin, angle: wrapAngle(Math.atan2(f.axis.y - f.origin.y, f.axis.x - f.origin.x) * 180 / Math.PI) };
}

export function composeBondPose(parent: Pose, local: Pose): Pose {
  return { ...toParent(parent, local), angle: wrapAngle(parent.angle + local.angle) };
}

export function relativeBondPose(parent: Pose, child: Pose): Pose {
  return { ...toLocal(parent, child), angle: wrapAngle(child.angle - parent.angle) };
}

export function solveBond(nominal: Pose, carried: Pose, target: Pose) {
  const before = composeBondPose(nominal, carried);
  const angle = wrapAngle(target.angle - carried.angle);
  const arm = toParent({ x: 0, y: 0, angle }, carried);
  const flange = { x: target.x - arm.x, y: target.y - arm.y, angle };
  const referenceDelta = { x: target.x - before.x, y: target.y - before.y, angle: wrapAngle(target.angle - before.angle) };
  const delta = { x: flange.x - nominal.x, y: flange.y - nominal.y, angle: wrapAngle(flange.angle - nominal.angle) };
  const aligned = composeBondPose(flange, carried);
  const naive = composeBondPose({ x: nominal.x + referenceDelta.x, y: nominal.y + referenceDelta.y, angle }, carried);
  return { before, flange, referenceDelta, delta, aligned, naive, naiveError: Math.hypot(naive.x - target.x, naive.y - target.y) };
}

export function simulateBond(target: Pose, mode: BondMode) {
  // Synthetic observations are created in their own camera spaces.
  const lowerImage = mapFeature(feature(composeBondPose(lowerFlange, partInFlange)), (point) => ({
    x: camera.anchor.x - (point.x - lowerOrigin.x) / lowerScale,
    y: camera.anchor.y + (point.y - lowerOrigin.y) / lowerScale,
  }));
  const upperImage = mapFeature(feature(target), (point) => toLocal(cameraInFlange, toLocal(firstPose, point)));

  // Map both an origin and an axis point so the calibrated handedness carries through.
  const lower = featurePose(mapFeature(lowerImage, (point) => ({
    x: lowerOrigin.x + (mode === 'mirror' ? 1 : -1) * (point.x - camera.anchor.x) * lowerScale,
    y: lowerOrigin.y + (point.y - camera.anchor.y) * lowerScale,
  })));
  const upperExposure = mode === 'upper-live' ? movedPose : firstPose;
  const upper = featurePose(mapFeature(upperImage, (point) => toParent(upperExposure, toParent(cameraInFlange, point))));
  const carried = relativeBondPose(lowerFlange, lower);
  const solved = solveBond(nominalFlange, carried, upper);
  const lowerCycle = mode === 'lower-old' ? currentCycle - 1 : currentCycle;
  const base = solved.flange;
  let reason: string | null = null;
  if (lowerCycle !== currentCycle) reason = '上下相机记录不属于同一贴合周期';
  else if (mode === 'upper-live') reason = '上相机位姿未与本次曝光绑定';
  else if (mode === 'mirror') reason = '下相机轴向校验未通过';
  else if (!Number.isFinite(base.x) || !Number.isFinite(base.y) || !Number.isFinite(base.angle)
    || base.x < limits.minX || base.x > limits.maxX || base.y < limits.minY || base.y > limits.maxY) {
    reason = '末端目标超出示例 Base XY 工作区';
  } else if (Math.hypot(solved.delta.x, solved.delta.y) > bondLimit.xy || Math.abs(solved.delta.angle) > bondLimit.angle) {
    reason = '平移或转角补偿超出示例限值';
  }

  return {
    lowerImage: featurePose(lowerImage), upperImage: featurePose(upperImage), lower, upper, carried, lowerCycle,
    ...solved, reason, output: reason ? null : solved.delta,
  };
}
