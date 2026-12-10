import { taughtPose, fixturePresets, productToPixel, pixelToProduct } from './fixture-practice.ts';
import {
  matchImage, matchScenes, millimetersPerPixel, patternOrigins, readPracticePose,
  type MatchScene, type OutputSpace, type PatternOrigin,
} from './pmalign-practice.ts';
import { readGray, testHole, type ImagePart } from './practice-image.ts';
import { rotateOffset, type Point, type Pose } from './pick.ts';

export const reportSamples = {
  reference: { label: '示教静态', file: '01-reference.bmp', pose: taughtPose },
  moved: {
    label: '平移并旋转', file: '02-moved.bmp',
    pose: {
      x: taughtPose.x + fixturePresets.moved.delta.x,
      y: taughtPose.y + fixturePresets.moved.delta.y,
      angle: fixturePresets.moved.delta.angle,
    },
  },
  missing: { label: '定位失败', file: '03-missing.bmp', pose: null },
} satisfies Record<string, { label: string; file: string; pose: Pose | null }>;
export type StationSample = keyof typeof reportSamples;

export const stationFaults = {
  none: '正常接线',
  'fixed-roi': 'ROI 固定在像素',
  'reversed-pose': '位姿方向取反',
  'previous-pose': '使用上一帧位姿',
} as const;
export type StationFault = keyof typeof stationFaults;

type ParentSpace = '#' | 'CalibDemo';
type CoordinateSpace = ParentSpace | 'Pattern';
type AcceptedMatch = ReturnType<typeof readPracticePose> & { score: number };
export type MatchRecipe = {
  kind: 'lesson05';
  scene: MatchScene;
  origin: PatternOrigin;
  space: OutputSpace;
  accepted: AcceptedMatch | null;
};
export type FrameRecipe = MatchRecipe | { kind: 'sample'; sample: StationSample };
export type FrameTicket = { id: number; recipe: FrameRecipe };

export interface PosePacket {
  request: number;
  from: CoordinateSpace;
  to: CoordinateSpace;
  translation: Point;
  radians: number;
  degrees: number;
  scale: number;
  score: number;
  origin: PatternOrigin;
}

export function makeStationFrame({ id, recipe }: FrameTicket) {
  let parts: readonly ImagePart[];
  let accepted: AcceptedMatch | null;
  let origin: PatternOrigin = 'center';
  let space: OutputSpace = 'pixel';
  let label: string;
  if (recipe.kind === 'lesson05') {
    ({ origin, space, accepted } = recipe);
    const scene = matchScenes[recipe.scene];
    parts = scene.parts;
    label = '第 05 课 · ' + scene.label;
  } else {
    const sample = reportSamples[recipe.sample];
    parts = sample.pose ? [sample.pose] : [];
    accepted = sample.pose ? { ...readPracticePose(sample.pose, origin, space), score: 0.96 } : null;
    label = sample.label;
  }
  const inputSpace = space === 'pixel' ? '#' : 'CalibDemo';
  let pose: PosePacket | null = null;
  if (accepted) {
    const { x, y, radians, degrees, score } = accepted;
    pose = {
      request: id, from: 'Pattern', to: inputSpace, translation: { x, y }, radians, degrees,
      scale: space === 'pixel' ? 1 : millimetersPerPixel, score, origin,
    };
  }
  return { id, parts, pose, inputSpace, label } as const;
}
export type StationFrame = ReturnType<typeof makeStationFrame>;

function reversedPose(pose: PosePacket): PosePacket {
  const translation = rotateOffset(pose.translation, -pose.degrees);
  return {
    ...pose, from: pose.to, to: pose.from, degrees: -pose.degrees, radians: -pose.radians,
    scale: 1 / pose.scale,
    translation: { x: -translation.x / pose.scale, y: -translation.y / pose.scale },
  };
}

function toPixelPose(pose: PosePacket): Pose {
  const { translation, degrees, to } = pose;
  if (to === '#') return { ...translation, angle: degrees };
  return {
    x: translation.x / millimetersPerPixel + matchImage.center.x,
    y: translation.y / millimetersPerPixel + matchImage.center.y,
    angle: degrees,
  };
}

export const caliperWindow = { length: 22, height: 4 };
export const grayThreshold = 124;

function targetInPattern(origin: PatternOrigin): Point {
  const offset = patternOrigins[origin].offset;
  return { x: testHole.x - offset.x, y: testHole.y - offset.y };
}

function roiBounds(pose: Pose, center: Point) {
  const left = center.x - caliperWindow.length / 2;
  const right = center.x + caliperWindow.length / 2;
  const top = center.y - caliperWindow.height / 2;
  const bottom = center.y + caliperWindow.height / 2;
  return {
    corners: [{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }]
      .map((point) => productToPixel(point, pose)),
    scan: [{ x: left, y: center.y }, { x: right, y: center.y }]
      .map((point) => productToPixel(point, pose)),
  };
}

const fixedBounds = roiBounds(taughtPose, testHole);

export const fixtureReasons = {
  'no-match': '当前帧没有通过验收的 PMAlign 位姿',
  'no-previous': '没有可重放的上一帧位姿',
  'stale-pose': '位姿请求号与图像请求号不一致',
  'pose-direction': '变换方向错误，应从 Pattern 指向输入所选空间',
  'input-space': '位姿的目标空间与图像所选空间不一致',
  'roi-space': 'ROI 仍绑定像素空间 #，下游需要 Product',
} as const;

interface FixtureDiagnostics {
  incoming: PosePacket | null;
  roiSpace: 'Product' | '#';
  bounds: ReturnType<typeof roiBounds> | null;
}
type FixtureCheck = (FixtureDiagnostics & {
  reason: keyof typeof fixtureReasons;
}) | (FixtureDiagnostics & {
  reason: null;
  incoming: PosePacket;
  bounds: ReturnType<typeof roiBounds>;
  pixelPose: Pose;
  localCenter: Point;
});

export function checkFixture(frame: StationFrame, previous: PosePacket | null, fault: StationFault): FixtureCheck {
  const roiSpace = fault === 'fixed-roi' ? '#' : 'Product';
  const incoming = fault === 'previous-pose' ? previous
    : fault === 'reversed-pose' && frame.pose ? reversedPose(frame.pose)
    : frame.pose;
  const diagnostics: FixtureDiagnostics = { incoming, roiSpace, bounds: null };
  if (!frame.pose) return { ...diagnostics, reason: 'no-match' };
  if (!incoming) return { ...diagnostics, reason: 'no-previous' };
  if (incoming.request !== frame.id) {
    return {
      ...diagnostics, reason: 'stale-pose',
      bounds: roiBounds(toPixelPose(incoming), targetInPattern(incoming.origin)),
    };
  }
  if (incoming.from !== 'Pattern') return { ...diagnostics, reason: 'pose-direction' };
  if (incoming.to !== frame.inputSpace) return { ...diagnostics, reason: 'input-space' };
  if (roiSpace !== 'Product') return { ...diagnostics, bounds: fixedBounds, reason: 'roi-space' };

  const pixelPose = toPixelPose(incoming);
  const localCenter = targetInPattern(incoming.origin);
  return { reason: null, incoming, roiSpace, pixelPose, localCenter, bounds: roiBounds(pixelPose, localCenter) };
}

export type FixturePass = Extract<FixtureCheck, { reason: null }>;

export function measureEdge(pixels: Uint8Array, { pixelPose, localCenter }: FixturePass) {
  const profile: { x: number; gray: number }[] = [];
  const start = localCenter.x - caliperWindow.length / 2;
  const steps = caliperWindow.length * 4;

  for (let step = 0; step <= steps; step++) {
    const x = start + step / 4;
    const [top, center, bottom] = [-1, 0, 1].map((row) =>
      readGray(pixels, productToPixel({ x, y: localCenter.y + row }, pixelPose)));
    if (top === null || center === null || bottom === null) {
      return { profile, candidates: [], edge: null, reason: 'ROI 有取样点超出图像' };
    }
    profile.push({ x, gray: (top + center + bottom) / 3 });
  }

  const candidates: number[] = [];
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1];
    const b = profile[i];
    if (a.gray < grayThreshold && b.gray >= grayThreshold) {
      candidates.push(a.x + (b.x - a.x) * (grayThreshold - a.gray) / (b.gray - a.gray));
    }
  }
  if (candidates.length !== 1) return { profile, candidates, edge: null, reason: '暗到亮的边缘数量不等于 1' };
  const product = { x: candidates[0], y: localCenter.y };
  const pixel = productToPixel(product, pixelPose);
  return { profile, candidates, edge: { product, pixel, backMapped: pixelToProduct(pixel, pixelPose) }, reason: null };
}
