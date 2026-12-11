import React, { Suspense, useState, useEffect, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
  Users,
  BarChart3,
  LogOut,
  Rocket,
  Menu,
  X,
  Send,
  Star,
  AlertTriangle,
  Sliders,
  TrendingUp,
} from 'lucide-react';
import { getAdminStats, adminLogin, registerUnauthorizedHandler } from './api/adminApi';
import { ErrorBoundary } from './components/ErrorBoundary';

const AdminLogin = React.lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const AdminUsers = React.lazy(() => import('./pages/AdminUsers'));
const AdminBroadcast = React.lazy(() => import('./pages/AdminBroadcast'));
const AdminReviews = React.lazy(() => import('./pages/AdminReviews'));
const AdminReports = React.lazy(() => import('./pages/AdminReports'));
const AdminSettings = React.lazy(() => import('./pages/AdminSettings'));
const AdminGrowth = React.lazy(() => import('./pages/AdminGrowth'));

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', path: '/', icon: BarChart3 },
  { key: 'growth', label: "O'sish", path: '/growth', icon: TrendingUp },
  { key: 'users', label: 'Foydalanuvchilar', path: '/users', icon: Users },
  { key: 'reports', label: 'Shikoyatlar', path: '/reports', icon: AlertTriangle },
  { key: 'reviews', label: 'Sharhlar', path: '/reviews', icon: Star },
  { key: 'broadcast', label: 'Broadcast', path: '/broadcast', icon: Send },
  { key: 'settings', label: 'Sozlamalar', path: '/settings', icon: Sliders },
];

function getTabKeyFromPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'dashboard';
  if (pathname.startsWith('/growth')) return 'growth';
  if (pathname.startsWith('/users')) return 'users';
  if (pathname.startsWith('/reports')) return 'reports';
  if (pathname.startsWith('/reviews')) return 'reviews';
  if (pathname.startsWith('/broadcast')) return 'broadcast';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'dashboard';
}

export default function App() {
  return <AdminInner />;
}

const ADMIN_TOKEN_KEY = 'admin_token';

function storeToken(token: string) {
  try {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // Private mode / storage disabled — the in-memory token still works for this tab.
  }
}

function clearStoredToken() {
  try {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    // Remove the pre-token credential if an older build left one behind.
    localStorage.removeItem('admin_secret');
  } catch {
    /* ignore */
  }
}

function AdminInner() {
  const navigate = useNavigate();
  const location = useLocation();

  // Holds a short-lived session token, NOT the admin secret.
  //
  // The secret used to live in localStorage forever: any XSS on this origin handed
  // over permanent full-admin access, and there was no way to revoke it. The token
  // expires server-side after 8h and sessionStorage clears when the tab closes.
  const [secret, setSecret] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [verifying, setVerifying] = useState(() => Boolean(secret));
  const skipNextVerifyRef = useRef(false);
  const [openReportsCount, setOpenReportsCount] = useState<number>(0);

  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const activeTab = getTabKeyFromPath(location.pathname);

  useEffect(() => {
    if (!secret) return;
    if (skipNextVerifyRef.current) {
      skipNextVerifyRef.current = false;
      return;
    }
    verifySecret(secret);
  }, [secret]);

  useEffect(() => {
    if (!secret) return;
    const handleRefreshCounts = () => {
      getAdminStats(secret).then(applyStatCounts).catch(() => {});
    };
    window.addEventListener('admin:refresh-counts', handleRefreshCounts);
    return () => window.removeEventListener('admin:refresh-counts', handleRefreshCounts);
  }, [secret]);

  /** Sidebar badge — open reports waiting for moderation. */
  function applyStatCounts(res: any) {
    if (res?.stats?.openReports !== undefined) {
      setOpenReportsCount(res.stats.openReports);
    }
  }

  async function verifySecret(sec: string) {
    setVerifying(true);
    try {
      const res = await getAdminStats(sec);
      setIsLoggedIn(true);
      applyStatCounts(res);
    } catch (err) {
      console.error('Admin token verification failed:', err);
      setIsLoggedIn(false);
      setSecret('');
      clearStoredToken();
    } finally {
      setVerifying(false);
    }
  }

  async function handleLogin(values: { username: string; password: string }) {
    const { username, password } = values;
    setLoginError('');
    if (username.trim().toLowerCase() !== 'admin') {
      setLoginError('Kiritilgan username noto\'g\'ri ("admin" ishlating)');
      return;
    }

    const cleanPass = password.trim();
    setLoginLoading(true);
    try {
      // Exchange the secret for a session token once; the secret itself is never
      // stored and never leaves this function.
      const { token } = await adminLogin(cleanPass);

      const res = await getAdminStats(token);
      skipNextVerifyRef.current = true;
      setSecret(token);
      setIsLoggedIn(true);
      applyStatCounts(res);
      storeToken(token);
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.response?.status === 401) {
        setLoginError('Admin Secret Key noto\'g\'ri.');
      } else if (err.response?.status === 429) {
        setLoginError('Juda ko\'p urinish. Biroz kuting va qayta urining.');
      } else {
        setLoginError('Server javob bermadi yoki tarmoqda xatolik.');
      }
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout(reason?: string) {
    clearStoredToken();
    setSecret('');
    setIsLoggedIn(false);
    setLoginError(typeof reason === 'string' ? reason : '');
  }

  useEffect(() => {
    return registerUnauthorizedHandler(handleLogout);
  }, []);

  if (verifying) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-lg" />
          <span className="text-sm font-medium text-muted-foreground">Admin panel yuklanmoqda...</span>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        }
      >
        <AdminLogin
          handleLogin={handleLogin}
          loginLoading={loginLoading}
          loginError={loginError}
        />
      </Suspense>
    );
  }

  const activeNavItem = NAV_ITEMS.find((item) => item.key === activeTab);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground selection:bg-primary/30">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-primary-foreground">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-base text-foreground">
                Tiloch
              </span>
              <span className="ml-1.5 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-primary border border-primary/30 uppercase">
                Admin
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Menyuni yopish"
            className="lg:hidden text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-accent"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 space-y-1.5 p-3.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            const badgeCount = item.key === 'reports' ? openReportsCount : 0;
            return (
              <button
                key={item.key}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand text-primary-foreground shadow-md font-semibold'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                  <span>{item.label}</span>
                </div>
                {badgeCount > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                    isActive
                      ? 'bg-destructive text-destructive-foreground'
                      : 'bg-destructive/20 text-destructive border border-destructive/30'
                  }`}>
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-border p-3.5">
          <button
            onClick={() => handleLogout()}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/15 transition-all"
          >
            <LogOut className="h-4 w-4" />
            <span>Chiqish (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Menyuni ochish"
              className="lg:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg border border-border bg-secondary"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
              {activeNavItem?.label || 'Dashboard'}
            </h1>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background">
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-20">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              }
            >
              <Routes>
                <Route index element={<AdminDashboard secret={secret} />} />
                <Route path="growth" element={<AdminGrowth secret={secret} />} />
                <Route path="users" element={<AdminUsers secret={secret} />} />
                <Route path="reports" element={<AdminReports secret={secret} />} />
                <Route path="reviews" element={<AdminReviews secret={secret} />} />
                <Route path="broadcast" element={<AdminBroadcast secret={secret} />} />
                <Route path="settings" element={<AdminSettings secret={secret} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
