import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, Crosshair, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { allLessons, courseGroups, isPublished, lessonOverview, practiceProjects, publishedIds } from '../content/catalog';
import { SourceList } from '../components/SourceList';
import { sourceIds } from '../content/sources';
import { useProgress } from '../domain/progress-store';

export function Curriculum({ groups }: { groups: typeof courseGroups }) {
  const { progress } = useProgress();
  return (
    <div className="page directory">
      <header className="page-heading"><h1>课程目录</h1>
        <p>共 {allLessons.length} 课，第一阶段开放 {publishedIds.length} 课。从工具容器和脚本开始，再进入定位、坐标标定与 3D 检测。</p>
      </header>
      <div className="directory-grid">
        <div className="directory-main">
          {groups.map((group) => (
            <section key={group.id} className="directory-group">
              <h2>{group.title}</h2>
              <ul className="course-list">
                {group.lessons.map(({ id, title }) => (
                  <li key={id}><Link to={'/lessons/' + id} className="course-row">
                    <span className={'course-order' + (isPublished(id) ? ' current' : '')}>{id}</span>
                    <div><strong>{title}</strong>{isPublished(id) && <small>{lessonOverview[id].topics.join(' · ')}</small>}</div>
                    {isPublished(id) ? (
                      progress.lessons[id]?.completedAt
                        ? <span className="row-state done"><CircleCheck size={14} /> 已完成</span>
                        : <span className="row-state">可学习</span>
                    ) : <span className="row-state muted">待开发</span>}
                    <ArrowRight className="row-arrow" size={15} aria-hidden="true" />
                  </Link></li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <aside className="directory-projects">
          <h2><Crosshair size={18} /> 工业实战项目</h2>
          <ul>{practiceProjects.map((title, index) => (
            <li key={title}>{index === 0
              ? <Link to="/lab/single-pick">{title}<ArrowRight aria-label="进入已开放的实验" size={15} /></Link>
              : <><span>{title}</span><small>待开发</small></>}</li>
          ))}</ul>
        </aside>
      </div>
    </div>
  );
}

export function OfficialSources() {
  return (
    <div className="page references">
      <header className="page-heading"><div className="label-pill"><FileText size={14} /> Cognex 文档</div>
        <h1>官方资料</h1>
        <p>课程和实验共引用 {sourceIds.length} 个官方页面。每条引用都注明版本和学习时需要核对的接口。</p>
      </header>
      <div className="notice">
        <h2>验证口径</h2>
        <p>示例所用 API 按 VisionPro 9.20 文档核对，QuickBuild 配置参考 9.21 SR1。SDK 示例需在目标版本的 QuickBuild 或 .NET Framework 工程验证。浏览器中的坐标实验使用纯数学模型。</p>
      </div>
      <SourceList />
    </div>
  );
}

export function Unavailable({ id, title }: { id?: string; title?: string }) {
  return (
    <div className="page unavailable">
      <BookOpen size={31} />
      {id && <span className="label-pill">第 {id} 课 · 待开发</span>}
      <h1>{title ?? '找不到这个页面'}</h1>
      <p>{id ? '该课已列入课程目录，目前尚未发布正文。' : '请从课程目录进入已开放课程或实验。'}</p>
      <div className="unavailable-actions">
        <Link to="/curriculum" className="button"><ArrowLeft size={16} /> 返回课程目录</Link>
        {id === '09' && <Link to="/lab/single-pick" className="button button-primary">打开已发布的单点实验 <ArrowRight size={16} /></Link>}
      </div>
    </div>
  );
}
