import { productToPixel } from './fixture-practice.ts';
import { matchImage, millimetersPerPixel } from './pmalign-practice.ts';
import type { Point, Pose } from './pick.ts';

export const calibratedSpace = 'CalibDemo';
export type MappingDirection = 'to-mm' | 'reversed';

export function projectCalibration(
  productPoint: Point | undefined,
  productPose: Pose | undefined,
  pixelScale: 1 | 0.5,
  calibrationReady: boolean,
  direction: MappingDirection,
) {
  if (!productPoint || !productPose) return null;

  // In this demo the Fixture is sampled on the original gray frame, whose pixels align with root.
  const root = productToPixel(productPoint, productPose);
  const pixel = { x: root.x * pixelScale, y: root.y * pixelScale };
  const expected = {
    x: (root.x - matchImage.center.x) * millimetersPerPixel,
    y: (root.y - matchImage.center.y) * millimetersPerPixel,
  };
  const reason = !calibrationReady ? '本帧标定未通过校验'
    : direction === 'reversed' ? '变换要求毫米坐标作为输入，当前边缘点属于 Product'
    : null;
  return { root, pixel, mm: reason ? null : expected, reason };
}
