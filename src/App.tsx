import React, { useState, useEffect } from 'react';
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
  UserCheck,
} from 'lucide-react';
import { getAdminStats } from './api/adminApi';

import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminSessions from './pages/AdminSessions';
import AdminBroadcast from './pages/AdminBroadcast';
import AdminReviews from './pages/AdminReviews';
import AdminReports from './pages/AdminReports';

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
  { key: 'users', label: 'Users', path: '/users', icon: Users },
  { key: 'sessions', label: 'Sessions', path: '/sessions', icon: MessageSquare },
  { key: 'broadcast', label: 'Broadcast', path: '/broadcast', icon: Send },
  { key: 'reviews', label: 'Reviews', path: '/reviews', icon: Star },
  { key: 'reports', label: 'Reports', path: '/reports', icon: AlertTriangle },
];

function getTabKeyFromPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'dashboard';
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

function AdminInner() {
  const navigate = useNavigate();
  const location = useLocation();

  const [secret, setSecret] = useState<string>(() => localStorage.getItem('admin_secret') || '');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [profileDropdown, setProfileDropdown] = useState(false);

  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const activeTab = getTabKeyFromPath(location.pathname);

  useEffect(() => {
    if (secret) {
      verifySecret(secret);
    }
  }, [secret]);

  async function verifySecret(sec: string) {
    setVerifying(true);
    try {
      await getAdminStats(sec);
      setIsLoggedIn(true);
    } catch (err) {
      console.error('Admin secret verification failed:', err);
      setIsLoggedIn(false);
      setSecret('');
      localStorage.removeItem('admin_secret');
    } finally {
      setVerifying(false);
    }
  }

  async function handleLogin(values: { username: string; password: string }) {
    const { username, password } = values;
    setLoginError('');
    if (username.trim().toLowerCase() !== 'admin') {
      setLoginError('Invalid admin username. Use "admin"');
      return;
    }

    const cleanPass = password.trim();
    setLoginLoading(true);
    try {
      await getAdminStats(cleanPass);
      setSecret(cleanPass);
      setIsLoggedIn(true);
      localStorage.setItem('admin_secret', cleanPass);
    } catch (err: any) {
      console.error('Login error:', err);
      if (err.response?.status === 401) {
        setLoginError('Incorrect Admin Secret Key.');
      } else {
        setLoginError('Server offline or network error.');
      }
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('admin_secret');
    setSecret('');
    setIsLoggedIn(false);
    setProfileDropdown(false);
  }

  if (verifying) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium text-muted-foreground">Verifying credentials...</span>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <AdminLogin
        handleLogin={handleLogin}
        loginLoading={loginLoading}
        loginError={loginError}
      />
    );
  }

  const activeNavItem = NAV_ITEMS.find((item) => item.key === activeTab);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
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
        <div className="flex h-16 items-center justify-between border-b border-border px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 border border-primary/20 text-primary">
              <Rocket className="h-5 w-5" />
            </div>
            <span className="font-bold tracking-tight text-lg text-foreground">
              Suhbatdosh Admin
            </span>
          </div>
          <button
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 space-y-1.5 p-4 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-border p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Chiqish (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
          <div className="flex items-center gap-4">
            <button
              className="lg:hidden text-muted-foreground hover:text-foreground p-1"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {activeNavItem?.label || 'Dashboard'}
            </h1>
          </div>

          {/* User Dropdown */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdown(!profileDropdown)}
              className="flex items-center gap-2.5 rounded-lg border border-border bg-background/50 px-3 py-1.5 text-sm font-medium hover:bg-accent transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-primary">
                <UserCheck className="h-4 w-4" />
              </div>
              <span className="hidden sm:inline-block">Admin</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>

            {profileDropdown && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileDropdown(false)} />
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-xl animate-in fade-in-0 zoom-in-95">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <p className="text-sm font-semibold text-foreground">Administrator</p>
                    <p className="text-xs text-muted-foreground">Role: Super Admin</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Chiqish</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 overflow-y-auto p-6 bg-background">
          <Routes>
            <Route index element={<AdminDashboard secret={secret} />} />
            <Route path="users" element={<AdminUsers secret={secret} />} />
            <Route path="sessions" element={<AdminSessions secret={secret} />} />
            <Route path="broadcast" element={<AdminBroadcast secret={secret} />} />
            <Route path="reviews" element={<AdminReviews secret={secret} />} />
            <Route path="reports" element={<AdminReports secret={secret} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
