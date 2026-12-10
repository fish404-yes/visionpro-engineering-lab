import type { LessonContent } from './types';

export const lesson01: LessonContent = {
  objectives: [
    '在 QuickBuild 中搭建一个可从宿主调用的图像转换 ToolBlock。',
    '沿着端子连接追踪一帧数据，核对名称、类型与运行时对象。',
    '按本轮 RunStatus 读取输出，并在失败时使上层拿不到旧图。',
  ],
  principle: [
    { title: '把作业看成一个有签名的函数', text: '从海康 VM 的流程输入、模块连线和全局输出迁移过来，可以先把 ToolBlock 看成有输入、输出和内部工具的检测单元。端子给流程划定数据边界。外层交给它一帧图，内层完成转换，外层再拿到这一轮的输出图。' },
    { title: '端子类型与当前值是两回事', text: '端子声明为 [[ICogImage]]，表示允许存放兼容的图像引用。[[Value]] 仍可能为空，也可能是具体的 [[CogImage8Grey]]。连线遗漏、输入错误或运行失败时，先查当前轮状态与值，再决定后续流程。' },
    { title: '状态和数据一起验收', text: '用上一帧有值、下一帧输入无效的顺序测试。上位机只在本轮状态为 [[Accept]] 且输出图像可用时消费结果。采集、显示和处理若异步运行，还需要用帧号把图与检测结果配对。' },
  ],
  diagram: {
    title: '一帧图像的经过路径',
    steps: [
      { title: '输入端子', detail: 'InputImage', description: '宿主把当前帧写到 ToolBlock 的 ICogImage 输入端子。端子属于块，输入图像对象由采集端或离线图像源提供。' },
      { title: '工具入参', detail: 'Convert.InputImage', description: '从块输入端子连到 CogImageConvertTool1.InputImage。只有 Run 发生，当前帧才进入这次处理。图中的 Convert 是该实例的简写。' },
      { title: '工具结果', detail: 'Convert.OutputImage', description: '图像转换工具按配置处理这一帧，并在 OutputImage 暴露它最近运行得到的图像。' },
      { title: '输出端子', detail: 'OutputImage', description: '将子工具的 OutputImage 连到块输出。调用方同时检查块的 RunStatus 与输出对象是否可用。' },
    ],
  },
  setup: [
    { title: '建立容器和子工具', text: '在 QuickBuild 的 Job 中加入 CogToolBlock，双击进入编辑器，在 Tools 中添加 CogImageConvertTool。准备一张工具支持的彩色图和一张用于故障回放的测试图。' },
    { title: '定义数据契约', text: '在 Inputs/Outputs 页添加名为 [[InputImage]] 的输入和名为 [[OutputImage]] 的输出，二者声明为 [[ICogImage]]。记录端子大小写。' },
    { title: '连接图像路径', text: '将块的 InputImage 连至图像转换工具的 InputImage，再将其 OutputImage 连至块的 OutputImage。先在工具属性页选择适合输入格式的灰度转换选项。' },
    { title: '单步查看一帧', text: '载入测试图并单次运行 ToolBlock，检查输入、工具运行状态、转换图和块输出。确认转换图确实为下游需要的 8 位灰度图，再连接卡尺等工具。' },
  ],
  snippet: {
    title: 'BlockClient.cs',
    category: '原生 SDK · 外部宿主',
    setup: '按 VisionPro 9.20 官方签名核对。在已配置端子与连线的 .NET Framework 宿主调用。示例未在 VisionPro SDK 中编译或运行。',
    lines: [
      ['using Cognex.VisionPro;', '引入 ICogImage、CogToolResultConstants 等公共类型。'],
      ['using Cognex.VisionPro.ToolBlock;', '引入 CogToolBlock 与端子相关类型。'],
      ['public static class BlockClient', '这是外部调用方的辅助类，宿主把现有块传入。'],
      ['{', '开始类定义。'],
      ['    public static bool TryConvert(CogToolBlock block, ICogImage image,', '接收已经配置好的 ToolBlock 和本轮输入图像。'],
      ['        out ICogImage converted)', '用 out 把本次有效图像返回给调用方。'],
      ['    {', '开始本轮调用。'],
      ['        converted = null;', '每次从空值开始，失败路径不会向调用者返回上一次的图。'],
      ['        if (block == null || image == null) return false;', '缺少块实例或当前帧时，终止本轮。'],
      ['        block.Inputs["InputImage"].Value = image;', '通过端子名定位 InputImage，写入图像引用。'],
      ['        block.Run();', '从外部宿主运行整个块，使用它预配置的工具和连接。'],
      ['        if (block.RunStatus.Result != CogToolResultConstants.Accept)', '先看本轮块状态。这个示例为后续处理设定只接受 Accept 的规则。'],
      ['            return false;', '没有满足状态条件时保持 converted 为空。'],
      ['        converted = block.Outputs["OutputImage"].Value as ICogImage;', '取出端子值，as 在值为空或类型不兼容时给出 null。'],
      ['        return converted != null;', '用布尔值告诉宿主本轮是否拿到了图像。'],
      ['    }', '结束方法。'],
      ['}', '结束类定义。'],
    ],
    flow: ['当前帧 → Inputs["InputImage"].Value', '块 Run → 按连线执行图像转换', 'RunStatus == Accept → 读取 Outputs["OutputImage"] → 宿主'],
    errors: [
      '预先核对端子名与类型。配置缺失或 Run 抛出的异常需要在宿主作业边界记录并将该帧标为失败。',
      'ToolBlock 是可变对象。给同一实例串行喂帧，或给并行任务使用各自实例。',
    ],
  },
  pitfalls: [
    { title: '块运行了，工具的 InputImage 还是空', text: '回到 Tools 检查块端子到工具属性的绑定，核对连线方向、图源和本轮输入值。' },
    { title: '旧图被作为本次结果', text: '模拟成功帧后接失败帧。核对宿主是否只在本次运行和状态检查通过时交付图像。' },
    { title: '端子接受图像，下游依然报类型错', text: '检查运行时对象是否真是 [[CogImage8Grey]]。接口类型只描述可接收的对象范围。' },
  ],
  exercise: {
    task: '搭一个只有图像转换工具的 ToolBlock，把块当成输入一张图、输出一张图的函数。对同一工程分别回放正常图、无输入，再恢复正常图。',
    checks: [
      '写出两条方向正确的连线和两个端子类型。',
      '记录三次运行的帧号、块状态、输出实际类型及宿主最终交付情况。',
      '令输入缺失重复测试，确认调用方拿不到上一帧图像。',
    ],
  },
  quiz: [
    { prompt: '把图像写入块的 InputImage 后，内部转换工具仍然没有输入。先检查哪一项？', choices: ['输出端子的描述文本', '块输入到工具 InputImage 的连线', '将 RunStatus 改为 Accept'], answer: 1, explanation: '输入端子和工具属性是不同的入口。先检查实际的数据绑定，以及本轮端子是否有值。' },
    { prompt: '看到 Outputs["OutputImage"].Value 有图，何时可以交给下游？', choices: ['当前运行状态符合约定，且本次输出对象和帧号都有效', '只要上次运行是 Accept', '任何时候，只要 Value 非空'], answer: 0, explanation: '结果要与当前运行关联。非空只说明拿到引用，单独无法证明是本轮有效输出。' },
    { prompt: '下游卡尺需要 8 位灰度。在上游的 ICogImage 端子还应确认什么？', choices: ['端子描述里写了 Mono8', '端子的位置在界面左边', '实际对象是 CogImage8Grey'], answer: 2, explanation: 'ICogImage 可以接收多种实现。卡尺使用 CogImage8Grey，需检查实际类型和转换配置。' },
  ],
  sources: ['quickbuild', 'block', 'terminal', 'convert', 'resultStatus'],
};
