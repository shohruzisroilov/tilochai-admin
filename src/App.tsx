import React, { Suspense, useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Users,
  MessageSquare,
  BarChart3,
  LogOut,
  Rocket,
  Menu,
  X,
  Send,
  Star,
  AlertTriangle,
  ChevronDown,
  ShieldCheck,
  Megaphone,
  Sliders,
} from 'lucide-react';
import { getAdminStats, adminLogin, registerUnauthorizedHandler } from './api/adminApi';

const AdminLogin = React.lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const AdminUsers = React.lazy(() => import('./pages/AdminUsers'));
const AdminSessions = React.lazy(() => import('./pages/AdminSessions'));
const AdminBroadcast = React.lazy(() => import('./pages/AdminBroadcast'));
const AdminReviews = React.lazy(() => import('./pages/AdminReviews'));
const AdminReports = React.lazy(() => import('./pages/AdminReports'));
const AdminListings = React.lazy(() => import('./pages/AdminListings'));
const AdminSettings = React.lazy(() => import('./pages/AdminSettings'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', path: '/', icon: BarChart3 },
  { key: 'settings', label: 'Sozlamalar (AI & Limits)', path: '/settings', icon: Sliders },
  { key: 'listings', label: 'E\'lonlar Moderatsiyasi', path: '/listings', icon: Megaphone },
  { key: 'users', label: 'Foydalanuvchilar', path: '/users', icon: Users },
  { key: 'sessions', label: 'Suhbatlar Logi', path: '/sessions', icon: MessageSquare },
  { key: 'broadcast', label: 'Broadcast E\'lon', path: '/broadcast', icon: Send },
  { key: 'reviews', label: 'Sharhlar', path: '/reviews', icon: Star },
  { key: 'reports', label: 'Shikoyatlar', path: '/reports', icon: AlertTriangle },
];

function getTabKeyFromPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'dashboard';
  if (pathname.startsWith('/settings')) return 'settings';
  if (pathname.startsWith('/listings')) return 'listings';
  if (pathname.startsWith('/users')) return 'users';
  if (pathname.startsWith('/sessions')) return 'sessions';
  if (pathname.startsWith('/broadcast')) return 'broadcast';
  if (pathname.startsWith('/reviews')) return 'reviews';
  if (pathname.startsWith('/reports')) return 'reports';
  return 'dashboard';
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminInner />
    </QueryClientProvider>
  );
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
  const [verifying, setVerifying] = useState(false);
  const [profileDropdown, setProfileDropdown] = useState(false);
  const [openReportsCount, setOpenReportsCount] = useState<number>(0);
  const [pendingListingsCount, setPendingListingsCount] = useState<number>(0);

  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const activeTab = getTabKeyFromPath(location.pathname);

  useEffect(() => {
    if (secret) {
      verifySecret(secret);
    }
  }, [secret]);

  useEffect(() => {
    if (!secret) return;
    const handleRefreshCounts = () => {
      getAdminStats(secret).then(applyStatCounts).catch(() => {});
    };
    window.addEventListener('admin:refresh-counts', handleRefreshCounts);
    return () => window.removeEventListener('admin:refresh-counts', handleRefreshCounts);
  }, [secret]);

  /** Sidebar badges — the two queues a moderator is expected to drain. */
  function applyStatCounts(res: any) {
    if (res?.stats?.openReports !== undefined) {
      setOpenReportsCount(res.stats.openReports);
    }
    if (res?.stats?.pendingListings !== undefined) {
      setPendingListingsCount(res.stats.pendingListings);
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

  function handleLogout() {
    clearStoredToken();
    setSecret('');
    setIsLoggedIn(false);
    setProfileDropdown(false);
  }

  useEffect(() => {
    return registerUnauthorizedHandler(handleLogout);
  }, []);

  if (verifying) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-lg shadow-primary/20" />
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
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border/60 bg-card/90 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex h-16 items-center justify-between border-b border-border/50 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 to-accent/20 border border-primary/30 text-primary shadow-sm shadow-primary/20">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-base text-foreground bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text">
                Tiloch AI
              </span>
              <span className="ml-1.5 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold text-primary border border-primary/30 uppercase">
                Admin
              </span>
            </div>
          </div>
          <button
            className="lg:hidden text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-accent"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 space-y-1.5 p-3.5 overflow-y-auto">
          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Boshqaruv Menyusi
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            const badgeCount =
              item.key === 'reports'
                ? openReportsCount
                : item.key === 'listings'
                  ? pendingListingsCount
                  : 0;
            return (
              <button
                key={item.key}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 font-semibold'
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
        <div className="border-t border-border/50 p-3.5">
          <button
            onClick={handleLogout}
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
        <header className="flex h-16 items-center justify-between border-b border-border/60 bg-card/80 backdrop-blur-lg px-6">
          <div className="flex items-center gap-4">
            <button
              className="lg:hidden text-muted-foreground hover:text-foreground p-1.5 rounded-lg border border-border bg-background"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-foreground">
                {activeNavItem?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          {/* System Status & User Dropdown */}
          <div className="flex items-center gap-3">
            {/* Status Pill */}
            <div className="hidden md:flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Tizim Faol</span>
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdown(!profileDropdown)}
                className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-1.5 text-sm font-medium hover:border-primary/40 transition-all shadow-sm"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 text-primary border border-primary/30 font-bold text-xs">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span className="hidden sm:inline-block font-semibold">Admin</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {profileDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setProfileDropdown(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-border/80 bg-card p-1.5 shadow-2xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95">
                    <div className="px-3 py-2 border-b border-border/60 mb-1">
                      <p className="text-xs font-bold text-foreground">Administrator</p>
                      <p className="text-[11px] text-muted-foreground">Tiloch AI Dashboard</p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/15 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Chiqish</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background">
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-20">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            }
          >
            <Routes>
              <Route index element={<AdminDashboard secret={secret} />} />
              <Route path="settings" element={<AdminSettings secret={secret} />} />
              <Route path="listings" element={<AdminListings secret={secret} />} />
              <Route path="users" element={<AdminUsers secret={secret} />} />
              <Route path="sessions" element={<AdminSessions secret={secret} />} />
              <Route path="broadcast" element={<AdminBroadcast secret={secret} />} />
              <Route path="reviews" element={<AdminReviews secret={secret} />} />
              <Route path="reports" element={<AdminReports secret={secret} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
