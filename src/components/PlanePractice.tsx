import { useState } from 'react';
import { cells, cellShape } from '../domain/height-map';
import {
  initialPlaneSettings, inspectPlane, planeLimits, planeZ, samplingPatterns,
  type PlaneReport, type PlaneSettings,
} from '../domain/reference-plane';
import '../styles/inspection-station.css';
import '../styles/plane-practice.css';

function mm(value: number | null) {
  if (value === null) return '—';
  return (Math.abs(value) < 0.0005 ? 0 : value).toFixed(3) + ' mm';
}

function SamplingMap({ report, spike }: { report: PlaneReport; spike: boolean }) {
  const { sites, used, checks, probe } = report;
  const { halfWidth, halfHeight, radius, beadInset, beadHalfWidth } = cellShape;
  const scale = 20;
  const left = -halfWidth * scale, top = -halfHeight * scale;
  const inset = beadInset * scale;
  return (
    <figure className="inspection-pane">
      <figcaption>基材取样位置<code>XY · mm</code></figcaption>
      <svg viewBox="0 0 340 210" className="plane-chart" role="img" aria-label="电芯胶路、拟合样点和独立复核点俯视图">
        <g transform="translate(170 102)">
          <rect x={left} y={top} width={-left * 2} height={-top * 2} rx={radius * scale}
            fill="#254765" stroke="#50738f" />
          <rect x={left + inset} y={top + inset} width={-2 * (left + inset)} height={-2 * (top + inset)}
            rx={(radius - beadInset) * scale} fill="none" stroke="#3bc9b5" strokeWidth={2 * beadHalfWidth * scale} />
          <path d="M-100 0H100 M0 -83V83" className="plane-grid-line" />
          <line x1={probe.x * scale} x2={probe.x * scale} y1="-94" y2="94" stroke="#ffdf85" strokeDasharray="4 3" />
          {sites.map((site) => (
            <g key={site.u + '-' + site.v} transform={'translate(' + site.x * scale + ' ' + site.y * scale + ')'}>
              {used.some((point) => point === site) ? (
                <circle r="4.3" fill={spike && site.center ? '#ff906d' : '#f3f8ff'} stroke="#102337" strokeWidth="1.5" />
              ) : <path d="M-4 -4L4 4 M4 -4L-4 4" stroke="#ffb596" strokeWidth="2.5" />}
            </g>
          ))}
          {checks.map((check) => (
            <rect key={check.u + '-' + check.v} x="-3.4" y="-3.4" width="6.8" height="6.8" fill="#182e40"
              stroke="#febf63" strokeWidth="1.7" transform={'translate(' + check.x * scale + ' ' + check.y * scale + ') rotate(45)'} />
          ))}
          <circle cx={probe.x * scale} cy={probe.y * scale} r="8.5" fill="none" stroke="#142d42" strokeWidth="4" />
          <circle cx={probe.x * scale} cy={probe.y * scale} r="8.5" fill="none" stroke="#ffdf85" strokeWidth="2" />
        </g>
        <path d="M14 164H45l-5 -4m5 4l-5 4 M14 164V194l-4 -5m4 5l4 -5" fill="none" stroke="#96aeca" />
        <text x="46" y="159">X</text><text x="23" y="199">Y</text>
      </svg>
      <p className="inspection-caption">圆点参与拟合，菱形用于复核。虚线标出剖面，黄圈是胶顶测点，叉号表示跳过。</p>
    </figure>
  );
}

function Profile({ report }: { report: PlaneReport }) {
  const { profile, probe, fit, baseZ, height } = report;
  const plotX = (y: number) => 185 + 34 * y;
  const plotY = (z: number) => 20 + (1.4 - z) * 65;
  const path = profile.map(({ y, z }, i) => {
    if (z === null) return '';
    const command = i === 0 || profile[i - 1].z === null ? 'M' : 'L';
    return command + plotX(y) + ' ' + plotY(z);
  }).join(' ');
  return (
    <figure className="inspection-pane">
      <figcaption>沿 Y 的高度剖面<code>X = {mm(probe.x)}</code></figcaption>
      <svg viewBox="0 0 340 210" className="plane-chart" role="img" aria-label="胶顶高度与拟合基准的 YZ 剖面">
        <text x="10" y="17">Z / mm</text>
        {[-1, -0.5, 0, 0.5, 1].map((tick) => (
          <g key={tick}>
            <line x1="45" x2="325" y1={plotY(tick)} y2={plotY(tick)} className="plane-grid-line" />
            <text x="39" y={plotY(tick) + 4} textAnchor="end">{tick.toFixed(1)}</text>
          </g>
        ))}
        {[-3.6, 0, 3.6].map((tick) => (
          <text key={tick} x={plotX(tick)} y="193" textAnchor="middle">{tick}</text>
        ))}
        <text x="260" y="207" textAnchor="end">Y / mm</text>
        <path d={path} className="plane-profile" />
        {fit && <line x1={plotX(-3.9)} x2={plotX(3.9)}
          y1={plotY(planeZ(fit, { x: probe.x, y: -3.9 }))} y2={plotY(planeZ(fit, { x: probe.x, y: 3.9 }))}
          className="plane-baseline" />}
        {probe.z !== null && <circle cx={plotX(probe.y)} cy={plotY(probe.z)} r="4" fill="#ffdf85" />}
        {height && baseZ !== null && probe.z !== null && <path
          d={'M' + plotX(probe.y) + ' ' + plotY(probe.z) + ' V' + plotY(baseZ) + ' h6'}
          stroke="#ffdf85" fill="none" strokeWidth="2.3" />}
      </svg>
      <p className="inspection-caption">青线为扫描高度，橙色虚线为候选基准。黄线显示通过复核的 ΔZ，缺测处留空。</p>
    </figure>
  );
}

function PlaneReadings({ report }: { report: PlaneReport }) {
  const { sites, used, fit, spanX, spanY, checkError, probe, baseZ, height, reason } = report;
  return (
    <section aria-label="本轮基准与高度" aria-live="polite" className="plane-readings">
      <div className={'inspection-decision ' + (reason ? 'blocked' : 'ready')}>
        {reason || '基准与测点均有效'}{!height && ' · 暂停输出相对高度'}
      </div>
      <div className="inspection-grid plane-pair">
        <div className="inspection-pane">
          <h4>拟合诊断</h4>
          <dl>
            <div><dt>参与 / 候选</dt><dd>{used.length} / {sites.length} 点</dd></div>
            <div><dt>跨度 X × Y</dt><dd>{spanX.toFixed(1)} × {spanY.toFixed(1)} mm</dd></div>
            <div><dt>斜率 a / b</dt><dd>{fit ? Number(fit.a.toFixed(4)) + ' / ' + Number(fit.b.toFixed(4)) : '—'}</dd></div>
            <div><dt>截距 c</dt><dd>{mm(fit?.c ?? null)}</dd></div>
            <div><dt>拟合 RMS</dt><dd>{mm(fit?.rms ?? null)}</dd></div>
            <div><dt>最大复核误差</dt><dd>{mm(checkError)}</dd></div>
          </dl>
        </div>
        <div className="inspection-pane">
          <h4>当前胶顶测点</h4>
          <dl>
            <div><dt>像素 (u, v)</dt><dd>({probe.u}, {probe.v})</dd></div>
            <div><dt>局部 X / Y</dt><dd>{probe.x.toFixed(1)} / {probe.y.toFixed(1)} mm</dd></div>
            <div><dt>胶顶 Z</dt><dd>{mm(probe.z)}</dd></div>
            <div><dt>同位置基准 Z</dt><dd>{mm(baseZ)}</dd></div>
            <div><dt>沿 Z 高度差</dt><dd>{mm(height?.deltaZ ?? null)}</dd></div>
            <div><dt>法向距离</dt><dd>{mm(height?.normal ?? null)}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}

export function PlanePractice() {
  const [settings, setSettings] = useState(initialPlaneSettings);
  const report = inspectPlane(settings);
  function update(change: Partial<PlaneSettings>) {
    setSettings((previous) => ({ ...previous, ...change }));
  }
  return (
    <section className="inspection-station plane-practice" aria-label="四电芯基准面拟合工位">
      <header className="inspection-header">
        <h3>逐颗拟合基材平面</h3>
        <p>浏览器模拟 · 沿用第 16 课的四电芯高度图，绕各自中心叠加倾斜。局部 X、Y 以电芯中心为零，Z 保留扫描方向。</p>
      </header>
      <div className="inspection-controls">
        <div className="inspection-samples">
          {cells.map((cell) => (
            <button key={cell.id} type="button" className="button button-small" aria-pressed={settings.cell.id === cell.id}
              onClick={() => update({ cell })}>{cell.id} 号</button>
          ))}
        </div>
        <label className="inspection-select">拟合取样范围
          <select value={settings.pattern} onChange={(event) => update({ pattern: event.target.value as PlaneSettings['pattern'] })}>
            {Object.entries(samplingPatterns).map(([id, pattern]) => <option key={id} value={id}>{pattern.label}</option>)}
          </select>
        </label>
        <button type="button" className="button button-small" onClick={() => setSettings(initialPlaneSettings)}>重置实验</button>
      </div>
      <div className="plane-sliders">
        <label>沿 X 倾斜 <strong>{settings.slopeX}%</strong>
          <input type="range" aria-label="沿 X 倾斜" min="-12" max="12" value={settings.slopeX}
            onChange={(event) => update({ slopeX: event.target.valueAsNumber })} />
        </label>
        <label>沿 Y 倾斜 <strong>{settings.slopeY}%</strong>
          <input type="range" aria-label="沿 Y 倾斜" min="-12" max="12" value={settings.slopeY}
            onChange={(event) => update({ slopeY: event.target.valueAsNumber })} />
        </label>
        <label>剖面列偏移 <strong>{settings.probeColumn} 列</strong>
          <input type="range" aria-label="剖面列偏移" min="-15" max="15" value={settings.probeColumn}
            onChange={(event) => update({ probeColumn: event.target.valueAsNumber })} />
        </label>
      </div>
      <div className="plane-faults">
        <label><input type="checkbox" checked={settings.spike} onChange={(event) => update({ spike: event.target.checked })} /> 中心毛刺 +0.250 mm</label>
        <label><input type="checkbox" checked={settings.excludeCenter} onChange={(event) => update({ excludeCenter: event.target.checked })} /> 排除中心点</label>
      </div>
      <div className="inspection-grid plane-pair">
        <SamplingMap report={report} spike={settings.spike} />
        <Profile report={report} />
      </div>
      <PlaneReadings report={report} />
      <p className="inspection-caption plane-limits">练习门限为至少 {planeLimits.count} 点，X 跨度 ≥ {planeLimits.spanX} mm，Y 跨度 ≥ {planeLimits.spanY} mm，Z 残差 RMS ≤ {mm(planeLimits.rms)}，4 个复核点的最大绝对误差 ≤ {mm(planeLimits.checkError)}。</p>
    </section>
  );
}
