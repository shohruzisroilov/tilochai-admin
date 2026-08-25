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
} from 'lucide-react';
import {
  getAdminUsers,
  grantAdminPremium,
  revokeAdminPremium,
  resetAdminLimit,
  deleteAdminUser,
} from '../api/adminApi';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';

const premiumSchema = z.object({
  months: z.number().min(1, 'At least 1 month').max(12, 'Maximum 12 months'),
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

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [premiumModalVisible, setPremiumModalVisible] = useState(false);
  const [selectedUserForPremium, setSelectedUserForPremium] = useState<any>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { register, handleSubmit, reset } = useForm<PremiumFormData>({
    resolver: zodResolver(premiumSchema),
    defaultValues: { months: 1 },
  });

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }

  useEffect(() => {
    fetchUsers(page, pageSize, searchQuery);
  }, [page, pageSize, searchQuery, secret]);

  async function fetchUsers(p: number, ps: number, q: string) {
    setLoading(true);
    try {
      const res = await getAdminUsers(secret, q, p, ps);
      setUsers(res.users);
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

  async function handleGrantPremiumSubmit(data: PremiumFormData) {
    if (!selectedUserForPremium) return;
    try {
      await grantAdminPremium(secret, selectedUserForPremium.telegram_id, data.months);
      showToast(`Foydalanuvchi ${selectedUserForPremium.display_name}ga ${data.months} oy premium berildi.`);
      setPremiumModalVisible(false);
      setSelectedUserForPremium(null);
      reset();
      fetchUsers(page, pageSize, searchQuery);
    } catch {
      showToast('Premium berishda xatolik yuz berdi.');
    }
  }

  async function handleRevokePremium(telegramId: string | number) {
    try {
      await revokeAdminPremium(secret, telegramId);
      showToast('Premium statusi bekor qilindi.');
      fetchUsers(page, pageSize, searchQuery);
    } catch {
      showToast('Premium bekor qilishda xatolik yuz berdi.');
    }
  }

  async function handleResetLimit(telegramId: string | number) {
    try {
      await resetAdminLimit(secret, telegramId);
      showToast('Foydalanuvchi limiti 0 daqiqaga reset qilindi.');
      fetchUsers(page, pageSize, searchQuery);
    } catch {
      showToast('Limitni tozalashda xatolik yuz berdi.');
    }
  }

  async function handleDeleteUser(telegramId: string | number, name: string) {
    if (!window.confirm(`Foydalanuvchi (${name || telegramId}) ni o'chirishni tasdiqlaysizmi?`)) return;
    try {
      await deleteAdminUser(secret, telegramId);
      showToast(`Foydalanuvchi (${name || telegramId}) o'chirildi.`);
      fetchUsers(page, pageSize, searchQuery);
    } catch {
      showToast("Foydalanuvchini o'chirishda xatolik yuz berdi.");
    }
  }

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-4">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium shadow-lg animate-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Header controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Ism, username yoki Telegram ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="default" size="sm">
            Qidirish
          </Button>
        </form>

        <Button variant="outline" size="sm" onClick={() => fetchUsers(page, pageSize, searchQuery)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Yangilash
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">№</TableHead>
              <TableHead>Foydalanuvchi</TableHead>
              <TableHead>Telegram ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Bugungi vaqt</TableHead>
              <TableHead>Premium tugashi</TableHead>
              <TableHead className="text-right">Amallar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                  Yuklanmoqda...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Foydalanuvchi topilmadi
                </TableCell>
              </TableRow>
            ) : (
              users.map((user, idx) => (
                <TableRow key={user.id || user.telegram_id} className="hover:bg-accent/40 transition-colors">
                  <TableCell className="font-medium text-xs text-muted-foreground">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-bold text-xs flex-shrink-0">
                        {user.display_name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm leading-tight text-foreground truncate">
                          {user.display_name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {user.username ? `@${user.username}` : 'No username'}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <code className="text-xs bg-muted/60 px-2 py-0.5 rounded font-mono text-muted-foreground border border-border/50">
                      {user.telegram_id}
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {user.is_online ? (
                        <Badge variant="success" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Online</Badge>
                      ) : (
                        <Badge variant="outline">Offline</Badge>
                      )}
                      {user.is_premium && <Badge variant="warning" className="bg-amber-500/10 text-amber-400 border-amber-500/20">Premium</Badge>}
                      {user.is_banned && <Badge variant="destructive">Banned</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-medium">
                    {user.daily_minutes || 0} min
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {user.premium_until ? new Date(user.premium_until).toLocaleDateString() : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 text-xs"
                        onClick={() => {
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
                          onClick={() => handleRevokePremium(user.telegram_id)}
                        >
                          <UserX className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => handleResetLimit(user.telegram_id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5 mr-1" /> Reset
                      </Button>

                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-7 text-xs px-2"
                        onClick={() => handleDeleteUser(user.telegram_id, user.display_name)}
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

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card">
          <span className="text-xs text-muted-foreground">
            Jami: {total} foydalanuvchi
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

      {/* Grant Premium Dialog */}
      <Dialog open={premiumModalVisible} onOpenChange={setPremiumModalVisible}>
        <DialogHeader>
          <DialogTitle>Premium statusini berish</DialogTitle>
          <DialogDescription>
            {selectedUserForPremium?.display_name} ga beriladigan oy muddatini tanlang.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleGrantPremiumSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase">
              Premium muddati (oyda)
            </label>
            <Input
              type="number"
              min={1}
              max={12}
              {...register('months', { valueAsNumber: true })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPremiumModalVisible(false)}>
              Bekor qilish
            </Button>
            <Button type="submit">
              <UserCheck className="h-4 w-4 mr-1.5" /> Premium Berish
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
