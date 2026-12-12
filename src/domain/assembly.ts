import { evaluateDualMark, placeMarks, type MarkReading } from './dual-mark.ts';
import { makeStationFrame, checkFixture, measureEdge } from './inspection-station.ts';
import { locatorHole, testHole, makeGrayImage } from './practice-image.ts';
import { matchImage } from './pmalign-practice.ts';
import { productToPixel } from './fixture-practice.ts';
import type { Point } from './pick.ts';
import type { flows } from './training-track.ts';

export type Project = typeof flows[number];
type Node = [tool: string, explanation: string];
const image: Node = ['输入图像', '载入本轮图像并分配请求号。'];
const locate: Node = ['PMAlign', '模板匹配 → 取当前工件位姿。本例使用已知模拟位姿。'];
const fixture: Node = ['Fixture', '位置修正 → 为本帧建立 Product 空间。'];
export interface ProjectPlan {
  title: string; task: string; lesson: string; script: string;
  nodes: Node[];
  port: string; options: string[]; correct: number; repair: string;
  samples: string[]; expected: string[];
}
export const plans: Record<Project, ProjectPlan> = {
  measure: {
    title: 'A · 产品定位与孔距测量', lesson: '08', script: 'S14',
    task: '工件转动后仍需量两个孔。先定位、修正，再取两孔中心并按示例标定 0.2 mm/px 计算中心距。合格范围 13.4～13.9 mm。',
    nodes: [image, locate, fixture, ['双孔测量', '在随动 ROI 内取暗像素重心。只模拟示例图的孔心测量。'], ['距离判定', '用两点欧氏距离换算 mm 后比较上下限。']],
    port: '双孔测量的图像与 ROI', options: ['原图 · 固定像素框', 'Fixture 输出图 · Product'], correct: 1,
    repair: '检测框仍固定在原图。把检测输入改接 Fixture 输出图，ROI 使用 Product。',
    samples: ['示教图', '平移旋转', '孔位超差', '无定位'], expected: ['OK', 'OK', 'NG', 'BLOCK'],
  },
  marks: {
    title: 'B · 双 Mark 抓取定位', lesson: '10', script: 'S10',
    task: '同一请求先读 A 再读 B，核对点序、间距，算出相对示教位姿和 Base 候选。示例 X 470～530、Y 175～225 mm，偏航 ±45°。失败无坐标，禁止触发运动。',
    nodes: [image, ['定位 A', '从当前图读取第一处标记。'], ['定位 B', '从同一图读取第二处标记。'], ['双点校验', '检查身份、帧号与 120 ± 6 px 间距。'], ['Base 换算', '用方向角差转动抓取偏置，再转入示例 Base。']],
    port: '双点校验的两个输入', options: ['定位 A → 定位 B', '定位 B → 定位 A'], correct: 0,
    repair: '输入槽位与示教身份相反。按 A 到 B 的顺序接入，不能靠左右位置重命名。',
    samples: ['正常双点', 'B 漏检', 'B 旧帧', '间距异常'], expected: ['OK', 'BLOCK', 'BLOCK', 'BLOCK'],
  },
  batch: {
    title: 'C · 一帧四产品循环检测', lesson: '15', script: 'S12',
    task: '同一张图内依次处理四个产品。按当前位姿更新 ROI，测右孔边缘，Product X 应为 36～38 模板单位。任一漏检或旧位姿须停止发布整批测量值。',
    nodes: [image, ['循环四件', '逐件清除上一件的结果。后面三个工具在循环内执行。'], locate, fixture,
      ['Caliper', '沿产品 X 轴从暗到亮测右边缘。'], ['批次汇总', '逐件保存编号和状态，四件都有效才允许发布测量结果。']],
    port: 'Fixture 的位姿来源', options: ['复用第一件', '当前循环项'], correct: 1,
    repair: '同帧也可能串件。图像帧号相同，还要按工位号绑定本轮 PMAlign 位姿。',
    samples: ['四件正常', '第四件超差', '第二件漏检', '第三件旧位姿'], expected: ['OK', 'NG', 'BLOCK', 'BLOCK'],
  },
};

const center = (data: Uint8Array, p: Point): Point | null => {
  let sumX = 0, sumY = 0, n = 0;
  for (let y = Math.floor(p.y) - 12; y <= p.y + 12; y++) {
    for (let x = Math.floor(p.x) - 12; x <= p.x + 12; x++) {
      if (data[y * matchImage.width + x] >= 48) continue;
      sumX += x + 0.5;
      sumY += y + 0.5;
      n++;
    }
  }
  return n ? { x: sumX / n, y: sumY / n } : null;
};

export interface Trial {
  pixels?: Uint8Array;
  points: Point[];
  log: string[];
  status: string;
  result: string;
}

function measure(sample: number): Trial {
  const frame = makeStationFrame({ id: 101, recipe: { kind: 'sample', sample: sample === 3 ? 'missing' : sample ? 'moved' : 'reference' } });
  const pixels = makeGrayImage(frame.parts);
  const log = ['图像 #101'];
  const check = checkFixture(frame, null, 'none');
  const blocked = { pixels, log, points: [], status: 'BLOCK', result: '无有效孔距' };
  if (check.reason) { log.push('定位失败，跳过测量'); return blocked; }
  const pose = check.pixelPose;
  const p = productToPixel(locatorHole, pose);
  const q = productToPixel(testHole, pose);
  if (sample === 2) {
    // Move only the small hole while preserving the trained outer contour.
    for (let y = Math.floor(q.y) - 11; y <= q.y + 11; y++) {
      for (let x = Math.floor(q.x) - 11; x <= q.x + 11; x++) {
        pixels[y * matchImage.width + x] = Math.hypot(x + .5 - q.x - 5, y + .5 - q.y) < 5 ? 40 : 208;
      }
    }
  }
  log.push('模板原点 (' + pose.x + ', ' + pose.y + ') px', 'Product 随动 ' + pose.angle + '°');
  const a = center(pixels, p), b = center(pixels, q);
  if (!a || !b) { log.push('缺少孔心'); return blocked; }
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const mm = distance * .2;
  log.push('双孔间距 ' + distance.toFixed(2) + ' px', '乘以 0.2 mm/px 后判定');
  return { pixels, points: [a, b], log, status: mm >= 13.4 && mm <= 13.9 ? 'OK' : 'NG', result: mm.toFixed(2) + ' mm' };
}

function marks(sample: number): Trial {
  const pair = placeMarks({ x: 356, y: 219 }, 36, sample === 3 ? 95 : 120);
  const a: MarkReading = { point: pair.a, identity: 'A', request: 101, score: .94 };
  const b: MarkReading | null = sample === 1 ? null : { point: pair.b, identity: 'B', request: sample === 2 ? 100 : 101, score: .92 };
  const trial = evaluateDualMark(a, b, 101, true);
  const log = ['图像 #101', 'A #101 · 0.94', b ? 'B #' + b.request + ' · 0.92' : 'B 漏检'];
  const points = b ? [pair.a, pair.b] : [pair.a];
  if (!trial.output) {
    log.push(trial.reason ?? '拦截');
    return { log, points, status: 'BLOCK', result: '无抓取输出' };
  }
  const out = trial.output;
  log.push('间距 120 px · 相对角 ' + trial.relative?.angle.toFixed(1) + '°', '示例工作区检查通过');
  return { log, points, status: 'OK', result: 'Base (' + out.x.toFixed(2) + ', ' + out.y.toFixed(2) + ') mm · ' + out.angle.toFixed(1) + '°' };
}

function batch(sample: number): Trial {
  const parts = [0, 1, 2, 3].map(i => ({ x: 130 + 260 * (i % 2), y: 74 + 148 * Math.floor(i / 2), angle: 4 * i, decoy: sample === 1 && i === 3 }));
  const missing = sample === 2 ? 1 : -1;
  const pixels = makeGrayImage(parts.filter((_, i) => i !== missing));
  const points: Point[] = [];
  const values = parts.map((pose, i) => {
    if (i === missing) return '漏检';
    const frame = makeStationFrame({ id: 101, recipe: { kind: 'sample', sample: 'reference' } });
    if (!frame.pose) return '漏检';
    const current = { ...frame, pose: { ...frame.pose, request: sample === 3 && i === 2 ? 100 : 101,
      translation: { x: pose.x, y: pose.y }, degrees: pose.angle, radians: pose.angle * Math.PI / 180 } };
    const check = checkFixture(current, null, 'none');
    if (check.reason) return '旧位姿';
    const edge = measureEdge(pixels, check).edge;
    if (!edge) return '无边缘';
    points.push(edge.pixel);
    return edge.product.x;
  });
  const bad = values.some(x => typeof x === 'string');
  const status = bad ? 'BLOCK' : values.every(x => typeof x === 'number' && x >= 36 && x <= 38) ? 'OK' : 'NG';
  const log = ['图像 #101', '循环 1～4 号工件', missing < 0 ? '四件已定位' : '第 2 件漏检',
    sample === 3 ? '第 3 件位姿来自 #100，已跳过' : '按当前件绑定 ROI',
    '逐件诊断 X　' + values.map(x => typeof x === 'string' ? x : x.toFixed(2)).join(' / '), '整批状态 ' + status];
  return { log, points, pixels, status, result: bad ? '禁止发布整批值' : '有效测量 4 件' };
}

export function trial(project: Project, sample: number) {
  return { measure, marks, batch }[project](sample);
}

export function inspectSetup(project: Project, order: string[], port: number) {
  const plan = plans[project];
  for (const [i, [name, help]] of plan.nodes.entries()) {
    if (name !== order[i]) return '第 ' + (i + 1) + ' 步需要 ' + name + '。' + help;
  }
  if (order.length !== plan.nodes.length) return '检查重复工具。';
  if (port !== plan.correct) return plan.repair;
  return '';
}
