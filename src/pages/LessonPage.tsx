import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Clock, Crosshair } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CodeViewer } from '../components/CodeViewer';
import { CaliperReplay } from '../components/CaliperReplay';
import { PmAlignPractice } from '../components/PmAlignPractice';
import { FixturePractice } from '../components/FixturePractice';
import { FixtureGuide } from '../components/FixtureGuide';
import { FirstScript } from '../components/FirstScript';
import { InspectionStation } from '../components/InspectionStation';
import { MathBlock } from '../components/MathBlock';
import { PickWorkbench } from '../components/PickWorkbench';
import { DualMarkPractice } from '../components/DualMarkPractice';
import { RotationPractice } from '../components/RotationPractice';
import { NinePointPractice } from '../components/NinePointPractice';
import { EyeInHandPractice } from '../components/EyeInHandPractice';
import { BondAlignmentPractice } from '../components/BondAlignmentPractice';
import { InspectionCycle } from '../components/InspectionCycle';
import { HeightMapPractice } from '../components/HeightMapPractice';
import { PlanePractice } from '../components/PlanePractice';
import { TechText } from '../components/Format';
import { Quiz } from '../components/Quiz';
import { SourceList } from '../components/SourceList';
import { StepDiagram } from '../components/StepDiagram';
import { isPublished, lessonById, lessonOverview, publishedIds, type PublishedId } from '../content/catalog';
import { training } from '../content/training';
import { isCase } from '../content/cases';
import { lessons } from '../content/lessons';
import { guideUrl, isGuideId, quickStarts, type ScriptId } from '../content/quick-start';
import { completeLesson, useProgress, visitLesson } from '../domain/progress-store';
import { Unavailable } from './Directory';

const chapters = [
  { id: 'goal', label: '学习目标' }, { id: 'principle', label: '原理与示意' },
  { id: 'setup', label: 'QuickBuild 配置' }, { id: 'code', label: 'C# 代码案例' },
  { id: 'pitfalls', label: '常见错误' }, { id: 'exercise', label: '实战练习' },
  { id: 'quiz', label: '课后测试' }, { id: 'lesson-sources', label: '官方引用' },
];

function Lesson({ id }: { id: PublishedId }) {
  const info = lessonById.get(id);
  const lesson = lessons[id];
  const overview = lessonOverview[id];
  const next = publishedIds[publishedIds.indexOf(id) + 1];
  const { progress } = useProgress();
  const { search, key } = useLocation();
  const query = new URLSearchParams(search);
  const showBench = query.get('bench') === '1';
  const step = query.get('step');
  const section = query.get('section');
  const guideOnly = id === '06' && isGuideId(step);
  const scriptOnly = id === '02' && section === 'first-script';
  let target = chapters.some((chapter) => chapter.id === section) ? section : null;
  if (scriptOnly) target = section;
  if (showBench || (id === '06' && query.has('bench'))) target = 'exercise';
  if (guideOnly) target = 'guide';
  const [question, linkToVm] = quickStarts[id];
  const relatedScripts: Partial<Record<PublishedId, ScriptId>> = {
    '01': 'clear', '02': 'clear', '03': 'contrast', '04': 'clear', '05': 'score', '06': 'bind', '07': 'contrast',
  };
  const drill = relatedScripts[id];
  const completed = Boolean(progress.lessons[id]?.completedAt);

  useEffect(() => { visitLesson(id); }, [id]);
  useEffect(() => {
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      const block = document.getElementById(target);
      block?.focus({ preventScroll: true });
      block?.scrollIntoView({ block: 'start' });
    });
    return () => { cancelAnimationFrame(frame); };
  }, [id, target, key, search]);

  return (
    <div className="page lesson-page">
      <header className="lesson-heading quick-heading">
        <Link className="text-link" to="/curriculum"><ArrowLeft size={16} /> 课程目录</Link>
        <div className="lesson-meta"><span className="label-pill">第 {id} 课</span><span><Clock size={15} /> 完整课程约 {overview.minutes} 分钟</span></div>
        <h1>{info?.title}</h1>
        {id !== '06' && !scriptOnly && <p className="lesson-question">{question}</p>}
        <p className="vm-bridge">{scriptOnly ? '像在 VM 里用条件分支一样，让脚本判断这一帧能否通过分数检查。' : linkToVm}</p>
        {id !== '06' && !scriptOnly && <nav className="quick-jumps" aria-label="快速学习">
          {id === '02' ? <Link className="button button-small button-primary" to="?section=first-script">试写第一个脚本</Link>
            : <Link className="button button-small button-primary" to="?section=exercise">{lesson.exercise.simulator ? '先做实验' : '先看任务'}</Link>}
          {['02', '03', '04'].includes(id) && <Link className="button button-small" to="/lab/caliper">原生卡尺脚本</Link>}
          {isCase(id) && <Link className="button button-small" to={'/cases/' + id}>2D 排故跟练</Link>}
          <Link className="button button-small" to="?section=setup">跟着配置</Link>
          <Link className="button button-small" to="?section=code">读 C#</Link>
          {drill && <Link className="button button-small" to={guideUrl(drill)}>练一行 C#</Link>}
          <Link className="button button-small" to="?section=quiz">自测</Link>
        </nav>}
      </header>
      {id === '02' && <FirstScript />}
      {scriptOnly && <Link className="text-link" to="?section=goal">继续第 02 课，学习获取工具对象 <ArrowRight size={14} /></Link>}
      {id === '06' && <>
        <FixtureGuide step={isGuideId(step) ? step : 'observe'} />
        <nav className="quick-jumps full-lesson" aria-label="完整课程">
          {guideOnly ? <Link className="text-link" to="?section=goal">展开完整课程 <ArrowRight size={14} /></Link> : <strong>完整课程</strong>}
          <Link className="text-link" to="?section=setup">QuickBuild 配置</Link>
          <Link className="text-link" to="?section=code">C# 逐行讲解</Link>
          <Link className="text-link" to="/cases/06">2D 排故跟练</Link>
          <Link className="text-link" to="?section=exercise">自由练习</Link>
          <Link className="text-link" to="?section=quiz">自测</Link>
        </nav>
      </>}
      {!guideOnly && !scriptOnly && <div className="lesson-layout">
        <article className="lesson-content">
          <section id="goal" className="lesson-section" tabIndex={-1}>
            <h2>学习目标</h2>
            <ul className="goal-list">{lesson.objectives.map((item) => (
              <li key={item}><Check size={17} aria-hidden="true" /><span>{item}</span></li>
            ))}</ul>
          </section>
          <section id="principle" className="lesson-section" tabIndex={-1}>
            <h2>原理与示意</h2>
            {lesson.principle.map(({ title, text }) => (
              <div className="explainer" key={title}><h3>{title}</h3><p><TechText text={text} /></p></div>
            ))}
            {lesson.formula && <MathBlock expression={lesson.formula} />}
            <StepDiagram title={lesson.diagram.title} steps={lesson.diagram.steps} />
          </section>
          <section id="setup" className="lesson-section" tabIndex={-1}>
            <h2>QuickBuild 配置</h2>
            <ol className="process-list">{lesson.setup.map(({ title, text }) => (
              <li key={title}><div><h3>{title}</h3><p><TechText text={text} /></p></div></li>
            ))}</ol>
          </section>
          <section id="code" className="lesson-section" tabIndex={-1}>
            <h2>C# 代码案例</h2>
            <div className="quick-jumps">{Object.entries(training).filter(([, task]) => task.lesson === id).map(([key, task]) =>
              <Link key={key} className="text-link" to={'/scripts/' + key}>{key} · {task.name}</Link>)}</div>
            {drill && <Link className="text-link code-drill" to={guideUrl(drill)}>动手改一行，看看结果 <ArrowRight size={14} /></Link>}
            <div className="lesson-code-stack">
              <CodeViewer example={lesson.snippet} />
              {lesson.extraSnippets?.map((snippet) => <CodeViewer key={snippet.title} example={snippet} />)}
            </div>
          </section>
          <section id="pitfalls" className="lesson-section" tabIndex={-1}>
            <h2>常见错误</h2>
            <dl className="pitfall-list">{lesson.pitfalls.map(({ title, text }) => (
              <div key={title}><dt>{title}</dt><dd><TechText text={text} /></dd></div>
            ))}</dl>
          </section>
          <section id="exercise" className="lesson-section" tabIndex={-1}>
            <h2>实战练习</h2>
            <div className="notice exercise"><ClipboardCheck size={20} /><div>
              <p>{lesson.exercise.task}</p>
              <ul>{lesson.exercise.checks.map((item) => <li key={item}>{item}</li>)}</ul>
            </div></div>
            {lesson.exercise.simulator === 'caliper-replay' && <CaliperReplay />}
            {lesson.exercise.simulator === 'pmalign-practice' && <PmAlignPractice />}
            {lesson.exercise.simulator === 'fixture-practice' && (
              <>
                <nav className="inspection-switch" aria-label="Fixture 练习模式">
                  <Link className={'button button-small' + (showBench ? '' : ' active')}
                    aria-current={showBench ? undefined : 'true'} to="/lessons/06?bench=0">自由 ROI 示教</Link>
                  <Link className={'button button-small' + (showBench ? ' active' : '')}
                    aria-current={showBench ? 'true' : undefined} to="/lessons/06?bench=1">同帧排故</Link>
                </nav>
                {showBench ? <InspectionStation mode="fixture" /> : <FixturePractice />}
              </>
            )}
            {lesson.exercise.simulator === 'inspection-station' && <InspectionStation mode="caliper" />}
            {lesson.exercise.simulator === 'calibration-station' && <InspectionStation mode="calibration" />}
            {lesson.exercise.simulator === 'single-pick' && <PickWorkbench embedded />}
            {lesson.exercise.simulator === 'dual-mark' && <DualMarkPractice />}
            {lesson.exercise.simulator === 'rotation-compensation' && <RotationPractice />}
            {lesson.exercise.simulator === 'nine-point-calibration' && <NinePointPractice />}
            {lesson.exercise.simulator === 'eye-in-hand' && <EyeInHandPractice />}
            {lesson.exercise.simulator === 'bond-alignment' && <BondAlignmentPractice />}
            {lesson.exercise.simulator === 'inspection-cycle' && <InspectionCycle />}
            {lesson.exercise.simulator === 'height-map' && <HeightMapPractice />}
            {lesson.exercise.simulator === 'reference-plane' && <PlanePractice />}
          </section>
          <section id="quiz" className="lesson-section" tabIndex={-1}><h2>课后测试</h2><Quiz id={id} questions={lesson.quiz} /></section>
          <section id="lesson-sources" className="lesson-section" tabIndex={-1}><h2>官方引用</h2><SourceList ids={lesson.sources} /></section>
          <div className="lesson-end">
            <button type="button" className="button button-primary" disabled={completed} onClick={() => completeLesson(id)}>
              <Check size={16} /> {completed ? '已标记完成' : '标记已学完'}
            </button>
            {next ? <Link className="button" to={'/lessons/' + next}>下一课 <ArrowRight size={16} /></Link>
              : <Link className="button" to="/lab/single-pick"><Crosshair size={16} /> 单点抓取实验</Link>}
          </div>
        </article>
        <aside className="chapter-nav" aria-label="本课目录">
          <strong>本课目录</strong>
          {id === '02' && <button type="button" onClick={() => document.getElementById('first-script')?.scrollIntoView()}>第一个脚本</button>}
          {id === '06' && <button type="button" onClick={() => document.getElementById('guide')?.scrollIntoView()}>回到跟练</button>}
          {chapters.map(({ id, label }) => (
            <button type="button" key={id} onClick={() => {
              const target = document.getElementById(id);
              target?.focus({ preventScroll: true });
              target?.scrollIntoView({ block: 'start' });
            }}>{label}</button>
          ))}
        </aside>
      </div>}
    </div>
  );
}

export default function LessonPage() {
  const { id = '' } = useParams();
  if (isPublished(id)) return <Lesson key={id} id={id} />;
  const planned = lessonById.get(id);
  return <Unavailable id={planned?.id} title={planned?.title} />;
}
