import { matchImage } from './pmalign-practice.ts';

export const samples = {
  strong: { label: '清晰边', file: '01-strong.bmp', levels: [48, 48, 200] },
  weak: { label: '弱边与干扰', file: '02-weak.bmp', levels: [56, 76, 124] },
  blank: { label: '无边缘', file: '03-blank.bmp', levels: [96, 96, 96] },
  double: { label: '两条强边', file: '04-double.bmp', levels: [38, 126, 216] },
} as const;
export type Sample = keyof typeof samples;
export const sampleIds = Object.keys(samples) as Sample[];
export const roi = { x: 80, y: 118, width: 360, height: 60 };
const { width, height } = matchImage;

// Each workpiece has a constant cross section inside the strip. Keep the
// grid aligned to whole pixels so the BMP and the interactive profile agree.
export function grayStrip(sample: Sample) {
  const pixels = new Uint8Array(width * height).fill(28);
  const levels = samples[sample].levels;
  for (let y = 35; y < height - 35; y++) {
    for (let x = 30; x < width - 30; x++) {
      const dx = Math.min(x - 30, width - 31 - x);
      const dy = Math.min(y - 35, height - 36 - y);
      if (dx + dy < 18) continue;
      const hole = Math.hypot(dx - 30, dy - 30);
      const gray = levels[x < 188 ? 0 : x < 318 ? 1 : 2];
      pixels[y * width + x] = hole < 10 ? 25 : hole < 12 ? 168 : Math.min(dx, dy) < 2 ? 142 : gray;
    }
  }
  return pixels;
}

export function scanStrip(pixels: Uint8Array, threshold: number) {
  const profile = Array.from({ length: roi.width }, (_, i) => {
    let sum = 0;
    for (let j = 0; j < roi.height; j++) sum += pixels[(roi.y + j) * width + roi.x + i];
    return sum / roi.height;
  });
  // Teaching model only. No VisionPro filtering, scoring or subpixel estimator.
  const edges = profile.flatMap((gray, i) => {
    const contrast = gray - profile[i - 1];
    return contrast > 0 ? [{ x: roi.x + i, contrast, kept: contrast > threshold }] : [];
  });
  return { profile, edges, candidates: edges.filter(edge => edge.kept) };
}

export const benchCases = [
  { title: '正常出数', sample: 'strong', fault: 'none', help: '只有一个有效候选。写完坐标和请求号，最后置有效位。' },
  { title: '弱边换方', sample: 'weak', fault: 'none', help: '本次示例下限为 30，干扰被排除，目标边保留。' },
  { title: '空结果', sample: 'blank', fault: 'none', help: '假设本次运行状态为 Accept，空集合会被数量检查拦截。现场若工具先报非 Accept，应在状态检查处停下。' },
  { title: '多条候选', sample: 'double', fault: 'none', help: '两个候选都满足对比度要求。配方规定只能接收一条，不能直接拿第一条。' },
  { title: '工具禁用', sample: 'strong', fault: 'disabled', help: '执行前就应返回。即使 Results 槽里仍有旧值，本轮也不能发布。' },
  { title: '旧图入站', sample: 'strong', fault: 'stale', help: '图像采集号落后于当前请求，进入工具之前就要拦截。' },
  { title: '运行警告', sample: 'strong', fault: 'warning', help: '示例只接受 Accept。RunTool 已调用，但应保留警告并跳过结果读取。' },
  { title: '结果晚到', sample: 'strong', fault: 'late', help: '块内执行成功，下游已切换到下一个请求。只有接收端能发现此处的错配。' },
] as const;

export const decisions = ['执行前拦截', '运行状态拦截', '候选数量拦截', '接收端拦截', '本帧可用'] as const;
type Decision = typeof decisions[number];
export interface CachedEdges { request: number; count: number; x: number | null }
export function runBench(index: number, request: number, previous: CachedEdges | null) {
  const current = benchCases[index];
  const { sample, fault } = current;
  const captured = fault === 'stale' ? request - 1 : request;
  const waiting = fault === 'late' ? request + 1 : request;
  const disabled = fault === 'disabled';
  const ran = captured === request && !disabled;
  const read = ran && fault !== 'warning';
  const candidates = read ? scanStrip(grayStrip(sample), 30).candidates : [];
  const count = candidates.length;
  const x = count === 1 ? candidates[0].x : null;
  const cache = !ran ? previous : read ? { request, count, x } : null;
  const status = disabled ? 'Error' : !ran ? 'Reject' : !read ? 'Warning' : count !== 1 ? 'Reject' : 'Accept';
  const reason = disabled ? 'TOOL_DISABLED' : !ran ? 'STALE_IMAGE' : !read ? 'Warning'
    : count === 0 ? 'NO_CANDIDATE' : count > 1 ? 'AMBIGUOUS_EDGE' : waiting !== request ? 'STALE_RESULT' : 'ACCEPT';
  const decision: Decision = !ran ? decisions[0] : !read ? decisions[1] : count !== 1 ? decisions[2]
    : waiting !== request ? decisions[3] : decisions[4];
  const valid = status === 'Accept';
  return { ...current, request, captured, waiting, ran, read, cache, status, reason, decision, valid,
    output: { request: valid ? request : 0, count: valid ? count : 0, x, y: valid ? roi.y + roi.height / 2 : null },
    delivered: valid && waiting === request };
}
