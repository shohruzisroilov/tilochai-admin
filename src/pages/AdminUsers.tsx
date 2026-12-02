import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Search,
  RefreshCw,
  Trash2,
  Crown,
  RotateCcw,
  UserCheck,
  UserX,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Sparkles,
  Ban,
} from 'lucide-react';
import {
  getAdminUsers,
  grantAdminPremium,
  revokeAdminPremium,
  resetAdminLimit,
  deleteAdminUser,
  banAdminUser,
  unbanAdminUser,
  cleanupAdminBlockedUsers,
} from '../api/adminApi';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { useToast } from '../hooks/useToast';

const premiumSchema = z.object({
  months: z.number().min(1, 'Kamida 1 oy').max(12, 'Maksimum 12 oy'),
});

type PremiumFormData = z.infer<typeof premiumSchema>;

interface AdminUsersProps {
  secret: string;
}

export default function AdminUsers({ secret }: AdminUsersProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  const [filterMode, setFilterMode] = useState<'all' | 'blocked'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | number | null>(null);

  const [premiumModalVisible, setPremiumModalVisible] = useState(false);
  const [selectedUserForPremium, setSelectedUserForPremium] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);
  const { toast: toastMessage, showToast } = useToast();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PremiumFormData>({
    resolver: zodResolver(premiumSchema),
    defaultValues: { months: 1 },
  });

  useEffect(() => {
    fetchUsers(page, pageSize, searchQuery, filterMode);
  }, [page, pageSize, searchQuery, filterMode, secret]);

  async function fetchUsers(p: number, ps: number, q: string, filter = filterMode) {
    setLoading(true);
    try {
      const res = await getAdminUsers(secret, q, p, ps, filter === 'blocked' ? 'blocked' : '');
      setUsers(res.users || []);
      setTotal(res.total || 0);
    } catch {
      showToast('Foydalanuvchilarni yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  }

  function copyToClipboard(id: string | number) {
    navigator.clipboard?.writeText(String(id)).catch(() => { });
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleGrantPremiumSubmit(data: PremiumFormData) {
    if (!selectedUserForPremium) return;
    try {
      const isUuid = !selectedUserForPremium.telegram_id && selectedUserForPremium.id;
      const targetId = selectedUserForPremium.telegram_id || selectedUserForPremium.id;
      await grantAdminPremium(secret, targetId, data.months, Boolean(isUuid));
      showToast(`Foydalanuvchi ${selectedUserForPremium.display_name}ga ${data.months} oy premium berildi.`);
      setPremiumModalVisible(false);
      setSelectedUserForPremium(null);
      reset();
      fetchUsers(page, pageSize, searchQuery, filterMode);
    } catch {
      showToast('Premium berishda xatolik yuz berdi.');
    }
  }

  async function handleRevokePremium(telegramId: string | number) {
    if (telegramId == null || telegramId === '') { showToast('Foydalanuvchida Telegram ID mavjud emas.'); return; }
    setActionLoading(telegramId);
    try {
      await revokeAdminPremium(secret, telegramId);
      showToast('Premium statusi bekor qilindi.');
      fetchUsers(page, pageSize, searchQuery, filterMode);
    } catch {
      showToast('Premium bekor qilishda xatolik yuz berdi.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleResetLimit(telegramId: string | number) {
    if (telegramId == null || telegramId === '') { showToast('Foydalanuvchida Telegram ID mavjud emas.'); return; }
    setActionLoading(telegramId);
    try {
      await resetAdminLimit(secret, telegramId);
      showToast('Foydalanuvchi limiti 0 daqiqaga reset qilindi.');
      fetchUsers(page, pageSize, searchQuery, filterMode);
    } catch {
      showToast('Limitni tozalashda xatolik yuz berdi.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDeleteUser(telegramId: string | number, name: string) {
    if (telegramId == null || telegramId === '') { showToast('Foydalanuvchida Telegram ID mavjud emas.'); return; }
    if (!window.confirm(`Foydalanuvchi (${name || telegramId}) ni o'chirishni tasdiqlaysizmi?`)) return;
    setActionLoading(telegramId);
    try {
      await deleteAdminUser(secret, telegramId);
      showToast(`Foydalanuvchi (${name || telegramId}) o'chirildi.`);
      window.dispatchEvent(new Event('admin:refresh-counts'));
      fetchUsers(page, pageSize, searchQuery, filterMode);
    } catch {
      showToast("Foydalanuvchini o'chirishda xatolik yuz berdi.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleBanUser(telegramId: string | number, name: string) {
    if (telegramId == null || telegramId === '') { showToast('Foydalanuvchida Telegram ID mavjud emas.'); return; }
    if (!window.confirm(`Foydalanuvchi (${name || telegramId}) ni bloklash (ban qilish)ni tasdiqlaysizmi?`)) return;
    setActionLoading(telegramId);
    try {
      await banAdminUser(secret, telegramId);
      showToast(`Foydalanuvchi (${name || telegramId}) bloklandi.`);
      window.dispatchEvent(new Event('admin:refresh-counts'));
      fetchUsers(page, pageSize, searchQuery, filterMode);
    } catch {
      showToast("Foydalanuvchini bloklashda xatolik yuz berdi.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleUnbanUser(telegramId: string | number, name: string) {
    if (telegramId == null || telegramId === '') { showToast('Foydalanuvchida Telegram ID mavjud emas.'); return; }
    if (!window.confirm(`Foydalanuvchi (${name || telegramId}) ni bandan chiqarishni tasdiqlaysizmi?`)) return;
    setActionLoading(telegramId);
    try {
      await unbanAdminUser(secret, telegramId);
      showToast(`Foydalanuvchi (${name || telegramId}) bandan chiqarildi.`);
      window.dispatchEvent(new Event('admin:refresh-counts'));
      fetchUsers(page, pageSize, searchQuery, filterMode);
    } catch {
      showToast("Bandan chiqarishda xatolik yuz berdi.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleCleanupBlocked() {
    if (!window.confirm("Rostdan ham botni bloklagan barcha foydalanuvchilarni bazadan butunlay o'chirib tashlamoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.")) return;
    try {
      setLoading(true);
      const res = await cleanupAdminBlockedUsers(secret);
      showToast(res.message || `${res.count} ta foydalanuvchi tozalandi.`);
      window.dispatchEvent(new Event('admin:refresh-counts'));
      setPage(1);
      fetchUsers(1, pageSize, searchQuery, filterMode);
    } catch {
      showToast("Bloklaganlarni tozalashda xatolik yuz berdi.");
    } finally {
      setLoading(false);
    }
  }

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-4">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-xl bg-brand text-primary-foreground px-4 py-3 text-sm font-semibold shadow-lg animate-in slide-in-from-top-2 border border-primary-foreground/20 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto flex-1">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:max-w-xs">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Ism, username, Telegram ID yoki UUID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 bg-card"
              />
            </div>
            <Button type="submit" variant="default" size="sm" className="font-semibold shadow-sm">
              Qidirish
            </Button>
          </form>

          {/* Filter Tabs */}
          <div className="flex items-center rounded-xl bg-muted/60 p-1 border border-border">
            <button
              onClick={() => {
                setFilterMode('all');
                setPage(1);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${filterMode === 'all'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Barchasi
            </button>
            <button
              onClick={() => {
                setFilterMode('blocked');
                setPage(1);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${filterMode === 'blocked'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 shadow-sm font-bold'
                  : 'text-rose-400/70 hover:text-rose-400'
                }`}
            >
              <UserX className="h-3 w-3" /> Botni Bloklaganlar
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {filterMode === 'blocked' && (
            <Button variant="destructive" size="sm" onClick={handleCleanupBlocked} disabled={loading} className="font-semibold shadow-sm">
              <Trash2 className="h-4 w-4 mr-1.5" /> Bloklaganlarni tozalash
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => fetchUsers(page, pageSize, searchQuery, filterMode)} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Yangilash
          </Button>
        </div>
      </div>

      {/* Table Card Container */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-lg">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-12 font-bold">№</TableHead>
              <TableHead className="font-bold">Foydalanuvchi</TableHead>
              <TableHead className="font-bold">Telegram / User ID</TableHead>
              <TableHead className="font-bold">Holati / Status</TableHead>
              <TableHead className="font-bold">Bugungi Vaqt</TableHead>
              <TableHead className="font-bold">Premium Tugashi</TableHead>
              <TableHead className="text-right font-bold">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-36 text-center text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                  <span>Foydalanuvchilar ro'yxati yuklanmoqda...</span>
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                  Foydalanuvchilar topilmadi
                </TableCell>
              </TableRow>
            ) : (
              users.map((user, idx) => (
                <TableRow key={user.id || user.telegram_id} className="hover:bg-accent/40 transition-colors">
                  <TableCell className="font-medium text-xs text-muted-foreground">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-brand border border-primary/30 flex items-center justify-center text-primary font-black text-sm flex-shrink-0 shadow-sm">
                        {user.display_name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm leading-tight text-foreground truncate">
                          {user.display_name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {user.username ? `@${user.username}` : 'Username yo\'q'}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {user.telegram_id != null && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold w-7">TG:</span>
                          <code className="text-xs bg-muted/80 px-2 py-0.5 rounded-lg font-mono text-foreground border border-border">
                            {user.telegram_id}
                          </code>
                          <button
                            onClick={() => copyToClipboard(user.telegram_id)}
                            className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
                            title="Telegram ID nusxalash"
                          >
                            {copiedId === user.telegram_id ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      )}
                      {user.id && (
                        <div className="flex items-center gap-1.5" title={user.id}>
                          <span className="text-[10px] text-muted-foreground uppercase font-bold w-7">UUID:</span>
                          <code className="text-[11px] bg-muted/60 px-1.5 py-0.5 rounded font-mono text-muted-foreground border border-border/40 max-w-[150px] truncate">
                            {user.id}
                          </code>
                          <button
                            onClick={() => copyToClipboard(user.id)}
                            className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
                            title="UUID nusxalash"
                          >
                            {copiedId === user.id ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {user.is_online ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-400 border border-emerald-500/20">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-muted/60 px-2 py-0.5 text-xs font-medium text-muted-foreground border border-border/50">
                          Offline
                        </span>
                      )}
                      {user.is_premium && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-400 border border-amber-500/30">
                          <Crown className="h-3 w-3" /> Premium
                        </span>
                      )}
                      {user.bot_blocked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-400 border border-rose-500/30" title="Foydalanuvchi Telegram botni bloklagan">
                          <UserX className="h-3 w-3" /> Bot Blocked
                        </span>
                      )}
                      {user.is_banned && (
                        <span className="inline-flex items-center rounded-full bg-destructive/20 px-2 py-0.5 text-xs font-bold text-destructive border border-destructive/30">
                          Banned
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-semibold text-foreground">
                    {user.daily_minutes || 0} min
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {user.premium_until ? new Date(user.premium_until).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 text-xs font-semibold"
                        onClick={() => {
                          reset({ months: 1 });
                          setSelectedUserForPremium(user);
                          setPremiumModalVisible(true);
                        }}
                      >
                        <Crown className="h-3.5 w-3.5 mr-1 text-amber-400" /> Premium
                      </Button>

                      {user.is_premium && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs text-amber-400 hover:text-amber-300"
                          disabled={actionLoading != null && actionLoading === user.telegram_id}
                          onClick={() => handleRevokePremium(user.telegram_id)}
                          title="Premium olib tashlash"
                        >
                          <UserX className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {user.is_banned ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs text-emerald-400 hover:text-emerald-300 border-emerald-500/30"
                          disabled={actionLoading != null && actionLoading === user.telegram_id}
                          onClick={() => handleUnbanUser(user.telegram_id, user.display_name)}
                          title="Bandan chiqarish"
                        >
                          <UserCheck className="h-3.5 w-3.5 mr-1" /> Unban
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs text-rose-400 hover:text-rose-300 border-rose-500/30"
                          disabled={actionLoading != null && actionLoading === user.telegram_id}
                          onClick={() => handleBanUser(user.telegram_id, user.display_name)}
                          title="Foydalanuvchini ban qilish"
                        >
                          <Ban className="h-3.5 w-3.5 mr-1" /> Ban
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        disabled={actionLoading != null && actionLoading === user.telegram_id}
                        onClick={() => handleResetLimit(user.telegram_id)}
                        title="Limitni 0 ga reset qilish"
                      >
                        <RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset
                      </Button>

                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-7 text-xs px-2"
                        disabled={actionLoading != null && actionLoading === user.telegram_id}
                        onClick={() => handleDeleteUser(user.telegram_id, user.display_name)}
                        title="Foydalanuvchini o'chirish"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border bg-card">
          <span className="text-xs font-medium text-muted-foreground">
            Jami: <strong className="text-foreground">{total}</strong> foydalanuvchi
          </span>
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
            <span className="text-xs font-bold text-foreground px-2">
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

      {/* Grant Premium Dialog */}
      <Dialog open={premiumModalVisible} onOpenChange={setPremiumModalVisible}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-400 font-bold">
            <Crown className="h-5 w-5" /> Premium Statusini Berish
          </DialogTitle>
          <DialogDescription>
            <strong>{selectedUserForPremium?.display_name}</strong> foydalanuvchisiga beriladigan premium oy muddatini tanlang.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleGrantPremiumSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Premium Muddati (oyda)
            </label>
            <Input
              type="number"
              min={1}
              max={12}
              className="text-base font-semibold"
              {...register('months', { valueAsNumber: true })}
            />
            {errors.months && (
              <p className="text-xs text-rose-400 font-medium">{errors.months.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPremiumModalVisible(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-black font-bold">
              <UserCheck className="h-4 w-4 mr-1.5" /> Premium Berish
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
