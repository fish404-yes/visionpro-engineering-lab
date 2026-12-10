# PMAlign、Fixture 与 Caliper 的 SDK 复验

这套样图为合成的 520 × 296、8 位灰度 BMP。三张图可以导入 QuickBuild。随包的 `expected.csv` 记录浏览器模型和图像几何的参考值。当前环境缺少可运行的 VisionPro SDK，原生配方、匹配分数及亚像素结果仍需在目标版本验证。

## QuickBuild 接线

1. 新建 ToolBlock，依次放入 PMAlign、Fixture、Caliper。使用同一采集请求的原始灰度图，训练和运行都从根空间 `@` 开始。这三张未经图像处理的原图中，根空间与像素网格对齐。用 `01-reference.bmp` 配 PMAlign 训练图，框入工件轮廓、缺口和两孔。以 (255,146) 作模板原点，0 rad 作训练时的轴向。运行搜索范围覆盖 (255,146) 与 (320,170)，角度范围应包含 0° 和 +30°。
2. 按第 05 课选择已通过 SDK 运行状态、分数及歧义检查的候选。按第 04 课保留本轮请求号。把该候选完整的 `GetPose()` 送入 `Fixture.RunParams.UnfixturedFromFixturedTransform`，同时将同一采集图送入 `Fixture.InputImage`。把 `FixturedSpaceName` 设为 `Product`，把 `SpaceToOutput` 选为 `FixturedSpace`。
3. 将通过本轮验收的 `Fixture.OutputImage` 接到 `Caliper.InputImage`。用输出图中实际的完整 Product 空间名绑定 `Caliper.Region.SelectedSpaceName`。产品局部 ROI 的中心是 (32,14)，长度和高度为 22 与 4，旋转和斜切均为 0 rad。沿箭头从左向右越过暗孔右边，选 Single Edge、Dark To Light，允许运行工具返回至少两个候选来识别歧义。配好对比度门槛、滤波及评分器并记录参数。
4. 每次采图先清有效输出。当前图、位姿和 Fixture 输出都使用同一 `RequestId`，并记录输入所选空间和区域空间。空匹配、禁用、错误或旧帧时跳过后续阶段。确认卡尺当轮返回唯一候选后，读取 `PositionX` 和 `PositionY`。用本帧 `GetTransform("#", productSpace)` 把点换算为图像像素，再按验收条件发布。

视觉对象与方法命名可对照 [Cognex VisionPro 9.20 官方文档](https://docs.cognex.com/vpro_0x091400/web/EN/help/html/6c0b6add-8949-4ff1-8e7e-78a498daa8c0.htm)。文件采图格式见 [Acquiring Images from a File or Directory](https://docs.cognex.com/vpro_0x091400/web/EN/help/html/b98b7157-cc21-4f18-8bdc-a1deb9a9984d.htm)。

## 端子与验收

| 方向 | 配方端子 | 类型 | 约定 |
| --- | --- | --- | --- |
| 输入 | `InputImage` | `ICogImage` | 实际对象为 `CogImage8Grey`。SDK 复验从根空间 @ 开始。 |
| 输入 | `RequestId` | `Int32` | 宿主按采集递增。示例三张图依序用 1、2、3。 |
| 输出 | `ResultValid` | `Boolean` | 本轮图像、位姿、Fixture、卡尺与公差检查皆通过后为 true。 |
| 输出 | `ResultRequestId` | `Int32` | 有效结果对应的原请求号。本轮无效时清为 -1。 |
| 输出 | `ProductX`、`ProductY` | `Double` | 已选中 Product 的卡尺结果。本轮无效可在宿主内部清为 NaN。 |
| 输出 | `PixelX`、`PixelY` | `Double` | 由本轮坐标树换算到 # 的像素点。本轮无效可在宿主内部清为 NaN。 |
| 诊断 | `StatusText` | `String` | 保留拒绝原因，便于区分无匹配、变换方向、空间绑定和旧请求。 |

用压缩包内的 `expected.csv` 核对以下现象。CSV 中的 InputSpace 使用浏览器像素空间 `#`。浏览器坐标保留两位小数，不能用作 VisionPro 数值公差。

- 静态图和旋转图都应命中右侧孔的右边缘。产品局部点接近 (37,14)，像素点大致由 (292,160) 移到 (345,201)。依据 SDK 回放和现场样本再确定误差容限。
- 空工件图应得到 `ResultValid=false`，不应进入卡尺运行。按静态、旋转、失效、恢复顺序回放，确认失败帧没有上帧残留。
- 对第二张图重放第一张图的位姿请求号，或在验收分支故意使用反向变换、把 ROI 绑回像素空间，逐项核对拒绝原因。SDK 的变换对象不会替宿主校验来源，生产流程应记录源与目标空间，且只从通过本轮校验的 PMAlign 结果组装。
- 保存实测记录时包含 VisionPro 版本、采图序号、输入空间、ROI 空间、匹配分数、边缘坐标、运行状态和节拍。完成目标版本实测后，用 QuickBuild 保存真正的 `.vpp`，在一份新会话重新打开并重复三帧回放。
