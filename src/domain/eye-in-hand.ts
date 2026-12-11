import { limits, rotateOffset, type Point, type Pose } from './pick.ts';

export const targetInBase = { x: 510, y: 210 };
export const cameraInFlange: Pose = { x: 32, y: 14, angle: 15 };
export const firstPose: Pose = { x: 460, y: 185, angle: 30 };
export const movedPose: Pose = { x: 468, y: 186, angle: 8 };

export function toParent(pose: Pose, point: Point): Point {
  const offset = rotateOffset(point, pose.angle);
  return { x: pose.x + offset.x, y: pose.y + offset.y };
}

export function toLocal(pose: Pose, point: Point): Point {
  return rotateOffset({ x: point.x - pose.x, y: point.y - pose.y }, -pose.angle);
}

export interface WristPose {
  sequence: number;
  flange: Pose;
}

export interface EyeFrame {
  captureId: number;
  pointInCamera: Point;
  atExposure: WristPose;
}

export function captureEyeFrame(captureId: number, wrist: WristPose): EyeFrame {
  return {
    captureId,
    pointInCamera: toLocal(cameraInFlange, toLocal(wrist.flange, targetInBase)),
    atExposure: { sequence: wrist.sequence, flange: { ...wrist.flange } },
  };
}

function insideBase({ x, y }: Point) {
  return x >= limits.minX && x <= limits.maxX && y >= limits.minY && y <= limits.maxY;
}

export function evaluateEyeFrame(frame: EyeFrame, live: WristPose, useLive: boolean) {
  const pointInFlange = toParent(cameraInFlange, frame.pointInCamera);
  const selected = useLive ? live : frame.atExposure;
  const predicted = toParent(selected.flange, pointInFlange);
  const deviation = Math.hypot(predicted.x - targetInBase.x, predicted.y - targetInBase.y);
  const reason = useLive
    ? (selected.sequence === frame.atExposure.sequence ? '实时位姿没有曝光绑定' : '位姿序号与曝光记录不一致')
    : (!insideBase(predicted) ? '预测目标超出示例 Base XY 工作区' : null);

  return { pointInFlange, selected, predicted, deviation, reason, output: reason ? null : predicted };
}
