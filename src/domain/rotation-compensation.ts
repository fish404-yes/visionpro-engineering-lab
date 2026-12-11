import { taughtGrip, taughtMidpoint } from './dual-mark.ts';
import { defaultInputs, evaluatePick, rotateOffset, wrapAngle, type Point } from './pick.ts';

export const eccentricPivot = { x: 65, y: -42 };

export function evaluateRotation(taughtAngle: number, currentAngle: number, pivotOffset: Point, fresh: boolean) {
  const raw = currentAngle - taughtAngle;
  const delta = wrapAngle(raw);
  const center = defaultInputs.mark;
  const pivot0 = { x: taughtMidpoint.x + pivotOffset.x, y: taughtMidpoint.y + pivotOffset.y };
  const rotatedPivotOffset = rotateOffset(pivotOffset, delta);
  const pivot = { x: center.x + rotatedPivotOffset.x, y: center.y + rotatedPivotOffset.y };
  const gripOffset = { x: taughtGrip.x - pivot0.x, y: taughtGrip.y - pivot0.y };
  const run = evaluatePick({ ...defaultInputs, mark: { ...pivot, angle: delta }, taught: pivot0, offset: gripOffset, fresh });
  const grip = run.candidate?.pixel;
  const wrongGrip = grip ? {
    x: grip.x + pivotOffset.x - rotatedPivotOffset.x,
    y: grip.y + pivotOffset.y - rotatedPivotOffset.y,
  } : null;
  const error = grip && wrongGrip ? Math.hypot(wrongGrip.x - grip.x, wrongGrip.y - grip.y) : null;

  return {
    raw, delta, pivot0, pivot, grip, wrongGrip, error, output: run.output,
    reason: run.checks.find(({ passed }) => passed === false)?.error ?? null,
  };
}
