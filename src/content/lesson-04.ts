import type { LessonContent } from './types';
import { acceptCaliper, extractCaliper } from './caliper-result-code';

export const lesson04: LessonContent = {
  objectives: [
    '沿用第 03 课的单边卡尺配方，按运行状态、候选数、坐标的顺序提取本轮结果。',
    '复现空集合、工具禁用、旧图入站与结果晚到，能从端子和请求号定位故障。',
    '用有效位和结果请求号约束结果交付，避免下游把上次坐标用于本轮。',
  ],
  principle: [
    {
      title: '结果属于执行它的那一轮',
      text: '[[CogCaliperTool.Results]] 对应最近一次 [[Run]]。例如请求 101 有边缘，请求 102 把卡尺禁用，[[RunTool]] 会略过执行。即使调试时还看得到 101 的候选，102 的输出也应保持无效。每轮先清输出，再检查工具是否启用，执行后才读结果。',
    },
    {
      title: '运行状态、候选和坐标顺序检查',
      text: '本例先要求块内的本轮工具状态为 [[Accept]]，然后检查 [[Results]] 是否为空、[[Count]] 是否等于 1，再读 [[Results[0]]] 的 [[PositionX]] 和 [[PositionY]]。空集合与零候选都拦截，多候选按本配方的唯一边缘要求报歧义。坐标处于卡尺输入图所选的空间，使用前核对空间和单位。',
    },
    {
      title: '请求号在入站和接收时各检查一次',
      text: '触发采集时把请求号写入与图像同行的元数据，作为 [[ImageRequestId]]。入站时与本次 [[RequestId]] 比对。工具成功后把原请求号存入 [[ResultRequestId]]，接收端用它核对正在等待的请求。旧图入站与处理成功后结果晚到，是两个不同位置的拦截。',
    },
  ],
  diagram: {
    title: '卡尺结果从采集到下游的路径',
    steps: [
      { title: '入站校验', detail: 'RequestId = ImageRequestId', description: '先清本轮有效位、位置和请求号，再核对图像对应的请求。旧图、缺图或禁用工具在执行前结束本轮。' },
      { title: '执行卡尺', detail: 'RunTool → Accept', description: '沿用第 03 课的灰度图、测量 ROI 和对比度参数。每轮同步运行后先看状态，非 Accept 时保留 SDK 的失败信息。' },
      { title: '提取并提交', detail: 'Count → PositionX/Y', description: '集合存在且恰好有一条候选，再读取有限坐标。写完结果请求号和数据后，最后将 HasCandidate 置为 true。' },
      { title: '下游验收', detail: 'ResultRequestId → 当前请求', description: '宿主在块运行返回后取一次快照。接收端用当前请求号、块状态和有效位校验这组值，拒收晚到或无效结果。' },
    ],
  },
  setup: [
    {
      title: '复制第 03 课配方',
      text: '使用同一个 [[CogCaliperTool1]]，保留单边搜索、ROI、边缘极性以及 [[InputImage]]（ICogImage、实际为 CogImage8Grey）、[[MinContrast]]（Double）。这两个工具参数由脚本写入。',
    },
    {
      title: '增加请求和坐标端子',
      text: '新增输入 [[RequestId]] 与 [[ImageRequestId]]（Int32），沿用输出 [[CandidateCount]]（Int32）和 [[HasCandidate]]（Boolean），并新增输出 [[ResultRequestId]]（Int32）、[[EdgeX]] 和 [[EdgeY]]（Double）。输出端子都由脚本写入。',
    },
    {
      title: '保持图像与采集号配对',
      text: '在 QuickBuild 离线测试时，可以手工为图像填写成对的请求号。实际对接时由上位机或采集程序在触发时绑定请求号，把同一份图像与其元数据作为一组传入。避免在收到图像时用最新的请求号覆盖原编号。',
    },
    {
      title: '用同一套配方回放故障',
      text: '依次运行正常图、没有符合条件的边缘、禁用卡尺、图像请求号不匹配，再恢复正常。分别记下块状态与消息、有效位、结果请求号和坐标。如果卡尺先报告非 Accept，本轮由状态检查拦截；只有 Accept 后的空集合会进入 NO_CANDIDATE 分支。',
    },
  ],
  snippet: extractCaliper,
  extraSnippets: [acceptCaliper],
  pitfalls: [
    { title: '上次有坐标就直接读 Results[0]', text: '先检查本轮是否实际执行且状态为 Accept，再检查集合存在和数量合格。跳过执行会使读到的结果与当前请求脱节。' },
    { title: '坐标写完立即发给下游', text: '取完整结果快照时同时记录块状态、有效位和结果请求号。接收方以当前在等待的请求为准。异常轮的 NaN 仅用于本地诊断，业务报文以无效标志和原因表达。' },
    { title: '把像素坐标当成毫米发送', text: '记录输入图像实际使用的坐标空间和单位。练习使用像素空间。若工程使用标定或 Fixture，先确认卡尺输入图的所选空间，再约定下游接收哪种单位。' },
  ],
  exercise: {
    task: '依次回放正常帧、工具禁用、空结果、旧帧入站和结果晚到。对比工具内部的最近结果、ToolBlock 当前输出和下游接收状态。',
    checks: [
      '先回放正常帧，再点工具禁用。即使工具还保留上一帧坐标，本轮有效位为 false，结果请求号为 0。',
      '回放空结果。卡尺执行过但候选数为 0，脚本不能访问第一项。',
      '回放旧帧入站，再回放结果晚到。指出第一次在哪个请求号比较处拦截，第二次是哪两个号码不一致。',
    ],
    simulator: 'caliper-replay',
  },
  quiz: [
    {
      prompt: '第 101 帧有一条候选，第 102 帧卡尺被禁用。调试窗口里仍有一条坐标。应如何处理？',
      choices: ['拿旧坐标填补本轮结果', '保留诊断信息，清本轮输出并报告工具禁用', '只要 Results 非空，就发布本轮结果'],
      answer: 1,
      explanation: '禁用的子工具会被 RunTool 略过。101 帧的坐标可以辅助调试，但 102 帧没有经过卡尺检测，业务有效位应为 false。',
    },
    {
      prompt: '当前卡尺运行状态通过，但 Results.Count 为 0。下一步是什么？',
      choices: ['报告 NO_CANDIDATE，本轮不提交坐标', '读取 Results[0] 后判断 PositionX', '把 X 和 Y 都填 0 后将有效位设为 true'],
      answer: 0,
      explanation: '零候选时没有可读取的索引。0 也可能是合法坐标，必须用状态和有效位表明这一轮没有可用位置。',
    },
    {
      prompt: '当前等待请求 108，图像在采集时绑定的是请求 107。最早应在哪一步拦截？',
      choices: ['运行卡尺以后再改写图像请求号', '只在接收端查看运行状态', '在运行卡尺前比对 RequestId 和 ImageRequestId'],
      answer: 2,
      explanation: '旧图若被改填为 108，后续就失去判断依据。使用采集时的原始绑定号，在执行前拦截。',
    },
    {
      prompt: '请求 108 的块运行成功、有效位为 true。收到它时下游已经等待 109。可以使用这组坐标吗？',
      choices: ['可以，因为有一个有效候选', '不可以，结果请求号与当前等待号不同', '可以，把 ResultRequestId 改成 109'],
      answer: 1,
      explanation: '请求 108 的结果可能对 108 有效，但已经晚于接收端的窗口。接收端须匹配自己的等待号，不能把旧请求的坐标交付给 109。',
    },
  ],
  sources: ['runTool', 'disabled', 'results', 'resultCount', 'caliperItem', 'caliperPositionX', 'caliperPositionY', 'mappingPoints', 'resultStatus'],
};
