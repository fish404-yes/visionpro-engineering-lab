// Generate the download and the browser recording from the same C# source.
// Only repository examples are compiled. Learner input never reaches this script.
import console from 'node:console';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { training } from '../src/content/training.ts';

const root = mkdtempSync(join(tmpdir(), 'vp-training-'));
const project = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
</Project>`;
const write = (file, contents) => writeFileSync(join(root, file), contents + '\n');
const usings = `using System.Globalization;
using System.Text;
using System.Text.Json;
using System.IO.Compression;`;

function method(task, fixed, trace) {
  const body = task.lines.flatMap(([original, note, view, revision], index) => {
    const line = fixed && revision ? revision : original;
    const statement = '        ' + line;
    if (!trace) return ['        // ' + (!fixed && revision ? 'TODO  ' : '') + note, statement];
    if (!view) return [statement];
    const log = `        Watch(${index}, $"${view}");`;
    return /return\b/.test(line) && !line.includes('Detect()') ? [log, statement] : [statement, log];
  });
  return `    public static string Inspect(${task.parameters})
    {
${body.join('\n')}
    }`;
}

const setup = `        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
        Console.OutputEncoding = new UTF8Encoding(false);`;
const recipe = '    sealed class Recipe { public int Threshold { get; set; } }';
function report(id, total) {
  return `    static void Save(int passed)
    {
        var path = Path.GetFullPath("${id}.result.json");
        File.WriteAllText(path, JsonSerializer.Serialize(new { format = "vp-lab-local-1", task = "${id}", passed, total = ${total} }));
        Console.WriteLine(path);
    }`;
}

const classes = [];
const runs = [];
const readme = ['# VP 工程脚本练习 · .NET 10', '',
  '1. 安装 .NET 10 SDK，在终端进入任一任务目录，例如 S01，执行 dotnet run。也可以直接打开该目录的 csproj。',
  '2. 先看哪组数据出错。在 Program.cs 的 Inspect 方法中设置断点，按 F10 单步执行，观察变量。',
  '3. 只改 TODO 对应的逻辑，再运行。目标是四组数据全部通过。自己增加一组数据再试一次。',
  '4. 最后再打开 Answers 中同编号的对照文件。答案文件不参与编译。',
  '5. 全部通过后，网站的学习记录可导入程序打印路径中的 .result.json。只含任务号与通过数量，仅供自学。',
  '6. Final 是独立汇总题，补全 Summarize 方法，用 10 组测试复核四电芯结果。详见源码注释。',
  '', '这些独立控制台工程使用模拟输入，不依赖 VisionPro，也不连接设备。练习中的对象和参数属于本地示例。', ''];
mkdirSync(join(root, 'pack/Answers'), { recursive: true });
for (const [id, task] of Object.entries(training)) {
  mkdirSync(join(root, 'pack', id));
  write(`pack/${id}/${id}.csproj`, project);
  const title = id + ' ' + task.name;
  readme.push('## ' + title, '', task.scene, '', task.change, '');
  const tests = task.samples.map(([args, expected, label]) =>
    `        Check("${label}", Inspect(${args}), ${JSON.stringify(expected)});`).join('\n');
  for (const fixed of [false, true]) {
    const name = id + (fixed ? 'After' : 'Before');
    const code = `${usings}

// ${title}
// ${task.scene}
// 任务  ${task.change}
class Program
{
${id === 'S07' ? recipe : ''}
${method(task, fixed, false)}

    static void Main()
    {
${setup}
        int passed = 0;
        void Check(string sample, string actual, string expected)
        {
            if (actual == expected) passed++;
            Console.WriteLine($"{sample}  实际 [{actual}]  目标 [{expected}]");
        }
${tests}
        Save(passed);
        Console.WriteLine($"{passed}/4");
    }
${report(id, 4)}
}`;
    write(fixed ? `pack/Answers/${id}.cs.txt` : `pack/${id}/Program.cs`, code);
    classes.push(`class ${name} : Recorder
{
${recipe}
${method(task, fixed, true)}
}`);
    for (const [args] of task.samples) {
      runs.push(`        Capture("${id}", ${fixed}, () => ${name}.Inspect(${args}));`);
    }
  }
}
const readSource = file => readFileSync('scripts/training/' + file, 'utf8').replaceAll('\r\n', '\n').trimEnd();
const final = readSource('Final.cs').replace('    // REPORT', report('Final', 10));
mkdirSync(join(root, 'pack/Final'));
write('pack/Final/Final.csproj', project);
write('pack/Final/Program.cs', final);
write('pack/Answers/Final.cs.txt', final.replace('        // TODO\n        return "TODO";', readSource('Final.answer.txt')));
write('pack/README.md', readme.join('\n'));
mkdirSync(join(root, 'runner'));
write('runner/Runner.csproj', project);
write('runner/Program.cs', `${usings}
class Recorder
{
    static readonly List<object> frames = new();
    static List<object> steps = new();
    protected static void Watch(int line, string value) => steps.Add(new { line, value });
    static void Capture(string id, bool revised, Func<string> evaluate)
    {
        steps = new();
        var output = evaluate();
        frames.Add(new { id, revised, output, steps });
    }
    static void Main()
    {
${setup}
${runs.join('\n')}
        File.WriteAllText("runs.json", JsonSerializer.Serialize(frames));
        using var zip = ZipFile.Open("training.zip", ZipArchiveMode.Create);
        foreach (var file in Directory.GetFiles("pack", "*", SearchOption.AllDirectories).Order(StringComparer.Ordinal))
        {
            var entry = zip.CreateEntry(Path.GetRelativePath("pack", file).Replace(Path.DirectorySeparatorChar, '/'));
            entry.LastWriteTime = new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero);
            using var source = File.OpenRead(file);
            using var target = entry.Open();
            source.CopyTo(target);
        }
    }
}
${classes.join('\n')}`);
execFileSync('dotnet', ['run', '--project', 'runner'], { cwd: root, stdio: 'inherit' });
const runsByTask = {};
for (const { id, revised, output, steps } of JSON.parse(readFileSync(join(root, 'runs.json'), 'utf8'))) {
  const record = runsByTask[id] ??= { before: [], after: [] };
  const group = revised ? record.after : record.before;
  if (revised && output !== training[id].samples[group.length][1]) throw Error(id + ' unexpected ' + output);
  group.push({ output, steps });
}
writeFileSync('src/content/training-traces.json', JSON.stringify(runsByTask, null, 1) + '\n');
copyFileSync(join(root, 'training.zip'), 'public/visionpro/csharp-training.zip');
console.log(runs.length + ' recorded runs. Source directory ' + root);
