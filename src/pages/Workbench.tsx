import { ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Crosshair, ListChecks, ScanLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Blueprint } from '../components/Blueprint';
import { allLessons, lessonById, lessonOverview, publishedIds } from '../content/catalog';
import { exercises } from '../domain/pick';
import { useProgress } from '../domain/progress-store';

export function Workbench() {
  const { progress } = useProgress();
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

  return (
    <div className="page workbench">
      <div className="workbench-intro">
        <div>
          <h1>学习工作台</h1>
          <p>从 VisionPro 工具配置到 C# 脚本与工位联调。</p>
        </div>
        <div className="workbench-progress">
          <span>已完成课程</span>
          <strong>{completed.length}<span> / {publishedIds.length}</span></strong>
          <progress aria-label="已发布课程完成量" value={completed.length} max={publishedIds.length} />
        </div>
      </div>
      <section className="lesson-hero" aria-labelledby="continue-title">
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
      </section>

      <div className="workbench-grid">
        <section aria-labelledby="route-title">
          <div className="region-head">
            <div><h2 id="route-title">学习路线</h2><p>第一阶段 · ToolBlock 与脚本</p></div>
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
          <h2><ListChecks size={19} aria-hidden="true" /> 已掌握知识<span>{mastered.length}</span></h2>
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
