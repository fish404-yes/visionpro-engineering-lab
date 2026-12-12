import { BookOpen, ChevronDown, CircleCheck, Code2, Crosshair, FileText, LayoutGrid, ScanLine, Workflow, X } from 'lucide-react';
import type { RefObject } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { guideIds, guideUrl } from '../content/quick-start';
import { courseGroups, isPublished } from '../content/catalog';
import { useProgress } from '../domain/progress-store';

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <NavLink to="/" className="brand" aria-label="VisionPro Engineering Lab 工作台" onClick={onNavigate}>
      <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="37" height="37" />
      <span><strong>VisionPro</strong><small>Engineering Lab</small></span>
    </NavLink>
  );
}

const mainNav = [
  { link: '/', label: '学习工作台', icon: LayoutGrid },
  { link: '/curriculum', label: '课程目录', icon: BookOpen },
  { link: '/scripts', label: 'C# 脚本训练室', icon: Code2 },
  { link: '/assembly', label: '流程搭建与排故', icon: Workflow },
  { link: '/cases', label: '2D 案例跟练', icon: ScanLine },
  { link: '/lab/single-pick', label: '单点抓取实验', icon: Crosshair },
  { link: '/sources', label: '官方资料', icon: FileText },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { progress } = useProgress();
  const { pathname } = useLocation();

  return (
    <>
      <nav className="sidebar-scroll" aria-label="课程导航">
        <div className="nav-main">
          <Link to={guideUrl(guideIds.find((id) => !progress.guideChecks.includes(id)) ?? 'observe')} onClick={onNavigate}>
            <ScanLine size={18} strokeWidth={1.8} aria-hidden="true" /> VP 快速上手
          </Link>
          {mainNav.map(({ link, label, icon: Icon }) => (
            <NavLink key={link} to={link} end onClick={onNavigate}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </div>
        <div className="nav-section-label">课程导航</div>
        {courseGroups.map((group) => (
          <details key={group.id} className="nav-group"
            open={group.id === 'scripts' || group.lessons.some(({ id }) => pathname === '/lessons/' + id)}>
            <summary>{group.title}<ChevronDown size={15} aria-hidden="true" /></summary>
            <ul>
              {group.lessons.map(({ id, title }) => (
                <li key={id}>
                  <NavLink to={'/lessons/' + id} end onClick={onNavigate} className="lesson-nav">
                    <span className="lesson-nav-id">{id}</span><span>{title}</span>
                    {isPublished(id) && progress.lessons[id]?.completedAt &&
                      <CircleCheck className="nav-check" size={14} aria-label="已完成" />}
                  </NavLink>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </nav>
      <div className="sidebar-foot"><span /> VisionPro 9.x 学习路线</div>
    </>
  );
}

export function Sidebar({ mobile }: { mobile: RefObject<HTMLDialogElement | null> }) {
  return (
    <>
      <aside className="desktop-sidebar">
        <div className="sidebar-head"><Brand /></div>
        <SidebarContent />
      </aside>
      <dialog className="mobile-sidebar" ref={mobile} aria-label="移动课程导航">
        <div className="sidebar-head"><Brand onNavigate={() => mobile.current?.close()} />
          <button type="button" className="button button-icon" aria-label="关闭课程导航" onClick={() => mobile.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <SidebarContent onNavigate={() => mobile.current?.close()} />
      </dialog>
    </>
  );
}
