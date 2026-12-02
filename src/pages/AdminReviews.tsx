import { useState, useEffect } from 'react';
import { RefreshCw, Check, X, Trash2, Star, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getAdminReviews,
  approveAdminReview,
  rejectAdminReview,
  deleteAdminReview,
} from '../api/adminApi';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useToast } from '../hooks/useToast';

interface AdminReviewsProps {
  secret: string;
}

export default function AdminReviews({ secret }: AdminReviewsProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const { toast: toastMessage, showToast } = useToast();

  useEffect(() => {
    fetchReviews(page, pageSize);
  }, [page, pageSize, secret]);

  async function fetchReviews(p: number, ps: number) {
    setLoading(true);
    try {
      const res = await getAdminReviews(secret, p, ps);
      setReviews(res.reviews || []);
      setTotal(res.total || 0);
    } catch {
      showToast('Sharhlarni yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(reviewId: string | number) {
    setActionLoading(reviewId);
    try {
      await approveAdminReview(secret, reviewId);
      showToast('Sharh tasdiqlandi.');
      fetchReviews(page, pageSize);
    } catch {
      showToast('Sharhni tasdiqlashda xatolik yuz berdi.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(reviewId: string | number) {
    setActionLoading(reviewId);
    try {
      await rejectAdminReview(secret, reviewId);
      showToast('Sharh tasdiqlash bekor qilindi.');
      fetchReviews(page, pageSize);
    } catch {
      showToast('Sharhni rad etishda xatolik yuz berdi.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDelete(reviewId: string | number) {
    if (!window.confirm('Sharhni o\'chirishni tasdiqlaysizmi?')) return;
    setActionLoading(reviewId);
    try {
      await deleteAdminReview(secret, reviewId);
      showToast("Sharh o'chirildi.");
      fetchReviews(page, pageSize);
    } catch {
      showToast("Sharhni o'chirishda xatolik yuz berdi.");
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

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold tracking-tight text-foreground">Ilova sharhlari (App Reviews)</h3>
        <Button variant="outline" size="sm" onClick={() => fetchReviews(page, pageSize)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Yangilash
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">№</TableHead>
              <TableHead>Foydalanuvchi</TableHead>
              <TableHead>Baho</TableHead>
              <TableHead>Sharh</TableHead>
              <TableHead>Sana</TableHead>
              <TableHead>Holati</TableHead>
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
            ) : reviews.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Sharhlar topilmadi
                </TableCell>
              </TableRow>
            ) : (
              reviews.map((rev, idx) => (
                <TableRow key={rev.id}>
                  <TableCell className="font-medium text-xs text-muted-foreground">
                    {(page - 1) * pageSize + idx + 1}
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-semibold text-xs text-foreground">{rev.display_name || 'Anonymous'}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {rev.username ? `@${rev.username}` : '-'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center text-amber-400 text-xs font-bold">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < rev.rating ? 'fill-amber-400' : 'text-muted/40'}`} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-foreground">
                    {rev.comment ? `"${rev.comment}"` : <span className="text-muted-foreground italic">Faqat reyting</span>}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(rev.created_at).toLocaleString('uz-UZ')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={rev.is_approved ? 'success' : 'warning'}>
                      {rev.is_approved ? 'TASDIQLANGAN' : 'KUTILMOQDA'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {!rev.is_approved ? (
                        <Button
                          size="sm"
                          variant="default"
                          className="h-7 w-7 p-0 bg-emerald-600 hover:bg-emerald-500"
                          title="Sharhni tasdiqlash"
                          aria-label="Sharhni tasdiqlash"
                          disabled={actionLoading === rev.id}
                          onClick={() => handleApprove(rev.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-amber-400 hover:text-amber-300"
                          title="Tasdiqlashni bekor qilish"
                          aria-label="Tasdiqlashni bekor qilish"
                          disabled={actionLoading === rev.id}
                          onClick={() => handleReject(rev.id)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-7 w-7 p-0"
                        title="Sharhni o'chirish"
                        aria-label="Sharhni o'chirish"
                        disabled={actionLoading === rev.id}
                        onClick={() => handleDelete(rev.id)}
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

        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card">
          <span className="text-xs text-muted-foreground">Jami: {total} sharh</span>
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
