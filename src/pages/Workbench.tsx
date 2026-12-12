import { ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Code2, Crosshair, ListChecks, ScanLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Blueprint } from '../components/Blueprint';
import { GuideDrawing } from '../components/GuideDrawing';
import { guideIds, guideUrl, scriptIds } from '../content/quick-start';
import { evaluateFixture, fixturePresets } from '../domain/fixture-practice';
import { allLessons, lessonById, lessonOverview, publishedIds } from '../content/catalog';
import { studyPlan } from '../domain/training-track';
import { exercises } from '../domain/pick';
import { useProgress } from '../domain/progress-store';
import '../styles/quick-start.css';

const preview = evaluateFixture(fixturePresets.moved.delta, true);
const shortPath = [
  ['05', '训练模板，找到工件', '?section=exercise'],
  ['06', '让检测框跟随工件', '?step=observe'],
  ['07', '用卡尺找到孔边', '?bench=1'],
  ['02', '写第一个 ToolBlock 脚本', '?section=first-script'],
  ['03', '读端子，改卡尺参数', '?section=code'],
  ['04', '检查本帧结果，处理漏检', '?section=exercise'],
];

export function Workbench() {
  const { progress } = useProgress();
  const practice = studyPlan(progress.trainingChecks, progress.trainingMistakes);
  const completed = publishedIds.filter((id) => progress.lessons[id]?.completedAt);
  const mastered = publishedIds.filter((id) => {
    const quiz = progress.lessons[id]?.quiz;
    return quiz && quiz.correct === quiz.total;
  });
  const review = publishedIds.filter((id) => {
    const quiz = progress.lessons[id]?.quiz;
    return quiz && quiz.correct < quiz.total;
  });
  const last = progress.lastLesson?.id;
  const next = last && !completed.includes(last) ? last : publishedIds.find((id) => !completed.includes(id)) ?? last ?? '01';
  const lesson = lessonOverview[next];
  const checked = progress.guideChecks;
  const toPractice = guideIds.find((key) => !checked.includes(key));
  const firstScript = scriptIds.find((key) => !checked.includes(key)) ?? 'score';

  return (
    <div className="page workbench">
      <div className="workbench-intro">
        <div>
          <h1>学习工作台</h1>
          <p>从熟悉的 VM 操作出发，练习 VP 工具与 C# 脚本。</p>
        </div>
        <div className="workbench-progress">
          <span>已完成课程</span>
          <strong>{completed.length}<span> / {publishedIds.length}</span></strong>
          <progress aria-label="已发布课程完成量" value={completed.length} max={publishedIds.length} />
        </div>
      </div>
      {toPractice ? <section className="lesson-hero start-hero" aria-labelledby="start-title">
        <div className="hero-text">
          <span className="hero-kicker"><ScanLine size={16} /> VP 快速上手 <span /> 第 06 课跟练</span>
          <h2 id="start-title">让检测框跟着工件走</h2>
          <p>先看工件转动时孔心怎么变，再接好定位和卡尺工具。动手改几行 C#，让程序在漏检时停下来。</p>
          <div className="hero-actions">
            <Link className="button button-primary" to={guideUrl(toPractice)}>{checked.length ? '继续跟练' : '开始跟练'} <ArrowRight size={16} /></Link>
            <Link className="button" to={guideUrl(firstScript)}><Code2 size={16} /> 练 C#</Link>
          </div>
          <small>浏览器模拟 · 已通过 {checked.length}/{guideIds.length} 项</small>
        </div>
        <div className="hero-visual"><GuideDrawing preview pose={preview.pose} /></div>
      </section> : <section className="lesson-hero" aria-labelledby="continue-title">
        <div className="hero-text">
          <span className="hero-kicker"><BookOpen size={15} aria-hidden="true" /> 当前课程 <span /> 第 {next} 课</span>
          <h2 id="continue-title">{lessonById.get(next)?.title}</h2>
          <p>{lesson.summary}</p>
          <div className="hero-actions">
            <Link to={'/lessons/' + next} className="button button-primary">{last ? '继续学习' : '开始学习'} <ArrowRight size={17} /></Link>
            <span>约 {lesson.minutes} 分钟</span>
          </div>
        </div>
        <div className="hero-visual"><Blueprint lesson={next} /></div>
      </section>}
      <nav className="study-links" aria-label="工程训练">
        <Link to="/scripts"><Code2 size={18}/> C# 脚本训练室 <span>{practice.count}/16</span></Link>
        <Link to={practice.next ? '/scripts/' + practice.next : '/scripts'}>
          {practice.review.length ? '复练错题' : practice.next ? '今日练习' : '全部通过'} {practice.next} <ArrowRight size={14}/>
        </Link>
        <Link to="/lab/caliper">原生卡尺脚本 <span>{progress.trainingChecks.filter(k => k.startsWith('vp-')).length}/16</span></Link>
        <Link to="/assembly">流程搭建与排故 <ArrowRight size={14}/></Link>
      </nav>
      <div className="resume-row">
        {toPractice ? <Link to={'/lessons/' + next}>
          <BookOpen size={16} /><span>当前课程</span><strong>{next} · {lessonById.get(next)?.title}</strong>
          <b>{last ? '继续学习' : '开始学习'} <ArrowRight size={14} /></b>
        </Link> : <Link to={guideUrl('observe')}>
          <Check size={16} /><strong>VP 快速上手 · 已通过 {checked.length}/{guideIds.length} 项</strong>
          <b>再练一次 <ArrowRight size={14} /></b>
        </Link>}
      </div>

      <div className="workbench-grid study-paths">
        <section aria-labelledby="route-title">
          <div className="region-head">
            <div><h2 id="route-title">学习路线</h2><p>从工具和脚本到四电芯检测</p></div>
            <Link className="text-link" to="/curriculum">全部 {allLessons.length} 课 <ChevronRight size={16} /></Link>
          </div>
          <ul className="course-list">
            {publishedIds.map((id) => (
              <li key={id}>
                <Link to={'/lessons/' + id} className="course-row">
                  <span className={'course-order' + (id === next ? ' current' : '')}>{id}</span>
                  <div><strong>{lessonById.get(id)?.title}</strong><small>{lessonOverview[id].topics.join(' · ')}</small></div>
                  <span className={completed.includes(id) ? 'row-state done' : 'row-state'}>{completed.includes(id) ? <><Check size={14} /> 已完成</> : id === next ? '当前课程' : '可学习'}</span>
                  <ChevronRight className="row-arrow" size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="short-path-title">
          <div className="region-head"><div><h2 id="short-path-title">核心功能速练</h2><p>定位 → 跟随 → 测量 → 脚本</p></div></div>
          <Link className="text-link" to="/cases">2D 案例跟练 · 已通过 {progress.caseChecks.length}/44 项 <ArrowRight size={15} /></Link>
          <nav className="short-path" aria-label="核心功能速练">
            {shortPath.map(([id, title, query]) => <Link key={id} to={'/lessons/' + id + query}>
              <span>{id}</span>{title}<ChevronRight size={15} />
            </Link>)}
          </nav>
        </section>
        <section aria-labelledby="practice-title">
          <div className="region-head"><div><h2 id="practice-title">实战实验</h2><p>工位运动前的坐标与校验</p></div></div>
          <Link className="practice-card" to="/lab/single-pick">
            <div className="practice-visual">
              <svg viewBox="0 0 290 89" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <path d="M0 20h290M0 44h290M0 68h290M23 0v89m24-89v89m24-89v89m24-89v89m24-89v89m24-89v89m24-89v89m24-89v89m24-89v89m24-89v89m24-89v89" className="practice-grid" />
                <rect x="48" y="13" width="194" height="62" rx="2" className="practice-window" />
                <path d="M68 61h39m-39 0V24m38 33 5 4-5 4M64 29l4-5 4 5" className="practice-line" />
                <path d="M122 61 197 26m-10 1 10-1-6 8" className="practice-vector" />
                <circle cx="122" cy="61" r="6" className="practice-target" />
                <circle cx="197" cy="26" r="8" className="practice-target" />
                <path d="M185 26h24m-12-12v24" className="practice-vector" />
                <text x="115" y="78">P₀</text><text x="212" y="29">P₁</text>
              </svg>
            </div>
            <div className="practice-text">
              <div><span className="practice-meta"><Crosshair size={13} /> 浏览器模拟 · {progress.labChecks.length}/{exercises.length} 项验证</span>
              <strong>单点抓取定位</strong></div>
              <ArrowRight size={19} />
            </div>
          </Link>
          <p><Link className="text-link" to="/lessons/07?bench=1"><ScanLine size={16} /> 同帧卡尺检测 <ArrowRight size={16} /></Link></p>
        </section>
      </div>

      <div className="workbench-grid knowledge-grid">
        <section className="knowledge-panel">
          <h2><ListChecks size={19} aria-hidden="true" /> 已掌握知识 · 测验满分<span>{mastered.length}</span></h2>
          <p>测验和动手跟练分开记录。<Link className="text-link" to={guideUrl(toPractice ?? 'observe')}>跟练已通过 {checked.length}/{guideIds.length} 项</Link></p>
          {mastered.length ? <ul>{mastered.map((id) => (
            <li key={id}><Link to={'/lessons/' + id}>{lessonById.get(id)?.title}</Link>
              <small>{lessonOverview[id].topics.join(' · ')}</small></li>
          ))}</ul> : <p>课后测试全部答对的课程会显示在这里。</p>}
        </section>
        <section className="knowledge-panel">
          <h2><CircleHelp size={19} aria-hidden="true" /> 待复习知识<span>{review.length}</span></h2>
          {review.length ? <ul>{review.map((id) => (
            <li key={id}><Link to={'/lessons/' + id}>{lessonById.get(id)?.title}</Link>
              <small>{progress.lessons[id]?.quiz?.correct}/{progress.lessons[id]?.quiz?.total}</small></li>
          ))}</ul> : <p>完成一次课后测试后，可在这里找到需要复习的课程。</p>}
        </section>
      </div>
    </div>
  );
}
