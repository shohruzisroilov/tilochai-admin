import { useEffect, useMemo, useState } from 'react';
import { Copy, RefreshCw, Sparkles } from 'lucide-react';
import { getAdminGrowth, getAdminSourceStats, AdminGrowthStats, SourceFunnelRow } from '../api/adminApi';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useToast } from '../hooks/useToast';

/**
 * O'sish sahifasi (strategiya hisoboti, 2026-12-11). Ikki maqsad:
 *
 * 1. Qaror uchun raqamlar: D1/D7/D30 retention, 24 soatlik aktivatsiya, suhbat davomiyligi
 *    taqsimoti va Speaking Hour (20:00) da sherik topish darajasi. 90 kunlik reja metrikalari shular.
 * 2. Online ambassadorlar (markazlarga borish o'rniga, egasi qarori 2026-12-11): o'qituvchi yoki
 *    faol o'quvchi uchun shaxsiy havola `src_amb_<ism>`. Kelgan odamlar mavjud reklama manbasi
 *    mexanizmi orqali (users.acquisition_source) shu nom bilan yoziladi, natijasi pastdagi jadvalda.
 *    Mukofot (bepul VIP) Foydalanuvchilar sahifasidan qo'lda beriladi; pullik foiz — egasi qarori.
 */

const BOT_USERNAME = 'tilochaibot';
const AMB_PREFIX = 'amb_';

function pctText(pct: number | null | undefined, eligible?: number): string {
  if (pct === null || pct === undefined) return '—';
  return eligible !== undefined ? `${pct}% (${eligible} kishidan)` : `${pct}%`;
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[ʻʼ'`’]/g, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40 - AMB_PREFIX.length);
}

export default function AdminGrowth({ secret }: { secret: string }) {
  const [growth, setGrowth] = useState<AdminGrowthStats | null>(null);
  const [sources, setSources] = useState<SourceFunnelRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const { toast: toastMessage, showToast } = useToast();

  async function load(): Promise<boolean> {
    setLoading(true);
    try {
      const [g, s] = await Promise.all([getAdminGrowth(secret), getAdminSourceStats(secret, 90)]);
      setGrowth(g);
      setSources(s.sources || []);
      return true;
    } catch {
      showToast("Ma'lumotlarni yuklashda xatolik.");
      return false;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secret]);

  const slug = slugify(name);
  const link = slug ? `https://t.me/${BOT_USERNAME}?start=src_${AMB_PREFIX}${slug}` : '';

  const ambassadors = useMemo(() => sources.filter((r) => r.source.startsWith(AMB_PREFIX)), [sources]);
  const otherSources = useMemo(() => sources.filter((r) => !r.source.startsWith(AMB_PREFIX)), [sources]);

  const r = growth?.retention;
  const d = growth?.durations || {};
  const total = d.total || 0;
  const share = (n?: number) => (total > 0 ? `${Math.round(((n || 0) / total) * 100)}%` : '—');

  const sourceTable = (rows: SourceFunnelRow[], empty: string) =>
    rows.length === 0 ? (
      <p className="text-sm text-muted-foreground">{empty}</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground border-b border-border">
              <th className="py-2 pr-3 font-medium">Manba</th>
              <th className="py-2 pr-3 font-medium text-right">Kirgan</th>
              <th className="py-2 pr-3 font-medium text-right">Onboarding</th>
              <th className="py-2 pr-3 font-medium text-right">Gaplashgan</th>
              <th className="py-2 font-medium text-right">Premium</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.source} className="border-b border-border/50">
                <td className="py-2 pr-3 font-medium">{row.source}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{row.signups}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{row.onboarded}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{row.talked}</td>
                <td className="py-2 text-right tabular-nums">{row.premium}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-brand text-primary-foreground px-4 py-3 text-sm font-semibold shadow-lg border border-primary-foreground/20 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Retention, Speaking Hour va ambassadorlar (faqat odam bilan suhbatlar)</p>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => { if (await load()) showToast('Yangilandi'); }}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Yangilash
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'D1 retention', value: pctText(r?.d1.pct, r?.d1.eligible), hint: 'ertasi kuni gaplashgan · maqsad 30%+' },
          { label: 'D7 retention', value: pctText(r?.d7.pct, r?.d7.eligible), hint: '7–13-kunlar · maqsad 20%+' },
          { label: 'D30 retention', value: pctText(r?.d30.pct, r?.d30.eligible), hint: '30–36-kunlar · maqsad 10%+' },
          { label: 'Aktivatsiya', value: pctText(r?.activation.pct, r?.activation.eligible), hint: '24 soatda 5+ daqiqa · maqsad 40%+' },
        ].map((m) => (
          <Card key={m.label} className="glass-card">
            <CardContent className="p-5 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">{m.label}</span>
              <span className="text-2xl font-bold tabular-nums">{m.value}</span>
              <span className="text-xs text-muted-foreground">{m.hint}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Suhbat davomiyligi (30 kun)</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              {`Jami ${total} ta suhbat · mediana ${Math.round((d.median_sec || 0) / 60)} daq · haftalik faol ${growth?.active.wau ?? '—'} · 7 kunda yangi ${growth?.active.new_7d ?? '—'}`}
            </p>
            {[
              ['1 daqiqadan kam', d.under_1],
              ['1–3 daqiqa', d.m1_3],
              ['3–10 daqiqa', d.m3_10],
              ['10+ daqiqa', d.over_10],
            ].map(([label, n]) => (
              <div key={label as string} className="flex items-center justify-between border-b border-border/50 py-1.5">
                <span>{label}</span>
                <span className="tabular-nums font-semibold">{`${n || 0} · ${share(n as number)}`}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Speaking Hour (20:00–21:00, 14 kun)</CardTitle></CardHeader>
          <CardContent className="text-sm">
            {(growth?.speakingHour || []).length === 0 ? (
              <p className="text-muted-foreground">Hali ma'lumot yo'q. Maqsad: har kuni 10+ qidiruvchi, 70%+ sherik topadi.</p>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="text-left text-muted-foreground border-b border-border">
                    <th className="py-1.5 font-medium">Kun</th>
                    <th className="py-1.5 font-medium text-right">Qidirgan</th>
                    <th className="py-1.5 font-medium text-right">Topgan</th>
                    <th className="py-1.5 font-medium text-right">Daraja</th>
                  </tr>
                </thead>
                <tbody>
                  {growth!.speakingHour.map((h) => (
                    <tr key={h.day} className="border-b border-border/50">
                      <td className="py-1.5">{h.day}</td>
                      <td className="py-1.5 text-right tabular-nums">{h.searching}</td>
                      <td className="py-1.5 text-right tabular-nums">{h.matched}</td>
                      <td className="py-1.5 text-right tabular-nums">{h.matchRate === null ? '—' : `${h.matchRate}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Ambassadorlar</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">
            O'qituvchi yoki faol o'quvchiga shaxsiy havola bering. U havolani o'z kanali, guruhi yoki Instagram'iga
            qo'yadi. Kim qancha odam olib kelgani pastdagi jadvalda (90 kun). Mukofot (bepul VIP) —
            Foydalanuvchilar sahifasidan.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ism yoki kanal, masalan: aziza_ielts"
              aria-label="Ambassador nomi"
              maxLength={40}
            />
            <Button
              disabled={!link}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  showToast('Havola nusxalandi');
                } catch {
                  showToast('Nusxalab bo\'lmadi, qo\'lda belgilang');
                }
              }}
            >
              <Copy className="h-4 w-4 mr-2" />
              Nusxalash
            </Button>
          </div>
          {link && <code className="block break-all rounded-lg bg-muted px-3 py-2 text-xs">{link}</code>}
          {sourceTable(ambassadors, "Hali ambassador orqali kelganlar yo'q.")}
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader><CardTitle className="text-base">Boshqa manbalar (90 kun)</CardTitle></CardHeader>
        <CardContent>{sourceTable(otherSources, "Ma'lumot yo'q.")}</CardContent>
      </Card>
    </div>
  );
}
