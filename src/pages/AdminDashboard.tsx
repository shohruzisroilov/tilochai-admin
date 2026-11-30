import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Rocket,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  UserX,
  Star,
  Send,
  Sparkles,
  Zap,
  Sliders,
  ShieldCheck,
} from 'lucide-react';
import {
  getAdminStats,
  getAdminSettings,
  updateAdminSettings,
} from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import SourceFunnelCard from '../components/SourceFunnelCard';

interface AdminDashboardProps {
  secret: string;
}

export default function AdminDashboard({ secret }: AdminDashboardProps) {
  const [stats, setStats] = useState<any>({
    totalUsers: 0,
    onlineUsers: 0,
    premiumUsers: 0,
    totalSessions: 0,
    openReports: 0,
    blockedUsers: 0,
    starsTotal: 0,
    paymentsTotal: 0,
  });
  const [loading, setLoading] = useState(false);
  const [freeMinutes, setFreeMinutes] = useState<number>(15);
  const [savingFree, setSavingFree] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const navigate = useNavigate();

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }

  useEffect(() => {
    fetchStats();
    fetchSettings();
  }, [secret]);

  async function fetchStats() {
    setLoading(true);
    try {
      const res = await getAdminStats(secret);
      setStats(res.stats || {});
    } catch {
      showToast('Statistikalarni yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchSettings() {
    try {
      const res = await getAdminSettings(secret);
      setFreeMinutes(parseInt(res.settings.daily_free_minutes ?? '15', 10));
    } catch {
      // Fallback
    }
  }

  async function saveFreeMinutes(val: number) {
    setSavingFree(true);
    try {
      await updateAdminSettings(secret, { daily_free_minutes: val });
      setFreeMinutes(val);
      showToast(val === 0 ? 'Kunlik limit olib tashlandi' : `Kunlik limit ${val} daqiqa qilib belgilandi`);
    } catch {
      showToast('Saqlashda xatolik.');
    } finally {
      setSavingFree(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold shadow-2xl animate-in slide-in-from-top-2 border border-primary-foreground/20 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 via-card/80 to-card p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                Tiloch AI Boshqaruv Paneli
              </h2>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                v2.5 Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl">
              Foydalanuvchilar faolligi, suhbatlar statistikasi va platforma sozlamalarini jonli ravishda kuzatib boring.
            </p>
          </div>
          <Button
            variant="outline"
            className="border-primary/30 hover:bg-primary/10 shadow-sm"
            onClick={() => {
              fetchStats();
              showToast('Statistikalar yangilandi.');
            }}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Users */}
        <Card className="glass-card hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Jami a'zolar</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 text-primary">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-foreground">{stats.totalUsers}</div>
            <p className="text-[11px] text-muted-foreground mt-1">Ro'yxatdan o'tgan jami bot a'zolari</p>
          </CardContent>
        </Card>

        {/* Online Users */}
        <Card className="glass-card hover:border-emerald-500/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Hozir online</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-emerald-400">{stats.onlineUsers}</div>
            <p className="text-[11px] text-muted-foreground mt-1">Suhbatga tayyor jonli a'zolar</p>
          </CardContent>
        </Card>

        {/* Premium Users */}
        <Card className="glass-card hover:border-amber-500/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Premium a'zolar</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Rocket className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-amber-400">{stats.premiumUsers}</div>
            <p className="text-[11px] text-muted-foreground mt-1">Faol premium obunachi a'zolar</p>
          </CardContent>
        </Card>

        {/* Total Sessions */}
        <Card className="glass-card hover:border-purple-500/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Jami suhbatlar</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <MessageSquare className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-purple-400">{stats.totalSessions}</div>
            <p className="text-[11px] text-muted-foreground mt-1">Amalga oshirilgan barcha muloqotlar</p>
          </CardContent>
        </Card>

        {/* Open Reports */}
        <Card
          className={`glass-card cursor-pointer transition-all hover:scale-[1.01] ${
            stats.openReports > 0 ? 'border-destructive/60 bg-destructive/10' : 'hover:border-destructive/40'
          }`}
          onClick={() => navigate('/reports')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Ochiq shikoyatlar</CardTitle>
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stats.openReports > 0 ? 'bg-destructive/20 text-destructive border border-destructive/40' : 'bg-muted text-muted-foreground'}`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-black tracking-tight ${stats.openReports > 0 ? 'text-destructive' : ''}`}>
              {stats.openReports}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Ko'rib chiqilishi lozim bo'lgan shikoyatlar</p>
          </CardContent>
        </Card>

        {/* Blocked Users */}
        <Card className="glass-card hover:border-rose-500/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Botni bloklaganlar</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
              <UserX className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-rose-400">{stats.blockedUsers}</div>
            {stats.totalUsers > 0 && (
              <p className="text-[11px] text-muted-foreground mt-1">
                Bazaning <span className="font-semibold text-foreground">{Math.round((stats.blockedUsers / stats.totalUsers) * 100)}%</span> (Maqsad: &lt;15%)
              </p>
            )}
          </CardContent>
        </Card>

        {/* Telegram Stars Total */}
        <Card className="glass-card hover:border-yellow-500/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Stars - Jami Tushum</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-400">
              <Star className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-yellow-400">
              ⭐ {stats.starsTotal ?? 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {stats.paymentsTotal ?? 0} ta muvaffaqiyatli to'lov
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Funnel Summary */}
      {stats.funnel && (
        <Card className="glass-panel border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold">Foydalanuvchi Voronkasi (Conversion &amp; Growth)</CardTitle>
            <CardDescription className="text-xs">
              Ro&apos;yxatdan o&apos;tishdan birinchi suhbatgacha bo&apos;lgan real ko&apos;rsatkichlar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Ro'yxatdan o'tgan", val: stats.funnel.registered ?? stats.totalUsers, pct: null },
                {
                  label: 'Onboarding tugatgan',
                  val: stats.funnel.onboarded ?? 0,
                  pct: stats.totalUsers > 0 ? Math.round(((stats.funnel.onboarded ?? 0) / stats.totalUsers) * 100) : 0,
                },
                {
                  label: '1-suhbat (Activated)',
                  val: stats.funnel.activated ?? 0,
                  pct: stats.totalUsers > 0 ? Math.round(((stats.funnel.activated ?? 0) / stats.totalUsers) * 100) : 0,
                },
                {
                  label: '7 kunlik faol',
                  val: stats.funnel.weeklyActive ?? 0,
                  pct: stats.totalUsers > 0 ? Math.round(((stats.funnel.weeklyActive ?? 0) / stats.totalUsers) * 100) : 0,
                },
                {
                  label: 'Taklif orqali',
                  val: stats.funnel.referred ?? 0,
                  pct: stats.totalUsers > 0 ? Math.round(((stats.funnel.referred ?? 0) / stats.totalUsers) * 100) : 0,
                },
              ].map((step) => (
                <div key={step.label} className="p-3 rounded-xl bg-background/50 border border-border/60">
                  <div className="text-[11px] font-semibold text-muted-foreground">{step.label}</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-black text-foreground">{step.val}</span>
                    {step.pct !== null && (
                      <span className="text-[11px] font-bold text-primary">{step.pct}%</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Controls Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Free Minutes Limit Card */}
        <Card className="lg:col-span-6 glass-panel border-border/80">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Sliders className="h-5 w-5 text-amber-400" />
              <div>
                <CardTitle className="text-base font-bold">Kunlik Bepul Limit Sozlamasi</CardTitle>
                <CardDescription className="text-xs">
                  Oddiy foydalanuvchilar uchun kunlik suhbatlashish daqiqasini belgilang.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  max={1440}
                  value={freeMinutes}
                  onChange={(e) => setFreeMinutes(parseInt(e.target.value, 10) || 0)}
                  className="w-28 text-sm font-semibold"
                />
                <span className="text-xs font-semibold text-muted-foreground">daqiqa</span>
              </div>
              <Button size="sm" disabled={savingFree} onClick={() => saveFreeMinutes(freeMinutes)}>
                Saqlash
              </Button>
            </div>

            <div className="pt-2 border-t border-border/50">
              <span className="text-xs text-muted-foreground font-medium block mb-2">Tezkor qiymatlar:</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: '5 min', val: 5 },
                  { label: '10 min', val: 10 },
                  { label: '15 min', val: 15 },
                  { label: 'Cheksiz (0)', val: 0 },
                ].map((preset) => (
                  <Button
                    key={preset.val}
                    size="sm"
                    variant={freeMinutes === preset.val ? 'default' : 'outline'}
                    className="h-7 text-xs"
                    onClick={() => saveFreeMinutes(preset.val)}
                    disabled={savingFree}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fast Action Shortcuts */}
        <Card className="lg:col-span-6 glass-panel border-border/80">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Zap className="h-5 w-5 text-primary" />
              <div>
                <CardTitle className="text-base font-bold">Tezkor Boshqaruv Tugmalari</CardTitle>
                <CardDescription className="text-xs">
                  Tez-tez ishlatiladigan admin bo'limlariga o'tish
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-12 justify-start gap-3 border-border/80 hover:border-primary/40 hover:bg-accent/60"
              onClick={() => navigate('/users')}
            >
              <Users className="h-4 w-4 text-primary" />
              <div className="text-left">
                <div className="text-xs font-bold">Foydalanuvchilar</div>
                <div className="text-[10px] text-muted-foreground">A'zolarni boshqarish</div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-12 justify-start gap-3 border-border/80 hover:border-primary/40 hover:bg-accent/60"
              onClick={() => navigate('/broadcast')}
            >
              <Send className="h-4 w-4 text-emerald-400" />
              <div className="text-left">
                <div className="text-xs font-bold">Broadcast E'lon</div>
                <div className="text-[10px] text-muted-foreground">Botga xabar yuborish</div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-12 justify-start gap-3 border-border/80 hover:border-primary/40 hover:bg-accent/60"
              onClick={() => navigate('/reports')}
            >
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <div className="text-left">
                <div className="text-xs font-bold">Shikoyatlar</div>
                <div className="text-[10px] text-muted-foreground">{stats.openReports} ta ochiq</div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-12 justify-start gap-3 border-border/80 hover:border-primary/40 hover:bg-accent/60"
              onClick={() => navigate('/sessions')}
            >
              <MessageSquare className="h-4 w-4 text-purple-400" />
              <div className="text-left">
                <div className="text-xs font-bold">Suhbatlar Logi</div>
                <div className="text-[10px] text-muted-foreground">Muloqotlar tarixi</div>
              </div>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 100% Bepul Platforma Holati */}
      <Card className="glass-panel border-emerald-500/40 bg-emerald-500/5">
        <SourceFunnelCard token={secret} />

      <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-emerald-400">Platforma Holati</CardTitle>
              <CardDescription className="text-xs">
                Tiloch AI jonli ovozli suhbatlar, sherik e'lonlari va AI Partner sozlamalari orqali boshqariladi.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-background/50 border border-border/50">
              <span className="font-bold text-foreground block mb-0.5">Jonli Ovozli Suhbatlar</span>
              <span className="text-emerald-400 font-semibold">Kunlik bepul limit + Premium</span>
            </div>
            <div className="p-3 rounded-lg bg-background/50 border border-border/50">
              <span className="font-bold text-foreground block mb-0.5">Sheriklar &amp; E'lonlar</span>
              <span className="text-emerald-400 font-semibold">Moderatsiya orqali faol</span>
            </div>
            <div className="p-3 rounded-lg bg-background/50 border border-border/50">
              <span className="font-bold text-foreground block mb-0.5">AI Partner</span>
              <span className="text-sky-400 font-semibold">Sozlamalar bo'limidan boshqariladi</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
