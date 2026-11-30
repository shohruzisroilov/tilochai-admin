import { useEffect, useState } from 'react';
import { Megaphone, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { getAdminSourceStats, type SourceFunnelRow } from '../api/adminApi';

/**
 * Reklama manbalari bo'yicha voronka.
 *
 * Manba havoladagi `src_<kanal>` parametridan olinadi, masalan
 * t.me/tilochaibot?start=src_instagram yoki t.me/tilochaibot/app?startapp=src_instagram.
 * Har bir reklama uchun alohida nom bering, shunda qaysi biri ishlayotgani shu yerda ko'rinadi.
 */
const SOURCE_LABELS: Record<string, string> = {
  organic: "To'g'ridan-to'g'ri",
  referral: 'Do\'st taklifi',
  other: 'Boshqa havola',
  unknown: "Noma'lum (eski a'zolar)",
};

const RANGES = [7, 30, 90];

function pct(part: number, whole: number) {
  if (!whole) return '—';
  return `${Math.round((part / whole) * 100)}%`;
}

export default function SourceFunnelCard({ token }: { token: string }) {
  const [days, setDays] = useState(30);
  const [rows, setRows] = useState<SourceFunnelRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);
    try {
      const res = await getAdminSourceStats(token, days);
      setRows(res.sources || []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, days]);

  return (
    <Card className="glass-card">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-base font-bold">Reklama manbalari</CardTitle>
            <CardDescription className="text-xs">
              Havolaga <code>?start=src_kanal</code> qo'shing (masalan <code>src_instagram</code>), natija shu yerda chiqadi.
            </CardDescription>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {RANGES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`h-8 px-2.5 rounded-md text-xs font-bold border transition-colors ${
                days === d ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground'
              }`}
            >
              {d} kun
            </button>
          ))}
          <button
            type="button"
            onClick={load}
            aria-label="Yangilash"
            className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-border text-muted-foreground"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-xs text-destructive">Ma'lumotni yuklab bo'lmadi. Qayta urinib ko'ring.</p>
        ) : rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">{loading ? 'Yuklanmoqda…' : "Bu davrda yangi a'zo yo'q."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Manba</th>
                  <th className="py-2 px-2 font-semibold text-right">Keldi</th>
                  <th className="py-2 px-2 font-semibold text-right">Ro'yxatdan o'tdi</th>
                  <th className="py-2 px-2 font-semibold text-right">Gaplashdi</th>
                  <th className="py-2 pl-2 font-semibold text-right">Premium</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.source} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-3 font-bold text-foreground">{SOURCE_LABELS[r.source] || r.source}</td>
                    <td className="py-2 px-2 text-right tabular-nums">{r.signups}</td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {r.onboarded} <span className="text-muted-foreground">({pct(r.onboarded, r.signups)})</span>
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {r.talked} <span className="text-muted-foreground">({pct(r.talked, r.signups)})</span>
                    </td>
                    <td className="py-2 pl-2 text-right tabular-nums">
                      {r.premium} <span className="text-muted-foreground">({pct(r.premium, r.signups)})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
