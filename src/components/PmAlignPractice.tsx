import { useCaseReport } from './case-report';
import { ArrowRight, Crosshair, ScanLine } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { captureStationFrame } from '../domain/inspection-store';
import {
  defaultSearch, evaluateMatch, matchScenes, type MatchScene, minimumScoreGap, type OutputSpace,
  type PatternOrigin, patternOrigins, readPracticePose, toolScoreFloor, type Training, type TrainRegion,
  trainPattern, trainRegions,
} from '../domain/pmalign-practice';
import { SearchFrame, TrainingFrame } from './PmAlignFrames';

const statusText = {
  untrained: ['等待训练', '选好训练区域后，点「训练模板」。'],
  'no-features': ['训练失败', '空白区域缺少可用于训练的特征，请重新选择区域。'],
  'no-candidate': ['搜索区域内无候选', '检查目标是否进入窗口，并给运行图中的工件留下足够覆盖余量。'],
  'low-score': ['分数低于业务门槛', '搜索已返回候选。请结合实际样本及误检风险评估验收门槛。'],
  ambiguous: ['候选分数过近', '缩小搜索区域，或在现场选择更有辨识度的训练特征。'],
  accepted: ['已取得位姿', '下方位置对应运行图上的模板原点。'],
} as const;

const trainingText: Record<Training, string> = {
  untrained: '待训练', 'no-features': '训练失败 · 无有效特征', full: '已训练 · 完整特征', edge: '已训练 · 长边特征',
};

function Slider({ label, min, max, step, value, shown, onChange }: {
  label: string; min: number; max: number; step: number; value: number; shown: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="pma-field pma-slider">
      <span>{label} <strong>{shown}</strong></span>
      <input type="range" aria-label={label} aria-valuetext={shown} min={min} max={max} step={step}
        value={value} onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  );
}

export function PmAlignPractice() {
  const navigate = useNavigate();
  const [region, setRegion] = useState<TrainRegion>('full');
  const [origin, setOrigin] = useState<PatternOrigin>('center');
  const [training, setTraining] = useState<Training>('untrained');
  const [scene, setScene] = useState<MatchScene>('normal');
  const [centerX, setCenterX] = useState(defaultSearch.centerX);
  const [width, setWidth] = useState(defaultSearch.width);
  const [minScore, setMinScore] = useState(0.75);
  const [space, setSpace] = useState<OutputSpace>('pixel');
  const match = evaluateMatch({ training, scene, centerX, width, minScore });
  const pose = match.accepted ? readPracticePose(match.accepted, origin, space) : null;
  const [headline, detail] = statusText[match.status];
  const standard = training === 'full' && origin === 'center' && space === 'pixel';
  const guided = useCaseReport([
    standard && scene === 'normal' && !!pose,
    standard && scene === 'similar' && match.status === 'ambiguous',
    standard && scene === 'similar' && width === 120 && match.accepted?.score === 0.94 && match.candidates.length === 1,
  ], headline + ' · 候选 ' + match.candidates.length, () => {
    if (pose && match.accepted) captureStationFrame({ kind: 'lesson05', scene, origin, space, accepted: { ...pose, score: match.accepted.score } });
  });

  return (
    <section className="pmalign-practice" aria-labelledby="pmalign-practice-title">
      <header className="pma-intro">
        <h3 id="pmalign-practice-title">PMAlign 模板匹配练习</h3>
        <p>浏览器模拟 · 使用示例分数和二维刚体变换。搜索框按工件参考中心判定是否入域。</p>
      </header>
      <div className="pma-workspace">
        <section className="pma-pane" aria-labelledby="pma-training-heading">
          <header className="pma-pane-head">
            <h4 id="pma-training-heading"><ScanLine size={17} aria-hidden="true" /> 训练图</h4>
            <code>TrainImage</code>
          </header>
          <TrainingFrame region={region} origin={origin} />
          <div className="pma-controls">
            <div className="pma-fields">
              <label className="pma-field"><span id="pma-train-region-label">训练区域</span>
                <select aria-labelledby="pma-train-region-label" value={region} onChange={(event) => {
                  setRegion(event.currentTarget.value as TrainRegion);
                  setTraining('untrained');
                }}>
                  {Object.entries(trainRegions).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                </select>
              </label>
              <label className="pma-field"><span id="pma-origin-label">模板原点</span>
                <select aria-labelledby="pma-origin-label" value={origin} onChange={(event) => setOrigin(event.currentTarget.value as PatternOrigin)}>
                  {Object.entries(patternOrigins).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                </select>
              </label>
            </div>
            <div className="pma-train-actions">
              <button type="button" className="button button-primary button-small" onClick={() => setTraining(trainPattern(region))}>训练模板</button>
              <span aria-live="polite">{trainingText[training]}</span>
            </div>
          </div>
        </section>
        <section className="pma-pane" aria-labelledby="pma-search-heading">
          <header className="pma-pane-head">
            <h4 id="pma-search-heading"><Crosshair size={17} aria-hidden="true" /> 运行图</h4>
            <code>InputImage</code>
          </header>
          <SearchFrame scene={scene} origin={origin} match={match} />
          <div className="pma-controls">
            <label className="pma-field"><span id="pma-scene-label">工件场景</span>
              <select aria-labelledby="pma-scene-label" value={scene} onChange={(event) => setScene(event.currentTarget.value as MatchScene)}>
                {Object.entries(matchScenes).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
              </select>
            </label>
            <div className="pma-fields">
              <Slider label="搜索中心 X" min={80} max={440} step={10} value={centerX} shown={centerX + ' px'} onChange={setCenterX} />
              <Slider label="搜索框宽度" min={120} max={520} step={10} value={width} shown={width + ' px'} onChange={setWidth} />
            </div>
          </div>
        </section>
      </div>

      <section className="pma-review" aria-labelledby="pma-review-heading">
        <div className="pma-review-head">
          <h4 id="pma-review-heading">候选分数与位姿</h4>
          <label className="pma-field pma-space"><span id="pma-space-label">输出空间</span>
            <select aria-labelledby="pma-space-label" value={space} onChange={(event) => setSpace(event.currentTarget.value as OutputSpace)}>
              <option value="pixel">像素空间 · px</option>
              <option value="metric">示例标定空间 · mm</option>
            </select>
          </label>
        </div>
        <div className="pma-review-body">
          <div className="pma-scores">
            <Slider label="业务分数门槛" min={0.55} max={0.99} step={0.01} value={minScore} shown={minScore.toFixed(2)} onChange={setMinScore} />
            <p className="pma-score-rule">模拟工具门槛 {toolScoreFloor.toFixed(2)} · 候选最小分差 {minimumScoreGap.toFixed(2)}</p>
            {match.candidates.length ? (
              <ul className="pma-candidates" aria-label="返回的匹配候选">
                {match.candidates.map((candidate) => (
                  <li key={candidate.name}><span>{candidate.name}</span><strong>{candidate.score.toFixed(2)}</strong></li>
                ))}
              </ul>
            ) : <p className="pma-no-candidates">暂无候选</p>}
            {match.gap !== null && <p className="pma-score-rule">前两名分差 {match.gap.toFixed(2)}</p>}
          </div>

          <div className="pma-result">
            <div className={'pma-decision ' + (pose ? 'accepted' : 'pending')} aria-live="polite">
              <strong>{headline}</strong><p>{detail}</p>
            </div>
            <dl className="pma-values">
              <div><dt>位置 X, Y</dt><dd>{pose ? `${pose.x.toFixed(2)}, ${pose.y.toFixed(2)} ${space === 'pixel' ? 'px' : 'mm'}` : '—'}</dd></div>
              <div><dt>Rotation</dt><dd>{pose ? pose.radians.toFixed(4) + ' rad' : '—'}</dd></div>
              <div><dt>显示角度</dt><dd>{pose ? pose.degrees.toFixed(1) + '°' : '—'}</dd></div>
            </dl>
            {space === 'metric' && <p className="pma-space-note">示例以图像中心为零点，比例 0.2 mm/px，X 向右、Y 向下。</p>}
            {!guided && <button className="button button-primary button-small" type="button" disabled={!pose} onClick={() => {
              if (!pose || !match.accepted) return;
              captureStationFrame({ kind: 'lesson05', scene, origin, space, accepted: { ...pose, score: match.accepted.score } });
              navigate('/lessons/06?bench=1');
            }}>带本帧进入第 06 课 <ArrowRight size={15} /></button>}
          </div>
        </div>
      </section>
    </section>
  );
}
