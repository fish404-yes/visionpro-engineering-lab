import { useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { sources } from '../content/sources';
import { recordGuideCheck } from '../domain/progress-store';

const connections = [
  {
    pin: 'Fixture · 位姿输入', name: 'UnfixturedFromFixturedTransform',
    options: ['match.Score', 'match.GetPose()', '上一帧的 GetPose()'],
    answer: 'match.GetPose()', hint: '分数只说有多像。需要本帧候选给出完整的位置和方向。',
  },
  {
    pin: 'Caliper · 检测图', name: 'InputImage',
    options: ['Fixture.OutputImage', '训练图', '上一帧的输出图'],
    answer: 'Fixture.OutputImage', hint: '把本次建立产品空间后输出的图送给卡尺。训练图和旧图都不行。',
  },
  {
    pin: 'Caliper · 区域空间', name: 'Region.SelectedSpaceName',
    options: ['#（像素）', '@（根空间）', '本次 Product 的完整空间名'],
    answer: '本次 Product 的完整空间名', hint: '找工件上的同一个孔，区域坐标要跟着工件解释。',
  },
];

export function FixtureSetup() {
  const [values, setValues] = useState(() => connections.map(() => ''));
  const [checked, setChecked] = useState(false);
  const correct = connections.map((pin, i) => values[i] === pin.answer);
  const passed = correct.every(Boolean);

  return (
    <div className="guide-pair guide-wiring">
      <div>
        <h3>从 VM 的位置修正走到 Fixture</h3>
        <p className="guide-small">QuickBuild 操作示意 · 原生 VP 9.20</p>
        <ol className="wiring-path">
          <li><b>PMAlign · 找到工件</b>
            <p>用第一张图训练，模板原点取 (255, 146)。运行第二张图，搜索角度覆盖 +30°。确认本帧匹配有效。</p>
          </li>
          <li><b>Fixture · 建产品坐标</b>
            <p>同一帧、同一所选空间的图也送入 Fixture。打开 Settings，设定下列两项。</p>
            <div className="wiring-settings">
              <span>FixturedSpaceName</span><strong>Product</strong>
              <span>Space to Output</span><strong>Fixtured Space</strong>
            </div>
          </li>
          <li><b>Caliper · 检查孔边</b>
            <p>在输出图的产品空间中示教区域。中心仍用 (32, 14)，圈孔用 34 × 24，扫右边缘时换成 22 × 4 的窄窗口。</p>
          </li>
        </ol>
        <div className="guide-actions guide-sources">
          <a className="text-link" href={import.meta.env.BASE_URL + 'visionpro/fixture-caliper-samples.zip'} download>
            <Download size={14} /> 三张 BMP 与接线说明
          </a>
          <a className="text-link" href={sources.fixtureEdit.url} target="_blank" rel="noreferrer">
            对照官方界面 <ExternalLink size={13} />
          </a>
        </div>
      </div>
      <div>
        <h3>给这三个位置选数据</h3>
        <p className="guide-small">match 代表本帧已验收的 PMAlign 候选。本例只做平移和旋转，比例固定为 1。</p>
        {connections.map(({ pin, name, options, hint }, index) => (
          <label className="guide-pin" key={name}>
            <span>{pin}</span>
            <code>{name}</code>
            <select value={values[index]} aria-label={pin} onChange={(event) => {
              setChecked(false);
              setValues(values.map((value, i) => i === index ? event.target.value : value));
            }}>
              <option value="">选择来源</option>
              {options.map((label) => <option key={label}>{label}</option>)}
            </select>
            {checked && !correct[index] && <small>{hint}</small>}
          </label>
        ))}
        <button type="button" className="button button-primary button-small" onClick={() => {
          setChecked(true);
          if (passed) recordGuideCheck('wire');
        }}>检查接线</button>
        {checked && <p aria-live="polite" className={'guide-message ' + (passed ? 'ok' : 'warn')}>
          {passed ? '三处都接对了。换到第三张无工件图时，要停掉本轮卡尺并清空结果。' :
            '已接对 ' + correct.filter(Boolean).length + ' / 3 处。按提示再试一次。'}
        </p>}
        <details className="guide-detail">
          <summary>接好以后，去哪里看结果？</summary>
          <p>在 Fixture 显示区选 LastRun.OutputImage，确认输出图所选的是本轮 Product。将第二张图与示教图对照，孔心像素位置应改变，局部中心仍为 (32, 14)。</p>
          <p>本题接完整位姿，不再单独接 X、Y 和旋转分量。标定测量需另行检查匹配比例。二次封装软件的入口以实际版本为准。</p>
        </details>
      </div>
    </div>
  );
}
