import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { nativeBlock, ports } from '../src/content/native-toolblock.ts';
import { acceptCaliper } from '../src/content/caliper-result-code.ts';
import { benchCases, grayStrip, runBench, sampleIds, samples } from '../src/domain/native-caliper.ts';
import { grayBitmap } from './gray-bitmap.mjs';

const root = mkdtempSync(join(tmpdir(), 'vp-caliper-'));
const pack = join(root,'pack');
mkdirSync(join(pack,'Receipt'), { recursive:true });
const source = example => '\uFEFF' + example.lines.map(([line]) => line).join('\r\n') + '\r\n';
const write = (name, data) => writeFileSync(join(pack, name), data);
const csv = rows => '\uFEFF' + rows.map(row => row.join(',')).join('\r\n') + '\r\n';
const project = '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings></PropertyGroup></Project>';
write('CogToolBlockAdvancedScript.cs',source(nativeBlock));
write('Receipt/CaliperReceipt.cs',source(acceptCaliper));
write('Receipt/Receipt.csproj',project);
copyFileSync('scripts/native-receipt.cs',join(pack,'Receipt/Program.cs'));
copyFileSync('docs/native-caliper.md',join(pack,'README.md'));
write('terminals.csv',csv([['方向','名称','类型','说明'], ...ports]));
for (const id of sampleIds) write(samples[id].file, grayBitmap(grayStrip(id)));
const results = benchCases.map((_,i) => runBench(i,101+i,null));
const headers = ['工况','文件','RequestId','ImageRequestId','等待号','MinContrast','RunTool','块状态','CandidateCount','HasCandidate','ResultRequestId','EdgeX','EdgeY','接收端','诊断'];
const rows = results.map(r => [r.title,samples[r.sample].file,r.request,r.captured,r.waiting,30,r.ran,r.status,r.output.count,r.valid,r.output.request,
  r.output.x ?? 'NaN',r.output.y ?? 'NaN',r.delivered,r.reason]);
write('checks.csv', csv([headers,...rows]));
write('actual.csv',csv([headers,...rows.map(row => row.map((v,i) => i < 6 ? v : ''))]));

// Roslyn syntax validation only. No stub Cognex types, no claim of SDK compilation.
mkdirSync(join(root, 'check'));
writeFileSync(join(root,'check/Check.csproj'),project.replace('</Project>',
  '<ItemGroup>' + ['Microsoft.CodeAnalysis','Microsoft.CodeAnalysis.CSharp'].map(name =>
    '<Reference Include="' + name + '"><HintPath>$(MSBuildToolsPath)/Roslyn/bincore/' + name + '.dll</HintPath></Reference>').join('') +
  '</ItemGroup></Project>'));
writeFileSync(join(root,'check/Program.cs'),[
  'using System.IO.Compression;',
  'using Microsoft.CodeAnalysis;',
  'using Microsoft.CodeAnalysis.CSharp;',
  'var tree = CSharpSyntaxTree.ParseText(File.ReadAllText("pack/CogToolBlockAdvancedScript.cs"));',
  'foreach (var d in tree.GetDiagnostics()) if (d.Severity == DiagnosticSeverity.Error) throw new Exception(d.ToString());',
  'Console.WriteLine("C# syntax OK (no Cognex references)");',
  'using var zip = ZipFile.Open("caliper.zip", ZipArchiveMode.Create);',
  'foreach (var path in Directory.GetFiles("pack","*",SearchOption.AllDirectories).Order(StringComparer.Ordinal)) {',
  '  var e = zip.CreateEntry(Path.GetRelativePath("pack", path).Replace(Path.DirectorySeparatorChar, \'/\'));',
  '  e.LastWriteTime = new DateTimeOffset(2026,1,1,0,0,0,TimeSpan.Zero);',
  '  using var output = e.Open(); using var source = File.OpenRead(path); source.CopyTo(output);',
  '}',
].join('\n'));
for (const dir of ['check','pack/Receipt']) {
  execFileSync('dotnet',['run','--project', dir],{ cwd: root, stdio:'inherit' });
}
copyFileSync(join(root,'caliper.zip'),'public/visionpro/native-caliper.zip');
