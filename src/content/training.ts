import type { PublishedId } from './catalog.ts';

type Line = [code: string, explanation: string, watch: string, revision?: string];
type Sample = [input: string, expected: string, label: string];
export interface ScriptTask {
  name: string;
  skill: string;
  lesson: PublishedId;
  scene: string;
  change: string;
  tip: string;
  parameters: string;
  lines: Line[];
  samples: Sample[];
}

export const training: Record<string, ScriptTask> = {
  S01: {
    name: '把匹配分数存进变量', skill: 'double · 赋值', lesson: '05',
    scene: '第二张图的分数变了，屏幕上却总是 0.95。看右边哪一行丢掉了输入。',
    change: '让 score 每次都取本帧的 input，保留两位小数显示。', tip: '等号右边填变量名。固定数字只对第一帧碰巧正确。',
    parameters: 'double input',
    lines: [
      ['double score = 0.95;', 'double 存小数。赋值时，右边的值被写入左边的变量。', 'input={input:F2} · score={score:F2}', 'double score = input;'],
      ['string text = score.ToString("F2");', 'F2 把分数显示成两位小数。', 'text={text}'],
      ['return text;', '交给调用者显示。', '显示={text}'],
    ],
    samples: [['0.95', '0.95', '首帧'], ['0.63', '0.63', '换工件'], ['0.0', '0.00', '零分'], ['0.87', '0.87', '再换一件']],
  },
  S02: {
    name: '放行恰好达标的产品', skill: 'bool · if', lesson: '05',
    scene: '配方要求分数至少 0.90。临界件被误判，点到第二帧看原因。',
    change: '让 0.90 通过，0.89 仍然失败。仅改 if 里的比较。', tip: '大于不包含等于。分数已限定在 0 到 1。',
    parameters: 'double score',
    lines: [
      ['double limit = 0.90;', '保存本配方的最低分数。', 'limit={limit:F2}'],
      ['bool ok = false;', '先默认本次检查未通过。', 'ok={ok}'],
      ['if (score > limit) ok = true;', '条件成立才把开关置为真，否则保留原值。', 'score={score} · ok={ok}', 'if (score >= limit) ok = true;'],
      ['return ok ? "OK" : "NG";', '问号前为真就取 OK，否则取 NG。', 'ok={ok}'],
    ],
    samples: [['0.95', 'OK', '正常'], ['0.90', 'OK', '临界'], ['0.89', 'NG', '差一点'], ['0.899', 'NG', '更多小数']],
  },
  S03: {
    name: '漏检时拦住残留高分', skill: '&& · 多个条件', lesson: '04',
    scene: '上一件留下 0.96，这一帧没有匹配。只看分数会发生什么？',
    change: '只有 found 为真且 score 至少为 0.90 才放行。', tip: '用 && 连接两个条件。前一个为假时，后一个不用再算。',
    parameters: 'bool found, double score',
    lines: [
      ['bool enough = score >= 0.90;', '先算分数条件。这里输入均为合法分数。', 'enough={enough}'],
      ['bool ok = enough;', '观察放行条件是否检查了本帧匹配标志。', 'found={found} · ok={ok}', 'bool ok = found && enough;'],
      ['return ok ? "OK" : "NG";', '这里只表示候选的初步判断。', 'ok={ok}'],
    ],
    samples: [['true, 0.96', 'OK', '有匹配'], ['false, 0.96', 'NG', '漏检残留'], ['true, 0.80', 'NG', '低分'], ['false, 0.90', 'NG', '漏检临界']],
  },
  S04: {
    name: '识别端子里的值类型', skill: 'object · is', lesson: '03',
    scene: '输入端子按 object 接收。误把字符串 "0.92" 当作 double 会让错误配方混入流程。',
    change: '仅接收实际类型为 double 的输入。其他类型及空值统一输出 TYPE。', tip: 'is double 判断对象里的真实类型，非空不代表类型正确。',
    parameters: 'object? raw',
    lines: [
      ['bool valid = raw != null;', '先判断能否使用原始值。', '类型={raw?.GetType().Name ?? "null"} · valid={valid}', 'bool valid = raw is double;'],
      ['string value = valid ? raw!.ToString()! : "TYPE";', '只在通过检查时取显示文本。! 只影响编译器的空值分析。', 'value={value}'],
      ['return value;', 'TYPE 表示需要复核端子定义和上游输入。', '输出={value}'],
    ],
    samples: [['0.92', '0.92', '小数'], ['"0.92"', 'TYPE', '字符串'], ['null', 'TYPE', '空端子'], ['1', 'TYPE', '整数']],
  },
  S05: {
    name: '写回本轮输出标志', skill: '布尔赋值 · 清旧值', lesson: '03',
    scene: '用局部变量 output 模拟 HasCandidate 端子。上次为真，这次工具没有执行。',
    change: '每次进入方法先把 output 置为 false，只有本轮执行成功且有候选才改为 true。', tip: 'previous 只用来重放故障。新一轮的初值不应依赖它。',
    parameters: 'bool previous, bool ran, int count',
    lines: [
      ['bool output = previous;', '查看本轮计算从哪个值开始。', 'previous={previous} · output={output}', 'bool output = false;'],
      ['if (ran && count > 0) output = true;', '运行成功且候选数大于零，才点亮标志。', 'ran={ran} · count={count} · output={output}'],
      ['return output ? "ON" : "OFF";', '在原生工程中对应写回输出端子。展开下方原生脚本查看。', 'output={output}'],
    ],
    samples: [['false, true, 1', 'ON', '当前有值'], ['true, false, 1', 'OFF', '未运行'], ['true, true, 0', 'OFF', '空集合'], ['true, false, 0', 'OFF', '上轮通过']],
  },
  S06: {
    name: '按实例名找到正确工具', skill: '字典 · TryGetValue', lesson: '02',
    scene: '两把卡尺的阈值不同。用字典代替工具表，练习按实例名读取对象。这里的数字代表阈值。',
    change: '把固定的 Left 改成传入的 name。找不到名称时仍返回 MISSING。', tip: '引用变量 name 时不要加引号，"name" 会去找字面名称。',
    parameters: 'string name',
    lines: [
      ['var tools = new Dictionary<string,int> { ["Left"] = 20, ["Right"] = 45 };', '构造练习数据，每个名字对应自己的阈值。', '工具数={tools.Count}'],
      ['bool found = tools.TryGetValue("Left", out int threshold);', '查询成功时 out 参数接收阈值。这里是标准字典，VP 工具集合另见原课。', 'found={found} · threshold={threshold}', 'bool found = tools.TryGetValue(name, out int threshold);'],
      ['return found ? threshold.ToString() : "MISSING";', '找不到时不要把默认值 0 当作阈值。', 'found={found}'],
    ],
    samples: [['"Left"', '20', '左卡尺'], ['"Right"', '45', '右卡尺'], ['"Top"', 'MISSING', '缺少工具'], ['"left"', 'MISSING', '大小写不同']],
  },
  S07: {
    name: '把配方写到当前卡尺', skill: '对象引用 · 属性', lesson: '03',
    scene: '配方从 20 换到 45，工具里的值没变。用本地 Recipe 类的属性练习写入。',
    change: '把收到的 input 写给当前对象的 Threshold 属性。保留本练习约定的 10～80 检查。', tip: 'active 和 recipe 引用同一个对象。原生卡尺参数路径见第 03 课，练习范围由这里的配方指定。',
    parameters: 'int input',
    lines: [
      ['var recipe = new Recipe();', '本地练习类有一个初值为 0 的整数属性。', 'Threshold={recipe.Threshold}'],
      ['var active = recipe;', '两个变量指向同一个对象。', '同一对象={ReferenceEquals(active, recipe)}'],
      ['bool valid = input >= 10 && input <= 80;', '先按练习配方检查范围。', 'valid={valid}'],
      ['if (valid) active.Threshold = 20;', '给当前对象赋值，再从原引用读取。', 'recipe.Threshold={recipe.Threshold}', 'if (valid) active.Threshold = input;'],
      ['return valid ? recipe.Threshold.ToString() : "BLOCK";', '超出范围时停止应用配方。', 'valid={valid}'],
    ],
    samples: [['20', '20', '默认'], ['45', '45', '换配方'], ['90', 'BLOCK', '越界'], ['10', '10', '下限']],
  },
  S08: {
    name: '工具禁用时跳过执行', skill: '方法调用 · 短路', lesson: '03',
    scene: '用本地函数模拟检测成功或失败。工具被禁用时，观察 calls 应该是多少。',
    change: '先判断 enabled。禁用时不调用 Detect()，启用才运行一次。', tip: '把 enabled 放在 && 左边。原生 RunTool 对禁用工具会跳过，调用后还需验证运行状态。',
    parameters: 'bool enabled, bool success',
    lines: [
      ['int calls = 0;', '用计数器记录本轮实际调用次数。', 'calls={calls}'],
      ['bool Detect() { calls++; return success; }', '定义本地函数。定义时没有执行函数体。', 'calls={calls}'],
      ['bool ok = Detect();', '观察执行次数与成功标志。', 'calls={calls} · ok={ok}', 'bool ok = enabled && Detect();'],
      ['return calls == 0 ? "SKIP" : (ok ? "OK" : "FAIL");', '跳过和执行失败分开报告。', 'calls={calls}'],
    ],
    samples: [['true, true', 'OK', '成功'], ['false, true', 'SKIP', '工具禁用'], ['true, false', 'FAIL', '执行失败'], ['false, false', 'SKIP', '禁用且故障']],
  },
  S09: {
    name: '确认唯一候选再取分数', skill: '数组 · 下标', lesson: '05',
    scene: '本工位只允许一个候选。输入为本轮通过初筛的分数数组，空数组代表没有结果。',
    change: '要求数量恰好为 1，才可以读取 scores[0]。', tip: '下标从 0 开始。数组使用 Length，VP 结果集合使用对应的 Count。',
    parameters: 'double[] scores',
    lines: [
      ['int count = scores.Length;', '查看当前结果数量。', 'count={count}'],
      ['bool usable = count > 0;', '有结果与唯一结果是两个条件。', 'usable={usable}', 'bool usable = count == 1;'],
      ['string text = usable ? scores[0].ToString("F2") : "BLOCK";', '条件不通过时不访问数组首项。', 'text={text}'],
      ['return text;', '候选不唯一时返回拦截标志。', 'text={text}'],
    ],
    samples: [['new double[] { 0.93 }', '0.93', '唯一'], ['new double[] { 0.94, 0.91 }', 'BLOCK', '相似件'], ['Array.Empty<double>()', 'BLOCK', '漏检'], ['new double[] { 0.99, 0.98, 0.97 }', 'BLOCK', '三件']],
  },
  S10: {
    name: '把位姿的弧度转成角度', skill: 'Math.PI · 单位', lesson: '05',
    scene: '已将本帧模板原点映射到像素空间。输入 x、y 是像素，rad 是旋转弧度，界面要求显示度。',
    change: '把 rad 乘以 180.0，再除以 Math.PI。坐标保持不变。', tip: 'π 弧度等于 180°。完整 GetPose、原点映射与 Rotation 读取见原课。',
    parameters: 'double x, double y, double rad',
    lines: [
      ['double deg = rad;', '同一个数直接换标签会误导读数。', 'rad={rad:F3} · deg={deg:F2}', 'double deg = rad * 180.0 / Math.PI;'],
      ['string xy = $"{x:F1},{y:F1}";', '保留像素坐标的小数位。', 'xy={xy}'],
      ['return $"{xy},{deg:F1}°";', '拼上转角供调试显示。', 'deg={deg:F1}'],
    ],
    samples: [['255, 146, 0', '255.0,146.0,0.0°', '零角'], ['255, 146, Math.PI / 6', '255.0,146.0,30.0°', '旋转'], ['100, 50, -Math.PI / 2', '100.0,50.0,-90.0°', '负角'], ['30, 20, Math.PI', '30.0,20.0,180.0°', '半圈']],
  },
  S11: {
    name: '拒绝上一帧的非空结果', skill: '可空值 · 帧号', lesson: '04',
    scene: '卡尺执行状态已由上游检查。现在收到一个非空的边缘坐标，先问它属于哪一帧。',
    change: '要求结果非空且 frame 与 request 相等，否则返回 BLOCK。', tip: 'HasValue 只能判断是否有值。旧值也可能非空。',
    parameters: 'int request, int frame, double? edge',
    lines: [
      ['bool present = edge.HasValue;', 'double? 可以表示缺失的测量值。', 'present={present}'],
      ['bool valid = present;', '同时核对图像请求和结果来源。', 'request={request} · frame={frame} · valid={valid}', 'bool valid = present && frame == request;'],
      ['if (!valid) return "BLOCK";', '无效时提前结束，后面的读值不会执行。', '提前结束={!valid}'],
      ['return edge.GetValueOrDefault().ToString("F2");', '本例先检查空值再读取。', 'edge={edge}'],
    ],
    samples: [['81, 81, 35.5', '35.50', '本帧'], ['82, 81, 35.5', 'BLOCK', '旧值'], ['83, 83, null', 'BLOCK', '空结果'], ['84, 85, 37.1', 'BLOCK', '错帧']],
  },
  S12: {
    name: '四个工件别漏掉最后一个', skill: 'for · 循环边界', lesson: '15',
    scene: '一个数组记录一帧内每个工件是否合格。第四件不良却没被计入。观察 i 的最后一个值。',
    change: '让 i 从 0 一直走到 ok.Length - 1。上界用 i < ok.Length。', tip: '数组长度为 4 时，有效下标是 0、1、2、3。空数组只表示统计数为零，不能由此判断整批合格。',
    parameters: 'bool[] ok',
    lines: [
      ['int ng = 0;', '从本帧重新统计。', 'ng={ng}'],
      ['for (int i = 0; i < ok.Length - 1; i++) {', '每次进入循环，观察下标和当前产品状态。', 'i={i} · ok[i]={ok[i]}', 'for (int i = 0; i < ok.Length; i++) {'],
      ['    if (!ok[i]) ng++;', '遇到不良品就将计数加一。', 'ng={ng}'],
      ['}', '本次循环结束，前进到下一个下标。', ''],
      ['return ng.ToString();', '交给界面显示不良品数。', 'ng={ng}'],
    ],
    samples: [['new[] { false, true, true, true }', '1', '第一件 NG'], ['new[] { true, true, true, false }', '1', '第四件 NG'], ['Array.Empty<bool>()', '0', '没有工件'], ['new[] { false, true, false, false }', '3', '多件 NG']],
  },
  S13: {
    name: '保存不良品的工位号', skill: 'List · Add', lesson: '15',
    scene: '现场编号从 1 开始，数组下标从 0 开始。找出屏幕上工位号错一位的原因。',
    change: '保留索引 i 用于读数组，向 bad 添加 i + 1。', tip: '工位号只在保存时转换。不要把数组访问也改成 i + 1。',
    parameters: 'bool[] ok',
    lines: [
      ['var bad = new List<int>();', '每批创建独立清单，避免混入上一批。', 'Count={bad.Count}'],
      ['for (int i = 0; i < ok.Length; i++) {', '按顺序检查每个工位。', 'i={i} · ok[i]={ok[i]}'],
      ['    if (!ok[i]) bad.Add(i);', 'Add 在末尾追加一个工位号。', '清单=[{string.Join(",", bad)}]', '    if (!ok[i]) bad.Add(i + 1);'],
      ['}', '本次循环结束。', ''],
      ['return bad.Count == 0 ? "NONE" : string.Join(",", bad);', '用逗号连接编号，空清单用 NONE 显示。', 'Count={bad.Count}'],
    ],
    samples: [['new[] { true, true }', 'NONE', '全合格'], ['new[] { false, true, false, true }', '1,3', '隔位 NG'], ['new[] { false }', '1', '首件'], ['new[] { true, false, true, false }', '2,4', '第二和第四件']],
  },
  S14: {
    name: '测量两个孔的中心距', skill: 'Math.Sqrt · 两点距离', lesson: '08',
    scene: '两个孔已经转到同一个标定空间，单位为 mm。只看 X 差，斜着放就会量短。',
    change: '用 Math.Sqrt(dx * dx + dy * dy) 求距离。保留两位小数。', tip: '横纵两个方向都要参与计算。两点必须在同一毫米空间。',
    parameters: 'double x1, double y1, double x2, double y2',
    lines: [
      ['double dx = x2 - x1;', '计算水平方向的有符号差。', 'dx={dx}'],
      ['double dy = y2 - y1;', '计算垂直方向的有符号差。', 'dy={dy}'],
      ['double distance = Math.Abs(dx);', '比较投影长度与真实平面距离。', 'distance={distance:F2} mm', 'double distance = Math.Sqrt(dx * dx + dy * dy);'],
      ['return distance.ToString("F2");', '只在显示时舍入。', 'distance={distance:F2} mm'],
    ],
    samples: [['0, 0, 5, 0', '5.00', '水平'], ['0, 0, 3, 4', '5.00', '倾斜'], ['2, 1, 2, 7', '6.00', '竖直'], ['7, 9, 4, 5', '5.00', '反向']],
  },
  S15: {
    name: '封装尺寸公差判断', skill: '方法 · 参数和返回值', lesson: '15',
    scene: '两处宽度共用同一个判定方法。规格为 10.0 ± 0.5 mm，两端都要检查。',
    change: '修改 InSpec 的返回表达式，要求 v >= low && v <= high。', tip: '封装在一个方法里，两处调用同步生效。参数 v 是每次传入的宽度。',
    parameters: 'double a, double b',
    lines: [
      ['double low = 9.5, high = 10.5;', '取出规格上下限，单位 mm。', '范围={low}～{high}'],
      ['bool InSpec(double v) => v <= high;', '定义局部方法，箭头右侧是每次调用时返回的判断。', '下限={low} · 上限={high}', 'bool InSpec(double v) => v >= low && v <= high;'],
      ['bool first = InSpec(a);', '把 a 传给 v，接收布尔值。', 'first={first}'],
      ['bool second = InSpec(b);', '换成 b，再调用一次。', 'second={second}'],
      ['return first && second ? "OK" : "NG";', '两处都合格才通过。', 'first={first} · second={second}'],
    ],
    samples: [['10, 10.2', 'OK', '合格'], ['9.4, 10', 'NG', '过窄'], ['9.5, 10.5', 'OK', '两端边界'], ['10, 9.3', 'NG', '第二处过窄']],
  },
  S16: {
    name: '生成带帧号的结果文本', skill: '字符串插值 · 格式化', lesson: '15',
    scene: '练习约定每条文本为 帧号,判定,宽度。无测量时宽度必须留空。这里只生成文本，不发送数据。',
    change: '在原输出前加 frame 和逗号，保留无效帧的空字段。', tip: '把 {frame} 放在插值字符串最前。工程已设置不随系统地区变化的小数点格式，实际协议由双方确认。',
    parameters: 'int frame, bool ok, double? width',
    lines: [
      ['string state = ok && width.HasValue ? "OK" : "NG";', '没有宽度也要报 NG。', 'state={state}'],
      ['string value = width?.ToString("F2") ?? "";', '有值才格式化，缺失时输出空字符串。', 'value=[{value}]'],
      ['string text = $"{state},{value}";', '插值字符串把变量放到花括号所在位置。', 'text={text}', 'string text = $"{frame},{state},{value}";'],
      ['return text;', '仅在控制台查看本帧结果。', 'text={text}'],
    ],
    samples: [['101, true, 10.2', '101,OK,10.20', '正常'], ['102, false, null', '102,NG,', '无结果'], ['103, false, 11', '103,NG,11.00', '超差'], ['104, true, null', '104,NG,', '缺少宽度']],
  },
};
