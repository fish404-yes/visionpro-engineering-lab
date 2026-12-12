import { ChevronRight, Menu, Moon, Sun } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { courseGroups, lessonById } from './content/catalog';
import { Sidebar } from './components/Sidebar';
import { ProgressDialog } from './components/ProgressDialog';
import { Workbench } from './pages/Workbench';
import { Curriculum, OfficialSources, Unavailable } from './pages/Directory';
const LessonPage = lazy(() => import('./pages/LessonPage'));
const Cases = lazy(() => import('./pages/Cases'));
const Training = lazy(() => import('./pages/Training'));
const NativeCaliper = lazy(() => import('./pages/NativeCaliper'));
const Assembly = lazy(() => import('./pages/Assembly'));
const PickLab = lazy(() => import('./pages/PickLab'));

const themeKey = 'visionpro-engineering-lab:theme';
function readTheme() {
  try { return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'; }
  catch { return 'light'; }
}

function currentPage(path: string) {
  if (path === '/') return '学习工作台';
  if (path === '/curriculum') return '课程目录';
  if (path.startsWith('/cases')) return '2D 案例跟练';
  if (path.startsWith('/scripts')) return 'C# 脚本训练室';
  if (path === '/lab/caliper') return '原生卡尺脚本';
  if (path.startsWith('/assembly')) return '流程搭建与排故';
  if (path === '/lab/single-pick') return '单点抓取实验';
  if (path === '/sources') return '官方资料';
  const id = path.match(/^\/lessons\/([^/]+)$/)?.[1];
  if (id && lessonById.has(id)) return '第 ' + id + ' 课';
  return '页面不存在';
}

export function App() {
  const { pathname, search } = useLocation();
  const [theme, setTheme] = useState(readTheme);
  const mobile = useRef<HTMLDialogElement>(null);
  const page = currentPage(pathname);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(themeKey, theme); } catch { /* Theme still applies for this session. */ }
  }, [theme]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = page + ' · VisionPro Engineering Lab';
  }, [page, pathname, search]);

  return (
    <div className="app">
      <button className="skip-link" type="button" onClick={() => document.getElementById('main-content')?.focus()}>跳到正文</button>
      <Sidebar mobile={mobile} />
      <div className="app-column">
        <header className="topbar">
          <div className="breadcrumbs">
            <button type="button" className="button button-icon menu-toggle" aria-label="打开课程导航"
              onClick={() => mobile.current?.showModal()}><Menu size={20} /></button>
            <Link className="breadcrumb-root" to="/">工作空间</Link>
            <ChevronRight className="breadcrumb-divider" size={15} aria-hidden="true" />
            <span aria-current="page">{page}</span>
          </div>
          <div className="topbar-actions">
            <button className="button button-icon theme-button" type="button"
              aria-label={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <ProgressDialog />
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          <Suspense fallback={<p className="page" role="status">正在载入…</p>}><Routes>
            <Route path="/" element={<Workbench />} />
            <Route path="/curriculum" element={<Curriculum groups={courseGroups} />} />
            <Route path="/lessons/:id" element={<LessonPage />} />
            <Route path="/cases/:id?" element={<Cases />} />
            <Route path="/scripts/:id?" element={<Training />} />
            <Route path="/lab/caliper" element={<NativeCaliper />} />
            <Route path="/assembly/:id?" element={<Assembly />} />
            <Route path="/lab/single-pick" element={<PickLab />} />
            <Route path="/sources" element={<OfficialSources />} />
            <Route path="*" element={<Unavailable />} />
          </Routes></Suspense>
        </main>
      </div>
    </div>
  );
}
