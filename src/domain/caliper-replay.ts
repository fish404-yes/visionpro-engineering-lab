export const caliperScenarios = [
  { id: 'normal', title: '正常帧' },
  { id: 'empty', title: '空结果' },
  { id: 'disabled', title: '工具禁用' },
  { id: 'stale', title: '旧帧入站' },
  { id: 'late', title: '结果晚到' },
] as const;

type Scenario = typeof caliperScenarios[number]['id'];

interface EdgePoint {
  x: number;
  y: number;
}

interface ToolSlot {
  requestId: number;
  point: EdgePoint | null;
}

type BlockFault = 'NO_CANDIDATE' | 'TOOL_DISABLED' | 'STALE_IMAGE';
type BlockOutput =
  | { status: 'Accept'; reason: null; requestId: number; hasCandidate: true; point: EdgePoint }
  | { status: 'Reject' | 'Error'; reason: BlockFault; requestId: 0; hasCandidate: false; point: null };

export interface CaliperReplayRound {
  scenario: Scenario;
  requestId: number;
  imageRequestId: number;
  expectedRequestId: number;
  ran: boolean;
  toolSlot: ToolSlot | null;
  output: BlockOutput;
  delivered: EdgePoint | null;
  receiveFault: BlockFault | 'STALE_RESULT' | null;
}

function rejectRound(reason: BlockFault): BlockOutput {
  return {
    status: reason === 'TOOL_DISABLED' ? 'Error' : 'Reject',
    reason,
    requestId: 0,
    hasCandidate: false,
    point: null,
  };
}

export function replayCaliper(previous: CaliperReplayRound | null, scenario: Scenario): CaliperReplayRound {
  const requestId = (previous?.expectedRequestId ?? 100) + 1;
  const imageRequestId = scenario === 'stale' ? requestId - 1 : requestId;
  const expectedRequestId = scenario === 'late' ? requestId + 1 : requestId;
  const preflight = imageRequestId !== requestId ? 'STALE_IMAGE' : scenario === 'disabled' ? 'TOOL_DISABLED' : null;
  const ran = preflight === null;
  const point = scenario === 'empty' ? null : { x: 208.5 + (requestId % 8) * 2.25, y: 126 };
  const toolSlot = ran ? { requestId, point } : previous?.toolSlot ?? null;

  let output: BlockOutput;
  if (preflight) {
    output = rejectRound(preflight);
  } else if (!point) {
    output = rejectRound('NO_CANDIDATE');
  } else {
    output = { status: 'Accept', reason: null, requestId, hasCandidate: true, point };
  }

  const receiveFault = output.reason ?? (output.requestId === expectedRequestId ? null : 'STALE_RESULT');
  const delivered = receiveFault === null ? output.point : null;
  return { scenario, requestId, imageRequestId, expectedRequestId, ran, toolSlot, output, delivered, receiveFault };
}
