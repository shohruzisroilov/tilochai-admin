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
  Key,
  Star,
  Sparkles,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  getAdminStats,
  getAdminSettings,
  updateAdminSettings,
  testAdminAiKey,
  getAdminAiModels,
} from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';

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
  });
  const [loading, setLoading] = useState(false);
  const [primeHour, setPrimeHour] = useState<number>(20);
  const [savingHour, setSavingHour] = useState(false);
  const [freeMinutes, setFreeMinutes] = useState<number>(10);
  const [savingFree, setSavingFree] = useState(false);
  const [ieltsPremiumLimit, setIeltsPremiumLimit] = useState<number>(5);
  const [savingIeltsPremium, setSavingIeltsPremium] = useState(false);
  const [ieltsLimit, setIeltsLimit] = useState<number>(3);
  const [savingIelts, setSavingIelts] = useState(false);
  const [aiKey, setAiKey] = useState<any>(null);
  const [keyInput, setKeyInput] = useState('');
  const [modelInput, setModelInput] = useState('');
  const [savingKey, setSavingKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [models, setModels] = useState<string[] | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);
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
      setStats(res.stats);
    } catch {
      showToast('Statistikalarni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchSettings() {
    try {
      const res = await getAdminSettings(secret);
      setPrimeHour(parseInt(res.settings.prime_time_hour || '20', 10));
      setFreeMinutes(parseInt(res.settings.daily_free_minutes ?? '10', 10));
      setIeltsPremiumLimit(parseInt(res.settings.ielts_premium_daily_limit ?? '5', 10));
      setIeltsLimit(parseInt(res.settings.ielts_free_trial ?? '3', 10));
      setAiKey(res.ai ?? null);
      setModelInput(res.settings.gemini_model ?? '');
    } catch {
      // Fallback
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
      showToast(val === 0 ? 'Kunlik limit olib tashlandi' : `Kunlik limit ${val} daqiqa`);
    } catch {
      showToast('Saqlashda xatolik.');
    } finally {
      setSavingFree(false);
    }
  }

  async function saveIeltsPremiumLimit(val: number) {
    setSavingIeltsPremium(true);
    try {
      await updateAdminSettings(secret, { ielts_premium_daily_limit: val });
      setIeltsPremiumLimit(val);
      showToast(`Premium mock limiti: kuniga ${val} ta`);
    } catch {
      showToast('Saqlashda xatolik.');
    } finally {
      setSavingIeltsPremium(false);
    }
  }

  async function saveIeltsLimit(val: number) {
    setSavingIelts(true);
    try {
      await updateAdminSettings(secret, { ielts_free_trial: val });
      setIeltsLimit(val);
      showToast(val === 0 ? "IELTS mock o'chirildi" : `Bepul sinov: umriga ${val} ta`);
    } catch {
      showToast('Saqlashda xatolik.');
    } finally {
      setSavingIelts(false);
    }
  }

  async function saveAiKey(override?: string) {
    const value = (typeof override === 'string' ? override : keyInput).trim();
    setSavingKey(true);
    try {
      const res = await updateAdminSettings(secret, { gemini_api_key: value });
      setAiKey(res.ai ?? null);
      setKeyInput('');
      showToast(value ? 'Kalit saqlandi' : "Kalit o'chirildi");
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Saqlashda xatolik.');
    } finally {
      setSavingKey(false);
    }
  }

  async function saveAiModel() {
    setSavingKey(true);
    try {
      const res = await updateAdminSettings(secret, { gemini_model: modelInput.trim() });
      setAiKey(res.ai ?? null);
      setModelInput(res.settings.gemini_model ?? '');
      showToast(`Model: ${res.ai?.model ?? 'standart'}`);
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Saqlashda xatolik.');
    } finally {
      setSavingKey(false);
    }
  }

  async function loadModels() {
    setLoadingModels(true);
    try {
      const res = await getAdminAiModels(secret);
      if (res.ok) {
        setModels(res.models);
        showToast(`${res.models.length} ta model topildi`);
      } else {
        showToast(res.error || "Ro'yxatni olib bo'lmadi");
      }
    } catch (err: any) {
      showToast(err?.response?.data?.error || "Ro'yxatni olib bo'lmadi");
    } finally {
      setLoadingModels(false);
    }
  }

  async function testAiKey() {
    setTestingKey(true);
    try {
      const res = await testAdminAiKey(secret);
      if (res.ok) {
        showToast(res.sample ? `${res.model} ishlayapti — "${res.sample}"` : `Kalit ishlayapti (${res.model})`);
        fetchSettings();
      } else {
        showToast(res.error || 'Kalit ishlamadi');
        fetchSettings();
      }
    } catch (err: any) {
      showToast(err?.response?.data?.error || "Tekshirib bo'lmadi.");
    } finally {
      setTestingKey(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Notification Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium shadow-lg animate-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-card to-card p-6 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Xush kelibsiz, Admin!
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Suhbatdosh ilovasining statistikasi va faolligini ushbu dashboard orqali kuzatib boring.
            </p>
          </div>
          <Button
            variant="outline"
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

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Users */}
        <Card className="bg-card/90 border-border hover:border-primary/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Jami a'zolar</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black tracking-tight">{stats.totalUsers}</div>
          </CardContent>
        </Card>

        {/* Online Users */}
        <Card className="bg-card/90 border-border hover:border-emerald-500/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hozir online</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black tracking-tight text-emerald-400">{stats.onlineUsers}</div>
          </CardContent>
        </Card>

        {/* Premium Users */}
        <Card className="bg-card/90 border-border hover:border-amber-500/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Premium a'zolar</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
              <Rocket className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black tracking-tight text-amber-400">{stats.premiumUsers}</div>
          </CardContent>
        </Card>

        {/* Total Sessions */}
        <Card className="bg-card/90 border-border hover:border-purple-500/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Jami suhbatlar</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
              <MessageSquare className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black tracking-tight text-purple-400">{stats.totalSessions}</div>
          </CardContent>
        </Card>

        {/* Open Reports */}
        <Card
          className={`bg-card/90 border-border cursor-pointer transition-all hover:shadow-md ${
            stats.openReports > 0 ? 'border-destructive/60 bg-destructive/5' : 'hover:border-destructive/40'
          }`}
          onClick={() => navigate('/reports')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Ochiq shikoyatlar</CardTitle>
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stats.openReports > 0 ? 'bg-destructive/20 text-destructive' : 'bg-muted text-muted-foreground'}`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-black tracking-tight ${stats.openReports > 0 ? 'text-destructive' : ''}`}>
              {stats.openReports}
            </div>
          </CardContent>
        </Card>

        {/* Blocked Users */}
        <Card className="bg-card/90 border-border hover:border-rose-500/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Botni bloklaganlar</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400">
              <UserX className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black tracking-tight text-rose-400">{stats.blockedUsers}</div>
            {stats.totalUsers > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                bazaning <span className="font-semibold text-foreground">{Math.round((stats.blockedUsers / stats.totalUsers) * 100)}%</span> (maqsad: &lt;15%)
              </p>
            )}
          </CardContent>
        </Card>

        {/* Daily Free Limit */}
        <Card className="bg-card/90 border-border hover:border-amber-500/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Kunlik bepul limit</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-black tracking-tight text-amber-400">
              {freeMinutes === 0 ? 'Cheksiz' : `${freeMinutes} min`}
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={1440}
                value={freeMinutes}
                onChange={(e) => setFreeMinutes(parseInt(e.target.value, 10) || 0)}
                className="w-20 h-7 text-xs"
              />
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={savingFree} onClick={() => saveFreeMinutes(freeMinutes)}>
                Saqlash
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Telegram Stars Total */}
        <Card className="bg-card/90 border-border hover:border-yellow-500/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stars — jami</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-yellow-500/10 text-yellow-400">
              <Star className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black tracking-tight text-yellow-400">
              ⭐ {stats.starsTotal ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.paymentsTotal ?? 0} ta to'lov bajarildi
            </p>
          </CardContent>
        </Card>

        {/* Prime time */}
        <Card className="bg-card/90 border-border hover:border-primary/40 transition-all shadow-sm hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Prime time voborish vaqti</CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Clock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-2xl font-black tracking-tight">
              {String(primeHour).padStart(2, '0')}:00
            </div>
            <div className="flex items-center gap-2">
              <select
                value={primeHour}
                onChange={(e) => saveHour(parseInt(e.target.value, 10))}
                disabled={savingHour}
                className="h-7 rounded-md border border-input bg-background/50 px-2 text-xs text-foreground focus:outline-none"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
              <span className="text-xs text-muted-foreground">Toshkent</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gemini AI Settings Card */}
      <Card className="bg-card/80 border-border">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-primary" />
            <CardTitle>Gemini AI Sozlamalari</CardTitle>
          </div>
          <CardDescription>
            {aiKey?.configured
              ? `Manba: ${aiKey.source === 'panel' ? 'admin panel' : '.env fayli'} · Model: ${aiKey.model}`
              : "Kalitsiz IELTS mock ilovada umuman ko'rinmaydi"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              type="password"
              value={keyInput}
              placeholder={aiKey?.configured ? 'Yangi API kalit...' : 'AIzaSy...'}
              onChange={(e) => setKeyInput(e.target.value)}
              className="max-w-xs"
            />
            <Button size="sm" onClick={() => saveAiKey()} disabled={savingKey || !keyInput.trim()}>
              {savingKey ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Kalitni Saqlash'}
            </Button>
            <Button size="sm" variant="outline" onClick={testAiKey} disabled={testingKey || !aiKey?.configured}>
              {testingKey ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Tekshirish'}
            </Button>
            {aiKey?.source === 'panel' && (
              <Button size="sm" variant="destructive" onClick={() => saveAiKey('')} disabled={savingKey}>
                <Trash2 className="h-4 w-4 mr-1" /> O'chirish
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
            <Input
              value={modelInput}
              placeholder="gemini-1.5-flash"
              onChange={(e) => setModelInput(e.target.value)}
              className="max-w-xs"
            />
            <Button size="sm" variant="secondary" onClick={saveAiModel} disabled={savingKey}>
              Modelni saqlash
            </Button>
            <Button size="sm" variant="outline" onClick={loadModels} disabled={loadingModels || !aiKey?.configured}>
              {loadingModels ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Modellarni ko\'rish'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
