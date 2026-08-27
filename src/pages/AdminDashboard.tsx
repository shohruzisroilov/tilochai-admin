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
  Clock,
  Star,
  Send,
  Sparkles,
  Zap,
  Sliders,
  GraduationCap,
} from 'lucide-react';
import {
  getAdminStats,
  getAdminSettings,
  updateAdminSettings,
  testAdminAiKey,
} from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

interface AdminDashboardProps {
  secret: string;
}

const MOCK_LIMIT_KEYS = [
  'ielts_free_trial',
  'ielts_premium_daily_limit',
  'cefr_free_trial',
  'cefr_premium_daily_limit',
] as const;

type MockLimits = Record<(typeof MOCK_LIMIT_KEYS)[number], number>;

const MOCK_LIMIT_FIELDS: Array<{ key: keyof MockLimits; label: string; hint: string }> = [
  { key: 'ielts_free_trial', label: 'IELTS — bepul sinov', hint: 'Bir martalik, yangilanmaydi' },
  { key: 'ielts_premium_daily_limit', label: 'IELTS — premium kunlik', hint: 'Har kuni yangilanadi' },
  { key: 'cefr_free_trial', label: 'CEFR — bepul sinov', hint: 'Bir martalik, yangilanmaydi' },
  { key: 'cefr_premium_daily_limit', label: 'CEFR — premium kunlik', hint: 'Har kuni yangilanadi' },
];

/** Settings arrive as strings and a blank input yields NaN — neither may reach the API. */
function readLimits(settings: Record<string, any>): MockLimits {
  const out = {} as MockLimits;
  for (const key of MOCK_LIMIT_KEYS) {
    const n = parseInt(String(settings?.[key] ?? ''), 10);
    out[key] = Number.isNaN(n) ? 3 : n;
  }
  return out;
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
  const [primeHour, setPrimeHour] = useState<number>(20);
  const [savingHour, setSavingHour] = useState(false);
  const [freeMinutes, setFreeMinutes] = useState<number>(10);
  const [savingFree, setSavingFree] = useState(false);
  // Mock exam quotas. The "free" numbers are a one-off trial that never refills; the
  // premium ones reset every day at Tashkent midnight.
  const [mockLimits, setMockLimits] = useState<MockLimits>({
    ielts_free_trial: 3,
    ielts_premium_daily_limit: 3,
    cefr_free_trial: 3,
    cefr_premium_daily_limit: 3,
  });
  const [savingMock, setSavingMock] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // AI Settings State
  const [aiEnabled, setAiEnabled] = useState<'true' | 'false'>('true');
  const [openAiKey, setOpenAiKey] = useState('');
  const [openAiModel, setOpenAiModel] = useState('gpt-4o-mini');
  const [openAiGraderModel, setOpenAiGraderModel] = useState('gpt-5.5');
  const [savingAi, setSavingAi] = useState(false);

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
      setPrimeHour(parseInt(res.settings.prime_time_hour || '20', 10));
      setFreeMinutes(parseInt(res.settings.daily_free_minutes ?? '10', 10));
      setAiEnabled(res.settings.ai_enabled === 'false' ? 'false' : 'true');
      setOpenAiKey(res.settings.openai_api_key || '');
      setOpenAiModel(res.settings.openai_model || 'gpt-4o-mini');
      setOpenAiGraderModel(res.settings.openai_grader_model || 'gpt-5.5');
      setMockLimits(readLimits(res.settings));
    } catch {
      // Fallback
    }
  }

  async function saveAiSettings() {
    setSavingAi(true);
    try {
      const payload: any = {
        ai_enabled: aiEnabled,
        openai_model: openAiModel,
        openai_grader_model: openAiGraderModel,
      };
      if (openAiKey && !openAiKey.includes('…') && !openAiKey.includes('•')) {
        payload.openai_api_key = openAiKey;
      }
      const res = await updateAdminSettings(secret, payload);
      if (res.settings) {
        setAiEnabled(res.settings.ai_enabled === 'false' ? 'false' : 'true');
        setOpenAiKey(res.settings.openai_api_key || '');
        setOpenAiModel(res.settings.openai_model || 'gpt-4o-mini');
        setOpenAiGraderModel(res.settings.openai_grader_model || 'gpt-5.5');
      }
      showToast("AI Partner & Examiner sozlamalari muvaffaqiyatli saqlandi!");
    } catch (err: any) {
      showToast(err?.response?.data?.error || err?.message || "AI sozlamalarini saqlashda xatolik.");
    } finally {
      setSavingAi(false);
    }
  }

  const [testingAi, setTestingAi] = useState(false);

  async function handleTestAi() {
    setTestingAi(true);
    try {
      const res = await testAdminAiKey(secret);
      if (res.ok) {
        const info = res.graderModel ? `Chat: ${res.model}, Grader: ${res.graderModel}` : (res.model || 'OK');
        if (res.warning) {
          // Reachable key, unreachable grader: grading still runs, but scores worse.
          showToast(`🟡 ${res.warning}`);
        } else {
          showToast(`🟢 AI Ulanish muvaffaqiyatli! (${info})`);
        }
      } else {
        showToast(`🔴 ${res.error || 'AI ulanishida xatolik'}`);
      }
    } catch (err: any) {
      showToast(`🔴 ${err?.response?.data?.error || err?.message || 'AI testida xatolik'}`);
    } finally {
      setTestingAi(false);
    }
  }

  async function saveHour(h: number) {
    setSavingHour(true);
    try {
      await updateAdminSettings(secret, { prime_time_hour: h });
      setPrimeHour(h);
      showToast(`Prime time ${String(h).padStart(2, '0')}:00 ga o'rnatildi`);
    } catch {
      showToast('Saqlashda xatolik.');
    } finally {
      setSavingHour(false);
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

  async function saveMockLimits() {
    setSavingMock(true);
    try {
      const res = await updateAdminSettings(secret, mockLimits);
      // Echo back what the server stored, so a value it clamped or rejected does not
      // linger in the inputs looking saved.
      if (res.settings) setMockLimits(readLimits(res.settings));
      showToast('Mock imtihon limitlari saqlandi.');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Limitlarni saqlashda xatolik.');
    } finally {
      setSavingMock(false);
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
                Suhbatdosh Boshqaruv Paneli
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
        <Card className="glass-card hover:border-blue-500/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Jami a'zolar</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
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
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Stars — Jami Tushum</CardTitle>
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

        {/* System Prime Time */}
        <Card className="glass-card hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Prime Time Soati</CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 text-primary">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-3xl font-black tracking-tight text-foreground">
              {String(primeHour).padStart(2, '0')}:00
            </div>
            <div className="flex items-center gap-2">
              <select
                value={primeHour}
                onChange={(e) => saveHour(parseInt(e.target.value, 10))}
                disabled={savingHour}
                className="h-7 rounded-lg border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-muted-foreground font-medium">Toshkent vaqti</span>
            </div>
          </CardContent>
        </Card>
      </div>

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
              <Users className="h-4 w-4 text-blue-400" />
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

      {/* Mock Exam Quota Card */}
      <Card className="glass-panel border-border/80">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <GraduationCap className="h-5 w-5 text-sky-400" />
            <div>
              <CardTitle className="text-base font-bold">Mock Imtihon Limitlari</CardTitle>
              <CardDescription className="text-xs">
                IELTS va CEFR mock imtihonlari uchun nechta urinish berilishini belgilang (0-50).
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MOCK_LIMIT_FIELDS.map((field) => (
              <div key={field.key}>
                <label className="text-xs font-medium text-muted-foreground block mb-1">
                  {field.label}
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    value={mockLimits[field.key]}
                    onChange={(e) =>
                      setMockLimits((prev) => ({
                        ...prev,
                        [field.key]: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-24 text-sm font-semibold"
                  />
                  <span className="text-[11px] text-muted-foreground font-medium">
                    ta &middot; {field.hint}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-border/50">
            <Button size="sm" disabled={savingMock} onClick={saveMockLimits}>
              {savingMock ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Partner & Examiner Settings Card */}
      <Card className="glass-panel border-emerald-500/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold">AI Speaking Partner & Examiner Sozlamalari</CardTitle>
                <CardDescription className="text-xs">
                  AI Partner, IELTS va CEFR baholash — hammasi bitta OpenAI kaliti orqali ishlaydi.
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" className="border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 font-bold" disabled={testingAi} onClick={handleTestAi}>
                {testingAi ? 'Tekshirilmoqda...' : '🧪 Ulanishni Sinash'}
              </Button>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold" disabled={savingAi} onClick={saveAiSettings}>
                {savingAi ? 'Saqlanmoqda...' : 'AI Sozlamalarini Saqlash'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* AI Feature Master Switch & Provider Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-border/50">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1.5">AI Xizmatlari Holati (Master Switch):</label>
              <select
                value={aiEnabled}
                onChange={(e) => setAiEnabled(e.target.value as any)}
                className={`w-full h-9 rounded-xl border font-bold px-3 text-xs focus:outline-none focus:ring-1 ${
                  aiEnabled === 'true'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400 focus:ring-emerald-500'
                    : 'border-rose-500/50 bg-rose-500/10 text-rose-400 focus:ring-rose-500'
                }`}
              >
                <option value="true" className="bg-background text-foreground font-semibold">🟢 Yoqilgan (Active)</option>
                <option value="false" className="bg-background text-foreground font-semibold">🔴 O'chirilgan (Disabled)</option>
              </select>
            </div>
          </div>

          {/* OpenAI Settings Block */}
          <div className="space-y-3 p-4 rounded-xl bg-background/50 border border-border/60">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">OpenAI Sozlamalari</h4>
              {openAiKey ? (
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  ✓ Kalit saqlangan ({openAiKey.slice(0, 10)}...)
                </span>
              ) : (
                <span className="text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  Kalit kiritilmagan
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">OpenAI API Key (sk-...):</label>
                <Input
                  type="password"
                  placeholder="sk-proj-..."
                  value={openAiKey}
                  onChange={(e) => setOpenAiKey(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Chat Model (Suhbat):</label>
                <Input
                  type="text"
                  placeholder="gpt-4o-mini"
                  value={openAiModel}
                  onChange={(e) => setOpenAiModel(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Grader Model (Baholash):</label>
                <Input
                  type="text"
                  placeholder="gpt-5.5"
                  value={openAiGraderModel}
                  onChange={(e) => setOpenAiGraderModel(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
