const vp920 = 'https://docs.cognex.com/vpro_0x091400/web/EN/help/html/';
const vp921sr1 = 'https://docs.cognex.com/vpro_0x091500sr1/web/EN/help/html/';

function sdk(title: string, path: string, note: string) {
  return { title, url: vp920 + path + '.htm', version: 'VisionPro 9.20', note };
}

export const sources = {
  quickbuild: {
    title: 'Using a CogToolBlock',
    url: vp921sr1 + '0fd5c02d-a7ce-49ff-87e3-2f9ebe04d38d.htm',
    version: 'VisionPro 9.21 SR1',
    note: 'QuickBuild 中的端子、链接、工具列表以及 Simple / Advanced Script。',
  },
  block: sdk('CogToolBlock', 'T_Cognex_VisionPro_ToolBlock_CogToolBlock',
    '工具容器及 Inputs、Outputs、Tools、Run、RunStatus 和继承的 RunTool。'),
  terminal: sdk('CogToolBlockTerminal.Value', 'T_Cognex_VisionPro_ToolBlock_CogToolBlockTerminal',
    '在属性表中核对 Value 与 ValueType。'),
  convert: sdk('CogImageConvertTool.OutputImage', 'P_Cognex_VisionPro_ImageProcessing_CogImageConvertTool_OutputImage',
    '最近一次 Run 的转换图像，类型为 ICogImage。'),
  initialize: sdk('CogToolBlockAdvancedScriptBase.Initialize',
    'M_Cognex_VisionPro_ToolBlock_CogToolBlockAdvancedScriptBase_Initialize',
    '宿主类型 CogToolGroup，以及调用基类 Initialize 的约定。'),
  groupRun: sdk('CogToolBlockAdvancedScriptBase.GroupRun',
    'M_Cognex_VisionPro_ToolBlock_CogToolBlockAdvancedScriptBase_GroupRun',
    'ref 参数和 bool 返回值的调度语义。'),
  tools: sdk('CogToolGroup.Tools', 'P_Cognex_VisionPro_ToolGroup_CogToolGroup_Tools',
    '从工具组获取已配置的工具集合。'),
  collection: sdk('CogToolCollection', 'T_Cognex_VisionPro_CogToolCollection',
    '核对 Contains 的字符串和 ICogTool 重载，以及字符串索引器。'),
  disabled: sdk('CogToolGroup.DisabledTools', 'P_Cognex_VisionPro_ToolGroup_CogToolGroup_DisabledTools',
    '被禁用、略过执行的子工具。'),
  runTool: sdk('CogUserTool.RunTool', 'M_Cognex_VisionPro_Implementation_Internal_CogUserTool_RunTool',
    '从工具组脚本运行单一子工具、略过禁用工具、合并最差结果。'),
  resultStatus: sdk('CogToolResultConstants', 'T_Cognex_VisionPro_CogToolResultConstants',
    'Accept、Warning、Reject 与 Error 表示的运行状态。'),
  caliperInput: sdk('CogCaliperTool.InputImage', 'P_Cognex_VisionPro_Caliper_CogCaliperTool_InputImage',
    '属性声明为 ICogImage，卡尺要求 CogImage8Grey。'),
  contrast: sdk('CogCaliper.ContrastThreshold', 'P_Cognex_VisionPro_Caliper_CogCaliper_ContrastThreshold',
    'RunParams 中的最小灰度对比度，边缘对比度须大于阈值。'),
  results: sdk('CogCaliperTool.Results', 'P_Cognex_VisionPro_Caliper_CogCaliperTool_Results',
    '最近一次调用 Run 时得到的结果集合。'),
  resultCount: sdk('CogCaliperResults.Count', 'P_Cognex_VisionPro_Caliper_CogCaliperResults_Count',
    '集合中候选结果的个数，类型 Int32。'),
  caliperItem: sdk('CogCaliperResults.Item', 'P_Cognex_VisionPro_Caliper_CogCaliperResults_Item',
    '在 C# 中通过整数索引获取 CogCaliperResult，读取前先检查候选数量。'),
  caliperPositionX: sdk('CogCaliperResult.PositionX', 'P_Cognex_VisionPro_Caliper_CogCaliperResult_PositionX',
    '结果在输入图像中的 X 坐标，类型 Double。'),
  caliperPositionY: sdk('CogCaliperResult.PositionY', 'P_Cognex_VisionPro_Caliper_CogCaliperResult_PositionY',
    '结果在输入图像中的 Y 坐标，类型 Double。'),
  mappingPoints: sdk('Mapping Points', '081fc058-c84d-4fe4-95e0-f93a8c88d9ef',
    '如何识别卡尺输出点的坐标空间，以及在根空间和 Fixture 空间之间映射。'),
  pose: sdk('CogPMAlignResult.GetPose', 'M_Cognex_VisionPro_PMAlign_CogPMAlignResult_GetPose',
    '从模板坐标空间到运行输入图像所选坐标空间的变换。'),
  rotation: sdk('CogTransform2DLinear.Rotation', 'P_Cognex_VisionPro_CogTransform2DLinear_Rotation',
    '该仿射变换的旋转属性使用弧度。'),
} as const;

export type SourceId = keyof typeof sources;
export const sourceIds = Object.keys(sources) as SourceId[];
