# 在独立 QuickBuild 工程复验卡尺脚本

这份练习供 VisionPro 原生 ToolBlock 高级脚本学习。脚本参考 9.20 官方帮助，未在目标 SDK 编译或运行。先使用空工程和离线图像，不连接 PLC 或机械手。公司二次封装入口需另行核对。

## 建一把卡尺

1. 建一个独立的 ToolBlock，添加一把 CogCaliperTool，实例名为 CogCaliperTool1。按照 terminals.csv 建立四个输入和五个输出。Int32 对应 int，Double 对应 double，Boolean 对应 bool。
2. 在上游打开 01-strong.bmp，将 8 位灰度图送到块的 InputImage。检查图像实际类型为 CogImage8Grey。使用未标定原图的像素空间，图像宽 520、高 296。先让卡尺看到样图以配置区域，正式运行前取消对卡尺 InputImage 和 ContrastThreshold 的重复绑定。这两个属性将由脚本写入。
3. 单边 SingleEdge，从左到右，暗到亮 DarkToLight。矩形 ROI 中心 (260,148)，沿 X 长 360，沿 Y 投影高 60。把 MaxResults 设为 2，避免上限为 1 掩盖多候选。保留本机滤波与评分设置的记录。
4. 在高级脚本编辑器中将 CogToolBlockAdvancedScript.cs 的成员合入原生模板。保留本机类名、基类、记录相关回调，合并 using，替换同名的 Initialize 和 GroupRun，避免重复成员。确认目标版本引用包含 VisionPro、Caliper、ToolBlock、ToolGroup。编译通过再运行。不要把接收端类贴入 GroupRun。
5. MinContrast 取 30.0。先将 RequestId、ImageRequestId 都设为 101。在 QuickBuild 中运行整个块，核对工具状态、消息、工具 Results、HasCandidate 和 ResultRequestId。脚本已接管调度，GroupRun 的 false 禁止默认调度再次运行。业务是否可用需要另看输出。
6. 对照 checks.csv 依次换图与编号。禁用场景在块里禁用子工具，下一轮恢复。旧图仅改 ImageRequestId。运行警告是教学注入，若本机没有可复现的 Warning，记录为未测。晚到场景在接收端另改等待号，块内可能仍然 Accept。actual.csv 用于人工记录现场实测。

## 为什么样图结果可能不同

网页只计算理想灰度阶跃。原图内的干扰在 X = 188，目标在 X = 318。02-weak.bmp 的两处灰度变化为 20、48，只有大于阈值的边缘能入选。尝试 19、20、30、48，并观察候选数量。模拟坐标仅用于示意，真实亚像素位置、候选数和工具状态以对应 SDK 为准。无候选时如果工具先报告非 Accept，脚本按状态退出，不会再进 NO_CANDIDATE 分支。

## 接收端可以单独运行

使用 .NET 10 SDK，在 Receipt 目录运行 dotnet run。它只测试 CaliperReceipt.CanConsume，包含正常、禁用、运行警告、错误编号、迟到和非有限数等样例，不引用 Cognex，不触发采集或运动。真实宿主还需串行访问每个块实例，捕获异常后丢弃本轮输出，令完成或超时的请求失效，避免重复消费。

## 资料

- [GroupRun](https://docs.cognex.com/vpro_0x091400/web/EN/help/html/M_Cognex_VisionPro_ToolBlock_CogToolBlockAdvancedScriptBase_GroupRun.htm)
- [RunTool](https://docs.cognex.com/vpro_0x091400/web/EN/help/html/M_Cognex_VisionPro_Implementation_Internal_CogUserTool_RunTool.htm)
- [ContrastThreshold](https://docs.cognex.com/vpro_0x091400/web/EN/help/html/P_Cognex_VisionPro_Caliper_CogCaliper_ContrastThreshold.htm)
- [Results](https://docs.cognex.com/vpro_0x091400/web/EN/help/html/P_Cognex_VisionPro_Caliper_CogCaliperTool_Results.htm)
