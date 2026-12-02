import { useState, useEffect } from 'react';
import { Sparkles, RefreshCw, Save, Sliders, Clock } from 'lucide-react';
import { getAdminSettings, updateAdminSettings } from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useToast } from '../hooks/useToast';

interface AdminSettingsProps {
  secret: string;
}

/**
 * Tizim sozlamalari: kunlik bepul limit va prime time soati.
 * AI suhbatdosh (OpenAI kaliti, modellar, ovozlar) 2026-12-01 da butunlay olib tashlangan.
 */
export default function AdminSettings({ secret }: AdminSettingsProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast: toastMessage, showToast } = useToast();
  const [dailyFreeMinutes, setDailyFreeMinutes] = useState('15');
  const [primeTimeHour, setPrimeTimeHour] = useState('20');

  useEffect(() => {
    fetchSettings();
  }, [secret]);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await getAdminSettings(secret);
      if (res?.settings) {
        const s = res.settings;
        setDailyFreeMinutes(String(s.daily_free_minutes ?? 15));
        setPrimeTimeHour(String(s.prime_time_hour ?? 20));
      }
    } catch {
      showToast('Sozlamalarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    const freeMinTrimmed = dailyFreeMinutes.trim();
    const freeMin = Number(freeMinTrimmed);
    if (!freeMinTrimmed || !Number.isInteger(freeMin) || freeMin < 0 || freeMin > 1440) {
      showToast('Kunlik bepul limit 0 dan 1440 gacha butun son bo\'lishi kerak');
      return;
    }

    const primeTrimmed = primeTimeHour.trim();
    const primeHr = Number(primeTrimmed);
    if (!primeTrimmed || !Number.isInteger(primeHr) || primeHr < 0 || primeHr > 23) {
      showToast('Prime time soati 0 dan 23 gacha butun son bo\'lishi kerak');
      return;
    }

    setSaving(true);
    try {
      await updateAdminSettings(secret, {
        daily_free_minutes: freeMin,
        prime_time_hour: primeHr,
      });
      showToast('✅ Sozlamalar saqlandi!');
      await fetchSettings();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Sozlamalarni saqlashda xatolik');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-brand text-primary-foreground px-4 py-3 text-sm font-semibold shadow-lg animate-in slide-in-from-top-2 border border-primary-foreground/20 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-card p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
                <Sliders className="h-5 w-5" />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Tizim Sozlamalari</h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl">
              Bepul foydalanuvchilar limitini va prime time soatini belgilang.
            </p>
          </div>
          <Button
            variant="outline"
            className="border-primary/30 hover:bg-primary/10 shadow-sm"
            onClick={fetchSettings}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </Button>
        </div>
      </div>

      <Card className="border-border bg-card shadow-md">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">Kunlik Suhbat Cheklovlari (Free Daily Minutes)</CardTitle>
              <CardDescription className="text-xs">
                Bepul foydalanuvchilar har kuni necha daqiqa gaplasha olishini belgilang
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-3.5 rounded-xl border border-border/70 bg-card">
            <div>
              <p className="text-sm font-semibold text-foreground">Kunlik Bepul Suhbat Limiti</p>
              <p className="text-xs text-muted-foreground">
                Hozirgi belgilangan: <strong className="text-primary font-bold">{dailyFreeMinutes || '—'} daqiqa</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={1440}
                value={dailyFreeMinutes}
                onChange={(e) => setDailyFreeMinutes(e.target.value)}
                className="w-24 text-center font-bold text-sm"
              />
              <span className="text-xs text-muted-foreground">daqiqa</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-3.5 rounded-xl border border-border/70 bg-card">
            <div>
              <p className="text-sm font-semibold text-foreground">Prime Time Soati (0 - 23)</p>
              <p className="text-xs text-muted-foreground">Trafik eng qizg'in bo'ladigan soat (masalan: 20:00)</p>
            </div>
            <Input
              type="number"
              min={0}
              max={23}
              value={primeTimeHour}
              onChange={(e) => setPrimeTimeHour(e.target.value)}
              className="w-24 text-center font-bold text-sm"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleSave} disabled={saving} className="font-bold flex items-center gap-2 px-6">
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saqlanmoqda…' : 'Sozlamalarni Saqlash'}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
