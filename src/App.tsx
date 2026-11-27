import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpenCheck,
  Timer,
  BarChart3,
  Bookmark,
  Search,
  Settings as SettingsIcon,
  Moon,
  Sun,
  Menu,
  X,
  Zap,
  Sparkles,
} from 'lucide-react';
import { QUESTIONS } from './lib/bank';
import { seedQuestions } from './lib/db';
import Dashboard from './pages/Dashboard';
import Practice from './pages/Practice';
import Session from './pages/Session';
import MockHome from './pages/MockHome';
import MockRun from './pages/MockRun';
import MockResult from './pages/MockResult';
import Analytics from './pages/Analytics';
import Revision from './pages/Revision';
import SearchPage from './pages/SearchPage';
import SettingsPage from './pages/Settings';
import AI from './pages/AI';

const MOBILE_PATHS = ['/', '/practice', '/mock', '/ai', '/revision'];

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/practice', label: 'Practice', icon: BookOpenCheck },
  { to: '/mock', label: 'Mock Tests', icon: Timer },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/revision', label: 'Revision', icon: Bookmark },
  { to: '/ai', label: 'AI Assistant', icon: Sparkles },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

function titleFor(path: string) {
  if (path.startsWith('/session')) return 'Practice session';
  if (path.startsWith('/mock/run')) return 'Mock test';
  if (path.startsWith('/mock/result')) return 'Test result';
  if (path.startsWith('/mock')) return 'Mock tests';
  if (path.startsWith('/practice')) return 'Practice';
  if (path.startsWith('/analytics')) return 'Analytics';
  if (path.startsWith('/revision')) return 'Revision';
  if (path.startsWith('/ai')) return 'AI Assistant';
  if (path.startsWith('/search')) return 'Search';
  if (path.startsWith('/settings')) return 'Settings';
  return 'Dashboard';
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [dark, setDark] = useState(!document.documentElement.classList.contains('dark') ? false : true);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    seedQuestions(QUESTIONS).catch((e) => console.warn('Question seed skipped', e));
  }, []);

  useEffect(() => setMenu(false), [location.pathname]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('jee-theme', next ? 'dark' : 'light');
  };

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white/70 px-4 py-6 backdrop-blur dark:border-white/10 dark:bg-[#080d1a]/80 lg:flex">
        <button className="mb-8 flex items-center gap-2 px-2 text-left" onClick={() => navigate('/')}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-600/30">
            <Zap className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight tracking-tight">JEE Edge</span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">CBT Practice</span>
          </span>
        </button>
        <nav className="space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <item.icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-white/10 dark:bg-white/[.03] dark:text-slate-400">
          <div className="font-semibold text-slate-700 dark:text-slate-200">2,340 questions</div>
          36 sets · 3 subjects · offline-first
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#070b16]/80 sm:px-6">
          <button className="btn-ghost !p-2 lg:hidden" onClick={() => setMenu(true)} aria-label="Menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <Zap className="h-4 w-4" />
            </span>
          </div>
          <h1 className="truncate text-sm font-semibold sm:text-base">{titleFor(location.pathname)}</h1>
          <div className="ml-auto flex items-center gap-1">
            <button className="btn-ghost !p-2" onClick={() => navigate('/search')} aria-label="Search">
              <Search className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
            </button>
            <button className="btn-ghost !p-2" onClick={toggleTheme} aria-label="Toggle theme">
              {dark ? <Sun className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} /> : <Moon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-8 lg:pb-10">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/session" element={<Session />} />
            <Route path="/mock" element={<MockHome />} />
            <Route path="/mock/run/:id" element={<MockRun />} />
            <Route path="/mock/result/:id" element={<MockResult />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/revision" element={<Revision />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/ai" element={<AI />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile drawer */}
      {menu && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm lg:hidden" onClick={() => setMenu(false)}>
          <div className="h-full w-72 bg-white p-4 dark:bg-[#0b1220]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                  <Zap className="h-4 w-4" />
                </span>
                JEE Edge
              </span>
              <button className="btn-ghost !p-2" onClick={() => setMenu(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
                >
                  <item.icon style={{ width: 18, height: 18 }} />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-white/10 dark:bg-[#080d1a]/95 lg:hidden">
        {MOBILE_PATHS.map((p) => NAV.find((n) => n.to === p)!).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${
                isActive ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <item.icon style={{ width: 20, height: 20 }} />
            {item.label.split(' ')[0]}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
