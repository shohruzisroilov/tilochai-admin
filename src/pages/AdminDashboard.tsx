import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Rocket,
  RefreshCw,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { getAdminStats } from '../api/adminApi';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { useToast } from '../hooks/useToast';

interface AdminDashboardProps {
  secret: string;
}

export default function AdminDashboard({ secret }: AdminDashboardProps) {
  const [stats, setStats] = useState<{
    totalUsers?: number;
    onlineUsers?: number;
    premiumUsers?: number;
    openReports?: number;
  }>({
    totalUsers: 0,
    onlineUsers: 0,
    premiumUsers: 0,
    openReports: 0,
  });
  const [loading, setLoading] = useState(false);
  const { toast: toastMessage, showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, [secret]);

  async function fetchStats(): Promise<boolean> {
    setLoading(true);
    try {
      const res = await getAdminStats(secret);
      setStats(res.stats || {});
      return true;
    } catch {
      showToast('Statistikalarni yuklashda xatolik yuz berdi.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-brand text-primary-foreground px-4 py-3 text-sm font-semibold shadow-lg animate-in slide-in-from-top-2 border border-primary-foreground/20 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Asosiy ko'rsatkichlar</p>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            const ok = await fetchStats();
            if (ok) showToast('Yangilandi');
          }}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Yangilash
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card border-primary/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Jami a'zolar</p>
              <p className="text-3xl font-black mt-1.5 text-foreground">
                {stats.totalUsers ?? 0}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/15 text-primary border border-primary/20">
              <Users className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-emerald-500/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hozir online</p>
              <p className="text-3xl font-black mt-1.5 text-emerald-400">
                {stats.onlineUsers ?? 0}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-amber-500/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Premium a'zolar</p>
              <p className="text-3xl font-black mt-1.5 text-amber-400">
                {stats.premiumUsers ?? 0}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20">
              <Rocket className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`glass-card cursor-pointer transition-colors ${
            (stats.openReports ?? 0) > 0
              ? 'border-destructive/40 hover:border-destructive/60'
              : 'border-border hover:border-border/80'
          }`}
          onClick={() => navigate('/reports')}
        >
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Ochiq shikoyatlar</p>
              <p className={`text-3xl font-black mt-1.5 ${(stats.openReports ?? 0) > 0 ? 'text-destructive' : 'text-foreground'}`}>
                {stats.openReports ?? 0}
              </p>
            </div>
            <div className={`p-3 rounded-xl border ${
              (stats.openReports ?? 0) > 0
                ? 'bg-destructive/15 text-destructive border-destructive/20'
                : 'bg-muted text-muted-foreground border-border'
            }`}>
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
