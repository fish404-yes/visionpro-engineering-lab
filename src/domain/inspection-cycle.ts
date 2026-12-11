import { checkFixture, makeStationFrame, measureEdge, type FixturePass, type StationSample } from './inspection-station.ts';
import type { Point } from './pick.ts';
import { makeGrayImage } from './practice-image.ts';

interface ReplayFrame {
  request: number;
  expectedFrame: number;
  receivedFrame: number;
  sample: StationSample;
  title: string;
  poseFromFrame?: number;
}

export const inspectionReplay: readonly ReplayFrame[] = [
  { request: 1, expectedFrame: 101, receivedFrame: 101, sample: 'reference', title: '示教位置' },
  { request: 2, expectedFrame: 102, receivedFrame: 102, sample: 'moved', title: '工件平移并旋转' },
  { request: 3, expectedFrame: 103, receivedFrame: 103, sample: 'missing', title: '本帧定位失败' },
  { request: 4, expectedFrame: 104, receivedFrame: 102, sample: 'moved', title: '收到旧图 102' },
  { request: 5, expectedFrame: 105, receivedFrame: 105, sample: 'reference', title: '新图混入旧位姿', poseFromFrame: 102 },
  { request: 6, expectedFrame: 106, receivedFrame: 106, sample: 'moved', title: '新帧恢复检测' },
];

export const cycleLabels = {
  published: '本轮已发布',
  'old-image': '旧图或重复帧，跳过定位和检测',
  'unexpected-image': '图像与本轮预期帧号不一致',
  'no-match': '本轮无有效定位，跳过 Fixture 和卡尺',
  'old-pose': '位姿帧号与图像帧号不一致',
  'invalid-fixture': '本轮 Fixture 无效',
  'invalid-measurement': '本轮卡尺无有效边缘',
} as const;

interface CyclePublication {
  request: number;
  frame: number;
  product: Point;
  pixel: Point;
}

export function inspectReplayFrame(step: ReplayFrame, lastFrame: number) {
  const image = makeStationFrame({ id: step.receivedFrame, recipe: { kind: 'sample', sample: step.sample } });
  const pixels = makeGrayImage(image.parts);
  const receipt = { pixels, step, lastFrame, poseFrame: null as number | null };
  const blocked = { ...receipt, roi: null, publication: null };

  if (image.id <= lastFrame) return { ...blocked, status: 'old-image' } as const;
  if (image.id !== step.expectedFrame) return { ...blocked, status: 'unexpected-image' } as const;

  const acceptedReceipt = { ...blocked, lastFrame: image.id };
  if (!image.pose) return { ...acceptedReceipt, status: 'no-match' } as const;

  const poseFrame = step.poseFromFrame ?? image.pose.request;
  const located = { ...acceptedReceipt, poseFrame };
  if (poseFrame !== image.id) return { ...located, status: 'old-pose' } as const;

  const fixture = checkFixture(image, null, 'none');
  if (fixture.reason !== null) return { ...located, status: 'invalid-fixture' } as const;

  const roi: FixturePass['bounds'] = fixture.bounds;
  const { edge } = measureEdge(pixels, fixture);
  if (!edge) return { ...located, roi, status: 'invalid-measurement' } as const;

  const publication: CyclePublication = { request: step.request, frame: image.id, product: edge.product, pixel: edge.pixel };
  return { ...located, roi, publication, status: 'published' } as const;
}
