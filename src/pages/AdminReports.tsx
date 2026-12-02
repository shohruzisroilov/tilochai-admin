import { useState, useEffect } from 'react';
import { RefreshCw, Ban, CheckCircle, EyeOff, Trash2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAdminReports, dismissAdminReport, banAdminUser, unbanAdminUser, deleteAdminUser } from '../api/adminApi';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useToast } from '../hooks/useToast';

interface AdminReportsProps {
  secret: string;
}

const REASON_LABEL: Record<string, string> = {
  inappropriate: 'Nomaqbul xatti-harakat',
  harassment: 'Tahqirlash / haqorat',
  spam: 'Spam / reklama',
  fake: 'Soxta profil',
  other: 'Boshqa',
};

export default function AdminReports({ secret }: AdminReportsProps) {
  const [reports, setReports] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('open');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const { toast: toastMessage, showToast } = useToast();

  useEffect(() => {
    fetchReports(page, pageSize, statusFilter);
  }, [page, pageSize, statusFilter, secret]);

  async function fetchReports(p: number, ps: number, status: string) {
    setLoading(true);
    try {
      const res = await getAdminReports(secret, p, ps, status === 'all' ? '' : status);
      setReports(res.reports || []);
      setTotal(res.total || 0);
    } catch {
      showToast('Shikoyatlarni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  }

  async function handleBan(record: any) {
    if (record.reported_telegram_id == null) {
      showToast("Foydalanuvchi ma'lumoti topilmadi.");
      return;
    }
    if (!window.confirm(`${record.reported_name || 'Foydalanuvchi'}ni ban qilmoqchimisiz?`)) return;
    setActionLoading(record.id);
    try {
      await banAdminUser(secret, record.reported_telegram_id);
      showToast(`${record.reported_name || 'Foydalanuvchi'} ban qilindi.`);
      fetchReports(page, pageSize, statusFilter);
      window.dispatchEvent(new Event('admin:refresh-counts'));
    } catch {
      showToast('Ban qilishda xatolik.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleUnban(record: any) {
    if (record.reported_telegram_id == null) {
      showToast("Foydalanuvchi ma'lumoti topilmadi.");
      return;
    }
    setActionLoading(record.id);
    try {
      await unbanAdminUser(secret, record.reported_telegram_id);
      showToast('Ban olib tashlandi.');
      fetchReports(page, pageSize, statusFilter);
    } catch {
      showToast('Ban olib tashlashda xatolik.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDismiss(record: any) {
    setActionLoading(record.id);
    try {
      await dismissAdminReport(secret, record.id);
      showToast('Shikoyat rad etildi.');
      fetchReports(page, pageSize, statusFilter);
      window.dispatchEvent(new Event('admin:refresh-counts'));
    } catch {
      showToast('Amalda xatolik.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDelete(record: any) {
    if (record.reported_telegram_id == null) {
      showToast("Foydalanuvchi ma'lumoti topilmadi.");
      return;
    }
    if (!window.confirm(`${record.reported_name || 'Foydalanuvchi'}ni butunlay o'chirishni tasdiqlaysizmi?`)) return;
    setActionLoading(record.id);
    try {
      await deleteAdminUser(secret, record.reported_telegram_id);
      showToast(`${record.reported_name || 'Foydalanuvchi'} o'chirildi.`);
      fetchReports(page, pageSize, statusFilter);
      window.dispatchEvent(new Event('admin:refresh-counts'));
    } catch {
      showToast("O'chirishda xatolik.");
    } finally {
      setActionLoading(null);
    }
  }

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-4">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-lg bg-brand text-primary-foreground px-4 py-2.5 text-sm font-medium shadow-lg animate-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h3 className="text-lg font-bold tracking-tight text-foreground">Foydalanuvchi shikoyatlari (Reports)</h3>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-card p-1 text-xs">
            {[
              { label: 'Ochiq', value: 'open' },
              { label: 'Ko\'rib chiqilgan', value: 'reviewed' },
              { label: 'Rad etilgan', value: 'dismissed' },
              { label: 'Hammasi', value: 'all' },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setPage(1);
                  setStatusFilter(tab.value);
                }}
                className={`rounded-md px-3 py-1 font-medium transition-colors ${
                  statusFilter === tab.value
                    ? 'bg-brand text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={() => fetchReports(page, pageSize, statusFilter)} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">№</TableHead>
              <TableHead>Shikoyat qilingan</TableHead>
              <TableHead>Sabab</TableHead>
              <TableHead>Jami shikoyat</TableHead>
              <TableHead>Kim shikoyat qildi</TableHead>
              <TableHead>Sana</TableHead>
              <TableHead>Holati</TableHead>
              <TableHead className="text-right">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                  Yuklanmoqda...
                </TableCell>
              </TableRow>
            ) : reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  Shikoyatlar topilmadi
                </TableCell>
              </TableRow>
            ) : (
              reports.map((r, idx) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium text-xs text-muted-foreground">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground">
                        {r.reported_name || 'Anonymous'}
                        {r.reported_is_banned && <Badge variant="destructive">BANNED</Badge>}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {r.reported_username ? `@${r.reported_username}` : '-'}
                        {r.reported_telegram_id != null ? ` · ID ${r.reported_telegram_id}` : ''}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="outline">{REASON_LABEL[r.reason] || r.reason}</Badge>
                      {r.note && (
                        <p className="text-xs text-muted-foreground max-w-xs break-words">
                          {r.note}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-bold">
                    <Badge variant={r.reported_total >= 3 ? 'destructive' : r.reported_total === 2 ? 'warning' : 'outline'}>
                      {r.reported_total}×
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.reporter_name || 'Anonymous'}{r.reporter_username ? ` (@${r.reporter_username})` : ''}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleString('uz-UZ')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.status === 'open' ? 'destructive' : r.status === 'reviewed' ? 'success' : 'outline'}>
                      {r.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {r.reported_telegram_id != null && (
                        <>
                          {r.reported_is_banned ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              disabled={actionLoading === r.id}
                              onClick={() => handleUnban(r)}
                            >
                              <CheckCircle className="h-3.5 w-3.5 mr-1" /> Unban
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-7 text-xs"
                              disabled={actionLoading === r.id}
                              onClick={() => handleBan(r)}
                            >
                              <Ban className="h-3.5 w-3.5 mr-1" /> Ban
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 w-7 p-0"
                            title="Foydalanuvchini o'chirish"
                            aria-label="Foydalanuvchini o'chirish"
                            disabled={actionLoading === r.id}
                            onClick={() => handleDelete(r)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}

                      {r.status === 'open' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          title="Shikoyatni yopish (rad etish)"
                          aria-label="Shikoyatni yopish"
                          disabled={actionLoading === r.id}
                          onClick={() => handleDismiss(r)}
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card">
          <span className="text-xs text-muted-foreground">Jami: {total} shikoyat</span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-medium text-muted-foreground px-2">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
