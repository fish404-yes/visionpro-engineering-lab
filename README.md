# VisionPro Engineering Lab

面向已有机器视觉和设备联调经验的工程师。通过原生 VisionPro 工具、C# 脚本与浏览器工位实验学习数据传递和抓取定位。

[打开学习工作台](https://fish404-yes.github.io/visionpro-engineering-lab/)

## 从纯 C# 过渡到 ToolBlock 高级脚本

打开[原生卡尺脚本实战](https://fish404-yes.github.io/visionpro-engineering-lab/#/lab/caliper)，先调出弱边，核对端子与实例，修复六处代码，再用八个工况分辨工具缓存、块输出与接收端。16 项网页进度随学习记录合并。

[下载 QuickBuild 复验包](https://fish404-yes.github.io/visionpro-engineering-lab/visionpro/native-caliper.zip) 后，按[操作说明](docs/native-caliper.md)在独立工程里检查。浏览器采用理想灰度阶跃和预设工况，不调用 VisionPro。原生脚本由第 02、04 课同源代码组合，保留目标版本模板的其他成员。脚本通过 Roslyn 语法检查，未在目标 SDK 编译或运行。包内 Receipt 是可单独运行的 .NET 10 接收端测试。

维护者在项目根目录执行 `node scripts/build-native.mjs` 可重新生成复验包。需要 Node 24 及 .NET 10 SDK。打包前检查语法，打包后运行独立接收端测试。

## C# 脚本训练室

从 [S01 保存分数](https://fish404-yes.github.io/visionpro-engineering-lab/#/scripts/S01) 起步，或先试 [S12 漏掉第四件](https://fish404-yes.github.io/visionpro-engineering-lab/#/scripts/S12)。在 [16 题目录](https://fish404-yes.github.io/visionpro-engineering-lab/#/scripts) 可以查看待复练步骤、本地自测记录和四周路线。

1. 找出一帧原输出与目标不一致的样例。
2. 单步查看输入、变量和输出。页面回放预先运行的 .NET 10 教学程序，循环会出现多次，提前返回会跳过后续记录点。
3. 补齐原方法体，再根据新要求改动逻辑。网页按指定语句核对，其他等价解法请在本地编译。
4. 用第四组数据预测输出，展开原课 VP 工程上下文，区分纯 C#、原生 SDK 和公司封装。

[下载 C# 工程包](https://fish404-yes.github.io/visionpro-engineering-lab/visionpro/csharp-training.zip)。解压后进入 S01 等目录，使用 .NET 10 SDK 运行 `dotnet run`。目标为 4/4。Final 要独立写四电芯汇总方法，目标为 10/10。只处理模拟的高度代表值，不执行整圈检测。参考文件独立放在 Answers。程序会在运行目录写出对应的 .result.json，网站「学习记录」可导入全部通过的报告。仅用于个人自评，不验证文件签名或实际设备。

[流程搭建与排故](https://fish404-yes.github.io/visionpro-engineering-lab/#/assembly) 可从空流程添加、排序和删除工具，或加载错接的流程。定位采用示例位姿，孔心和卡尺使用合成灰度数据，双 Mark 只计算离线候选。每个项目用四组工况验收。网页不执行用户代码、不发送运动指令。

维护者修改练习后，用 Node 24 和 .NET 10 SDK 运行 `node scripts/build-training.mjs`，从同一组课程数据生成网页回放与下载包，随后运行 `npm run check`。Pages 使用已提交的录制数据和压缩包。

## 2D 案例跟练

在 [11 个现场案例](https://fish404-yes.github.io/visionpro-engineering-lab/#/cases) 中任选一题，按「看结果 → 造故障 → 再验证 → 写 C#」练习。每次核对使用当前模拟器的状态。C# 填空只检查约定的答案，可从页面顶部进入完整配置和逐行讲解。

- [定位与测量](https://fish404-yes.github.io/visionpro-engineering-lab/#/cases/05) 先训练完整特征，切换相似件，缩小搜索范围。核对第三步后，进入 Fixture 查看带过来的工件。同一标签页内可继续传递卡尺边缘和帧号。
- [抓取与标定](https://fish404-yes.github.io/visionpro-engineering-lab/#/cases/09) 在固定相机上练习越界、点序、跨角度边界和换平面复验。
- [手眼、贴合与循环](https://fish404-yes.github.io/visionpro-engineering-lab/#/cases/13) 区分曝光位姿、贴合周期和检测帧号。所有运动结果仅供离线学习。

44 个检查点独立保存，可随学习记录导入导出。刷新后按通过项继续。临时参数和输入的代码不放进备份，重新进入时可展开「回看前面操作」还原工况。

## 快速上手

1. 先做[第 06 课跟练](https://fish404-yes.github.io/visionpro-engineering-lab/#/lessons/06?step=observe)。观察产品坐标跟随、完成三处接线、练习五条 C# 语句，最后换工件做两次定位和一次漏检验证。可跳转任一步，八个操作通过项随学习记录合并。
2. 试试[第一个 ToolBlock 脚本](https://fish404-yes.github.io/visionpro-engineering-lab/#/lessons/02?section=first-script)。切换四帧，修改分数下限，展开原生高级脚本并逐行查看。操作只针对独立练习块。
3. 用 [ScoreCheck.cs](public/visionpro/ScoreCheck.cs) 替换 C# 控制台项目的 Program.cs，先运行，再按 TODO 修改一次分数判断。原配方预期 5/6，调整到正确边界后应为 6/6。该程序只使用 .NET。

网页的单句检查器只识别题目约定的 C# 写法，按示例数据计算预期行为，不编译输入或运行 VisionPro。浏览器保留通过记录，输入内容不写入备份。第 01–17 课均提供现场问题、迁移提示及直达配置、代码、练习或自测的入口。

## 第一阶段

- 学习工作台、22 课导航、7 个工业项目的目录。
- 已开放第 01–17 课，覆盖 ToolBlock、C#、工业检测、抓取定位、九点标定、手眼、上下相机贴合、循环检测、3D 高度图与基准面拟合。
- 第 04 课的卡尺结果回放可检查正常、空结果、禁用、旧帧入站和结果晚到时的端子与下游决策。
- 第 05 课可练习训练区域、模板原点、搜索窗口、分数门槛以及输出空间和角度单位。
- 第 06 课可对照像素固定 ROI 与产品 ROI，练习产品坐标和图像像素的双向映射。
- 第 05–07 课可将同一帧的灰度图、匹配位姿和请求号传到卡尺。第 06 课可注入 ROI 与位姿故障，第 07 课从图像取样，可核对剖面、边缘和双向坐标。
- 第 08 课接收卡尺的同帧边缘，通过产品、根和标定空间读取毫米坐标，并模拟重采样、参数写反及标定未通过校验的情况。
- [SDK 复验包](https://fish404-yes.github.io/visionpro-engineering-lab/visionpro/fixture-caliper-samples.zip)含三张 8 位 BMP、QuickBuild 接线和浏览器参考端子值。目标 SDK 实测和保存 VPP 仍待完成。
- 单点抓取实验支持修改模板姿态、示教原点、抓取偏置和标定比例，观察像素坐标、Base 候选及各项拦截原因。
- 第 09 课在课内复用该工位，逐行讲解局部偏置、Base 映射与抓取结果的发布条件。
- 第 10 课在同一固定相机约定下用 A、B 的中点与方向计算相对示教位姿，回放点序、漏检、间距和混帧故障。
- 第 11 课回放跨越 ±180° 的方向差，对比旋转中心随动与仅平移中心造成的抓取误差。
- 第 12 课拟合九组像素与 Base 点，用独立点及工作区门限区分错配、平面变化和外推。
- 第 13 课把腕载相机中的点先换到末端，再用曝光位姿换到 Base，回放实时位姿误用与重新拍照。
- 第 14 课把上下相机的贴合基准统一到 Base，区分基准差与末端补偿，并回放周期、曝光与轴向错误。
- 第 15 课回放六轮检测，比较 Product 动态 ROI 与固定像素 ROI，并验证定位失败、旧图和旧位姿的拦截。
- 第 16 课在四电芯模拟扫描里联动点选灰度和高度图，调节 XYZ 换算比例，并对比缺测码、掩膜无效与有效原始码 0。
- 第 17 课在四电芯高度图上逐颗拟合基材平面，用独立点复核，并对比沿 Z 高度差和法向距离。
- 学习记录保存在当前浏览器。可用 JSON 在设备间合并进度。测验与上次学习位置按较新的时间保留，已完成课程与实验验证项合并。
- 其余 5 课和其他 6 个项目待开发。

## 在本机运行

需要 Node.js 24 或更高版本。安装依赖后，课程、练习、模拟、公式和学习记录均在浏览器内运行。官方文档链接需要联网。

```bash
npm ci
npm run dev
```

## 验证

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

`check` 运行 ESLint、Node 测试、TypeScript 检查及 Vite 构建。端到端测试从站点子路径加载 `dist`，使用桌面 Chromium 与移动浏览器仿真。Windows 可通过环境变量 `LAB_BROWSER_CHANNEL=chrome` 使用已安装的 Chrome。

在资料页可查看 Cognex 官方文档、适用版本和每条引用用于核对的 API。原生示例使用 VisionPro 9.20 文档核对签名，QuickBuild 操作参考 9.21 SR1。SDK 示例需在目标版本及配方中编译、运行。抓取实验使用平面数学模型和模拟工位状态，输出保留在浏览器中。

## 扩展课程

- `src/content/catalog.ts` 维护课程目录和已开放课程摘要。
- `src/content/quick-start.ts` 定义快速入口和跟练，`src/content/first-script.ts` 保存入门脚本，`src/domain/quick-script.ts` 处理指定语句的样例验证。
- `src/content/lesson-*.ts` 保存独立课程数据。课程正文在 `src/content/lessons.ts` 注册，目录里的预告只需保留课号和标题。
- `src/content/sources.ts` 维护官方资料、版本与核对点。课程通过引用 ID 选择内容。
- `src/pages/`、`src/components/` 渲染工作台、课程和实验，`src/styles/` 使用共享主题变量。
- `src/domain/pick.ts` 和 `src/domain/progress.ts` 保存独立的数学与记录处理。
- `public/diagrams/` 保存用 Archify 生成的抓取流程图及其 JSON 来源。
- `node scripts/export-fixture-samples.mjs <输出目录>` 生成复验包的图像和参考值。将输出目录内的五个文件压缩为 `public/visionpro/fixture-caliper-samples.zip`。

GitHub Pages 工作流验证并构建站点，再上传静态产物。Vite 使用相对资源路径，课程使用 Hash 路由，课页链接可以直接打开和刷新。
