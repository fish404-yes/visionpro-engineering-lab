// Find the actual line in the relevant course so the excerpts stay in sync.
export const transfer: Record<string, [search: string, tip: string]> = {
  S01: ['score = best.Score', '练习给定 input。工程中要先确认本帧运行成功、有候选，再从 best 读取分数。'],
  S02: ['score >= 0.75', '本题的下限是 0.90，原课使用另一份 0.75 配方。别把练习里的数字写死到现场。'],
  S03: ['candidates == null', '先确认本帧有候选，再做分数判断。原课用卡尺示范空集合检查。'],
  S04: ['object raw =', 'Value 先按 object 接收。核对端子定义后再取值。'],
  S05: ['Outputs["HasCandidate"].Value = false', 'output 对应本例的输出端子。先清旧结果，再检查新数据。'],
  S06: ['Tools[name]', '练习字典返回数字。VP 的工具集合返回对象，要先检查名称，再核对工具类型。'],
  S07: ['ContrastThreshold = threshold', '将练习中的属性写入换成实际卡尺参数。只对已验证的配方赋值。'],
  S08: ['block.RunTool(', '原生工具组脚本先检查禁用状态，再执行工具并核对状态。Detect 是练习中的本地函数。'],
  S09: ['matches.Count == 0', '原课还比较前两名分差。本题验收规则更严格，只接收一个候选。'],
  S10: ['pose.Rotation', '先用 GetPose 得到变换，用 MapPoint 映射原点，再取弧度。坐标单位由输入图所选空间决定。'],
  S11: ['captured != requestId', '把练习中的 frame 对应到采集时绑定的编号。该编号由工程提供。'],
  S12: ['Measurement edge = inspect()', '先核对整张图，再在同一帧内按产品循环。不能对同一帧重复做新图准入检查。'],
  S13: ['output = new Output', '原课只保存一轮的结果。多产品时还要保存产品编号，不能反复覆盖同一条记录。'],
  S14: ['caliperImage.GetTransform', '两个边缘或孔心要先转进同一个标定空间，才能使用本题的毫米距离公式。'],
  S15: ['edge == null', '先排除无测量，再调用公差判断。缺失和超差需要分开记录。'],
  S16: ['edge.Frame != receivedFrame', '拼接前验证结果来自当前帧。文本格式是练习约定，真实通讯还需核对双方协议。'],
};
