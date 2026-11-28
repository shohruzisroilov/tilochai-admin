import React, { useState, useEffect } from 'react';
import {
  KeyRound,
  Bot,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Save,
  Eye,
  EyeOff,
  Sliders,
  Volume2,
  Clock,
  Zap,
} from 'lucide-react';
import {
  getAdminSettings,
  updateAdminSettings,
  testAdminAiKey,
} from '../api/adminApi';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';

interface AdminSettingsProps {
  secret: string;
}

export default function AdminSettings({ secret }: AdminSettingsProps) {
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // AI Info from backend
  const [aiInfo, setAiInfo] = useState<{
    configured: boolean;
    source: 'panel' | 'env' | null;
    masked: string;
    model: string;
    graderModel: string;
    lastError: any;
  } | null>(null);

  // Settings values
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  const [aiEnabled, setAiEnabled] = useState(true);
  const [openaiModel, setOpenaiModel] = useState('gpt-4o-mini');
  const [openaiTtsVoice, setOpenaiTtsVoice] = useState('alloy');
  const [openaiTranscribeModel, setOpenaiTranscribeModel] = useState('whisper-1');
  const [dailyFreeMinutes, setDailyFreeMinutes] = useState(15);
  const [primeTimeHour, setPrimeTimeHour] = useState(20);

  // Test AI result
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message?: string;
    chat?: any;
    grader?: any;
    testedAt?: string;
  } | null>(null);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }

  useEffect(() => {
    fetchSettings();
  }, [secret]);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await getAdminSettings(secret);
      if (res?.ai) {
        setAiInfo(res.ai);
      }
      if (res?.settings) {
        const s = res.settings;
        setAiEnabled(s.ai_enabled !== 'false');
        setOpenaiModel(s.openai_model || 'gpt-4o-mini');
        setOpenaiTtsVoice(s.openai_tts_voice || 'alloy');
        setOpenaiTranscribeModel(s.openai_transcribe_model || 'whisper-1');
        setDailyFreeMinutes(parseInt(s.daily_free_minutes ?? '15', 10));
        setPrimeTimeHour(parseInt(s.prime_time_hour ?? '20', 10));
      }
    } catch {
      showToast('Sozlamalarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveKey() {
    if (!apiKeyInput.trim()) {
      showToast('Iltimos, OpenAI API kalitini kiriting');
      return;
    }
    setSavingKey(true);
    try {
      const res = await updateAdminSettings(secret, {
        openai_api_key: apiKeyInput.trim(),
      });
      if (res?.ai) setAiInfo(res.ai);
      setApiKeyInput('');
      setTestResult(null);
      showToast('✅ OpenAI API kaliti muvaffaqiyatli saqlandi!');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Kalitni saqlashda xatolik yuz berdi');
    } finally {
      setSavingKey(false);
    }
  }

  async function handleTestAi() {
    setTestingAi(true);
    setTestResult(null);
    try {
      const res = await testAdminAiKey(secret);
      const chatInfo = res?.chat || (res?.model ? { model: res.model, latencyMs: res.latencyMs ?? 0 } : undefined);
      setTestResult({
        ok: Boolean(res?.ok),
        message: res?.ok ? 'Aloqa muvaffaqiyatli o‘rnatildi' : (res?.error || 'Ulanishda xatolik'),
        chat: chatInfo,
        grader: res?.grader,
        testedAt: new Date().toLocaleTimeString(),
      });
      if (res?.ok) {
        showToast('✅ OpenAI aloqasi muvaffaqiyatli tekshirildi!');
      } else {
        showToast('⚠️ ' + (res?.error || 'OpenAI xatosi qaytdi'));
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'OpenAI serveriga ulanib bo‘lmadi';
      setTestResult({
        ok: false,
        message: msg,
        testedAt: new Date().toLocaleTimeString(),
      });
      showToast('❌ ' + msg);
    } finally {
      setTestingAi(false);
    }
  }

  async function handleSaveConfig() {
    setSavingConfig(true);
    try {
      await updateAdminSettings(secret, {
        ai_enabled: aiEnabled ? 'true' : 'false',
        openai_model: openaiModel.trim(),
        openai_tts_voice: openaiTtsVoice,
        openai_transcribe_model: openaiTranscribeModel.trim(),
        daily_free_minutes: Number(dailyFreeMinutes),
        prime_time_hour: Number(primeTimeHour),
      });
      showToast('✅ Barcha sozlamalar muvaffaqiyatli saqlandi!');
      await fetchSettings();
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Sozlamalarni saqlashda xatolik');
    } finally {
      setSavingConfig(false);
    }
  }

  const VOICES = ['alloy', 'ash', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'];
  const MODELS = ['gpt-4o', 'gpt-4o-mini', 'chatgpt-4o-latest'];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-semibold shadow-2xl animate-in slide-in-from-top-2 border border-primary-foreground/20 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 via-card/80 to-card p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary/20 text-primary border border-primary/30">
                <Sliders className="h-5 w-5" />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                Tizim va AI Sozlamalari
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl">
              OpenAI API kalitini boshqaring, AI Speaking Partner parametrlarini sozlang va foydalanuvchilar limitlarini belgilang.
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

      {/* ── CARD 1: OPENAI API KEY ── */}
      <Card className="border-border/80 bg-card/60 backdrop-blur-sm shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold">OpenAI API Kaliti (API Key)</CardTitle>
                <CardDescription className="text-xs">
                  AI Voice Partner, Whisper transkripsiyasi va nutq sintezi (TTS) uchun kalit
                </CardDescription>
              </div>
            </div>

            {/* Current Status Badge */}
            {aiInfo?.configured ? (
              <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 flex items-center gap-1.5 py-1 px-3">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Faol ({aiInfo.masked || 'Ulangan'})</span>
              </Badge>
            ) : (
              <Badge variant="outline" className="border-rose-500/40 bg-rose-500/10 text-rose-400 flex items-center gap-1.5 py-1 px-3">
                <XCircle className="h-3.5 w-3.5" />
                <span>Kalit kiritilmagan</span>
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs text-muted-foreground flex items-center justify-between">
            <span>
              Hozirgi holat:{' '}
              <strong className="text-foreground">
                {aiInfo?.configured
                  ? `Ulangan (${aiInfo.source === 'panel' ? 'Admin paneldan saqlangan' : 'Environment o‘zgaruvchisidan'})`
                  : 'OpenAI kaliti yo‘q. Foydalanuvchilar botda AI partnerni ishlata olmaydi.'}
              </strong>
            </span>
            {aiInfo?.masked && (
              <code className="px-2 py-0.5 rounded bg-background border font-mono text-[11px] text-primary">
                {aiInfo.masked}
              </code>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Input
                type={showApiKey ? 'text' : 'password'}
                placeholder="sk-proj-..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
              >
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <Button
              onClick={handleSaveKey}
              disabled={savingKey || !apiKeyInput.trim()}
              className="font-bold flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              <span>{savingKey ? 'Saqlanmoqda…' : 'Kalitni Saqlash'}</span>
            </Button>

            <Button
              variant="outline"
              onClick={handleTestAi}
              disabled={testingAi || !aiInfo?.configured}
              title={!aiInfo?.configured ? 'Avval API kalitni saqlang, keyin aloqani tekshiring' : 'Saqlangan OpenAI kalitini tekshirish'}
              className="border-primary/40 hover:bg-primary/10 font-semibold flex items-center gap-2"
            >
              <Zap className={`h-4 w-4 text-primary ${testingAi ? 'animate-bounce' : ''}`} />
              <span>{testingAi ? 'Tekshirilmoqda…' : 'Aloqani Tekshirish'}</span>
            </Button>
          </div>

          {/* Test connection report */}
          {testResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs animate-in fade-in ${
                testResult.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  {testResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {testResult.message}
                </span>
                <span className="text-[11px] opacity-75">{testResult.testedAt}</span>
              </div>
              {testResult.chat && (
                <div className="mt-1 text-[11px] opacity-90">
                  Model: <code>{testResult.chat.model}</code> · Javob vaqti: {testResult.chat.latencyMs}ms
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── CARD 2: AI SPEAKING PARTNER PARAMS ── */}
      <Card className="border-border/80 bg-card/60 backdrop-blur-sm shadow-md">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold">AI Speaking Partner Konfiguratsiyasi</CardTitle>
              <CardDescription className="text-xs">
                Ovozli suhbat modeli, nutq ovozi (TTS) va transkripsiya modellari
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* AI Partner Active Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card">
            <div>
              <p className="text-sm font-semibold text-foreground">AI Speaking Partner Funksiyasi</p>
              <p className="text-xs text-muted-foreground">
                Yoqilsa, foydalanuvchilar ilovada "AI Speaking Partner" kartasi orqali ovozli mashq qila olishadi
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAiEnabled(!aiEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                aiEnabled ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  aiEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* OpenAI Model */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">OpenAI Chat Modeli</label>
              <div className="flex gap-2">
                <Input
                  value={openaiModel}
                  onChange={(e) => setOpenaiModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                  className="font-mono text-xs"
                />
              </div>
              <div className="flex gap-1.5 mt-1">
                {MODELS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setOpenaiModel(m)}
                    className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                      openaiModel === m
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* TTS Voice */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-primary" />
                <span>AI Suhbatdosh Ovozi (TTS Voice)</span>
              </label>
              <select
                value={openaiTtsVoice}
                onChange={(e) => setOpenaiTtsVoice(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {VOICES.map((v) => (
                  <option key={v} value={v}>
                    {v.toUpperCase()} {v === 'alloy' ? '(Tavsiya etiladi)' : ''}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                Tanlangan ovoz: <strong className="text-foreground">{openaiTtsVoice}</strong>
              </p>
            </div>

            {/* Transcribe Model */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Transkripsiya Modeli (Whisper)</label>
              <Input
                value={openaiTranscribeModel}
                onChange={(e) => setOpenaiTranscribeModel(e.target.value)}
                placeholder="whisper-1"
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground">Ovozni matnga aylantirish modeli (default: whisper-1)</p>
            </div>

            {/* Prime Time */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span>Prime Time Soati (0 - 23)</span>
              </label>
              <Input
                type="number"
                min={0}
                max={23}
                value={primeTimeHour}
                onChange={(e) => setPrimeTimeHour(parseInt(e.target.value || '20', 10))}
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">Trafik eng qizg'in bo'ladigan soat (masalan: 20:00)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── CARD 3: USAGE & FREE LIMITS ── */}
      <Card className="border-border/80 bg-card/60 backdrop-blur-sm shadow-md">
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
                Hozirgi belgilangan: <strong className="text-primary font-bold">{dailyFreeMinutes} daqiqa</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={1440}
                value={dailyFreeMinutes}
                onChange={(e) => setDailyFreeMinutes(parseInt(e.target.value || '15', 10))}
                className="w-24 text-center font-bold text-sm"
              />
              <span className="text-xs text-muted-foreground">daqiqa</span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveConfig}
              disabled={savingConfig}
              className="font-bold flex items-center gap-2 px-6"
            >
              <Save className="h-4 w-4" />
              <span>{savingConfig ? 'Saqlanmoqda…' : 'Barcha Sozlamalarni Saqlash'}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
